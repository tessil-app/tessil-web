<script lang="ts">
  // Access keys: programs outside the browser that may act for this
  // account. A program shows a code; here its owner checks who is asking,
  // chooses what it may do, and approves. See
  // docs/adr/0015-access-keys-cli-and-mcp.md.

  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import Button from "$lib/components/v3/Button.svelte";
  import Dialog from "$lib/components/v3/Dialog.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import Loading from "$lib/components/v3/Loading.svelte";
  import MoreMenu from "$lib/components/v3/MoreMenu.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import Setting from "$lib/components/v3/Setting.svelte";
  import SettingGroup from "$lib/components/v3/SettingGroup.svelte";
  import Status from "$lib/components/v3/Status.svelte";
  import Tick from "$lib/components/v3/Tick.svelte";
  import { api, ApiError, type AccessKey } from "$lib/api/client";
  import { base64UrlToBytes } from "$lib/crypto/base64url";
  import { grantPortalToKey } from "$lib/portal/accessKeys";
  import { accountKeyFingerprint } from "$lib/portal/sharing";
  import { loadMyPortals, type MyPortal } from "$lib/portal/client";
  import { auth } from "$lib/stores/auth.svelte";
  import { subscribeToVaultState } from "$lib/vault/client";
  import { publicKeyFingerprint } from "$lib/vault/keypair";
  import { unlockPrompt } from "$lib/vault/prompt.svelte";
  import { onDestroy, onMount } from "svelte";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { settingsMessages } from "$lib/i18n/messages/settings";

  const t = $derived(settingsMessages[appLocale()].access);

  let portalsAllowed = $state(false);

  // What a key can be allowed. The portal one is offered on plans with portals.
  const TRANSFER_PERMISSIONS = ["transfers:send", "transfers:read", "transfers:delete"];
  const PERMISSIONS = $derived(
    (portalsAllowed ? [...TRANSFER_PERMISSIONS, "portals:read"] : TRANSFER_PERMISSIONS).map((id) => ({
      id,
      ...t.permissions[id],
    })),
  );

  let keys = $state<AccessKey[]>([]);
  let maxKeys = $state(0);
  let loading = $state(true);
  let loadError = $state<string | null>(null);

  const activeCount = $derived(keys.filter((k) => k.active).length);
  const shown = $derived(keys.filter((k) => !k.revokedAt));

  async function load() {
    try {
      const res = await api.listAccessKeys();
      keys = res.devices;
      maxKeys = res.maxDevices;
      portalsAllowed = res.portalsAllowed;
      loadError = null;
    } catch (err) {
      loadError = err instanceof Error ? err.message : t.errors.load;
    } finally {
      loading = false;
    }
  }

  // ─── approving a program ──────────────────────────────────────────────────
  let code = $state("");
  let looking = $state(false);
  let lookError = $state<string | null>(null);
  let pending = $state<{ name: string; fingerprint: string } | null>(null);
  let pendingName = $state("");
  let chosen = $state<Record<string, boolean>>({
    "transfers:send": true,
    "transfers:read": true,
    "transfers:delete": false,
    "portals:read": false,
  });
  let approving = $state(false);
  let approveError = $state<string | null>(null);
  let approved = $state<string | null>(null);

  const chosenList = $derived(PERMISSIONS.map((p) => p.id).filter((id) => chosen[id]));

  async function lookUp(e?: Event) {
    e?.preventDefault();
    if (looking || code.trim().length === 0) return;
    looking = true;
    lookError = null;
    approved = null;
    pending = null;
    try {
      const found = await api.getPendingAccessKey(code.trim());
      pending = {
        name: found.name,
        fingerprint: await publicKeyFingerprint(base64UrlToBytes(found.publicKey)),
      };
      pendingName = found.name;
    } catch (err) {
      lookError =
        err instanceof ApiError && err.status === 404
          ? t.errors.noCode
          : err instanceof Error
            ? err.message
            : t.errors.lookUp;
    } finally {
      looking = false;
    }
  }

  async function approve() {
    if (!pending || approving || chosenList.length === 0) return;
    approving = true;
    approveError = null;
    try {
      const key = await api.approveAccessKey({
        code: code.trim(),
        name: pendingName.trim() || undefined,
        permissions: chosenList,
      });
      approved = key.name;
      pending = null;
      code = "";
      await load();
    } catch (err) {
      approveError = err instanceof Error ? err.message : t.errors.approve;
    } finally {
      approving = false;
    }
  }

  function cancelApprove() {
    pending = null;
    approveError = null;
  }

  // ─── keys that exist ──────────────────────────────────────────────────────
  let busyId = $state<string | null>(null);
  let rowError = $state<string | null>(null);
  let revokeId = $state<string | null>(null);
  const revokeKey = $derived(keys.find((k) => k.id === revokeId) ?? null);

  async function renew(key: AccessKey) {
    if (busyId) return;
    busyId = key.id;
    rowError = null;
    try {
      const next = await api.updateAccessKey(key.id, { renew: true });
      keys = keys.map((k) => (k.id === key.id ? next : k));
    } catch (err) {
      rowError = err instanceof Error ? err.message : t.errors.renew;
    } finally {
      busyId = null;
    }
  }

  async function confirmRevoke() {
    if (!revokeId || busyId) return;
    busyId = revokeId;
    rowError = null;
    try {
      await api.revokeAccessKey(revokeId);
      await load();
    } catch (err) {
      rowError = err instanceof Error ? err.message : t.errors.revoke;
    } finally {
      busyId = null;
      revokeId = null;
    }
  }

  // ─── the account's own key, which a program compares before using portals ──
  let accountKey = $state<{ fingerprint: string; checked: boolean } | null>(null);

  async function loadAccountKey() {
    if (!auth.user) return;
    accountKey = await accountKeyFingerprint(auth.user.id).catch(() => null);
  }

  // ─── which portals a key may open ─────────────────────────────────────────
  let portalsFor = $state<AccessKey | null>(null);
  let myPortals = $state<MyPortal[]>([]);
  let granted = $state<Set<string>>(new Set());
  let portalsLoading = $state(false);
  let portalsError = $state<string | null>(null);
  let togglingPortal = $state<string | null>(null);
  let vaultLocked = $state(false);

  async function openPortals(key: AccessKey) {
    if (!auth.user) return;
    portalsFor = key;
    portalsError = null;
    portalsLoading = true;
    try {
      const [mine, grants] = await Promise.all([
        loadMyPortals(auth.user.id, window.location.origin),
        api.listAccessKeyPortals(key.id),
      ]);
      // Only portals whose keys this browser can open can be handed on.
      myPortals = mine.portals.filter((p) => p.state === "open" || p.state === "locked");
      vaultLocked = mine.portals.some((p) => p.state === "locked");
      granted = new Set(grants.portals.map((g) => g.portalId));
    } catch (err) {
      portalsError = err instanceof Error ? err.message : t.errors.portals;
    } finally {
      portalsLoading = false;
    }
  }

  async function togglePortal(portal: MyPortal) {
    if (!auth.user || !portalsFor || togglingPortal) return;
    togglingPortal = portal.id;
    portalsError = null;
    try {
      if (granted.has(portal.id)) {
        await api.revokeAccessKeyPortal(portalsFor.id, portal.id);
        granted.delete(portal.id);
      } else {
        const result = await grantPortalToKey(auth.user.id, portalsFor, portal.id);
        if (!result.ok) {
          portalsError =
            result.reason === "locked"
              ? t.errors.locked
              : t.errors.sealed;
          if (result.reason === "locked") unlockPrompt.request();
          return;
        }
        granted.add(portal.id);
      }
      granted = new Set(granted);
    } catch (err) {
      portalsError = err instanceof Error ? err.message : t.errors.change;
    } finally {
      togglingPortal = null;
    }
  }

  const unsubscribeVault = subscribeToVaultState(() => {
    void loadAccountKey();
    if (portalsFor) void openPortals(portalsFor);
  });
  onDestroy(unsubscribeVault);

  const dayFmt = $derived(
    new Intl.DateTimeFormat(appLocale() === "nl" ? "nl-NL" : undefined, { year: "numeric", month: "short", day: "numeric" }),
  );

  function daysLeft(iso: string | null): number {
    return iso ? Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000) : 0;
  }

  function may(key: AccessKey): string {
    const parts: string[] = key.permissions.map((p) => t.permissions[p]?.label ?? p);
    return parts.map((part, i) => (i === 0 ? part : part[0].toLowerCase() + part.slice(1))).join(", ") + ".";
  }

  function about(key: AccessKey): string {
    const used = key.lastUsedAt ? t.lastUsed(dayFmt.format(new Date(key.lastUsedAt))) : t.notUsed;
    if (!key.expiresAt) return `${used}.`;
    return `${used}, ${(key.active ? t.worksUntil : t.stoppedOn)(dayFmt.format(new Date(key.expiresAt)))}.`;
  }

  function choices(key: AccessKey) {
    const disabled = busyId !== null;
    return [
      ...(key.active && key.permissions.includes("portals:read")
        ? [{ label: t.portals, onSelect: () => void openPortals(key), disabled }]
        : []),
      { label: t.renew, onSelect: () => void renew(key), disabled },
      { label: t.revoke, careful: true, onSelect: () => (revokeId = key.id), disabled },
    ];
  }

  onMount(() => {
    void load();
    void loadAccountKey();
    // A program opens this page with its code already in the address.
    const fromLink = page.url.searchParams.get("code");
    if (fromLink) {
      code = fromLink;
      void goto(page.url.pathname, { replaceState: true, keepFocus: true });
      void lookUp();
    }
  });
</script>

<SettingGroup title={t.title} body={t.intro}>
  <Setting>
    {#if approved}<Notice kind="ok" title={t.approved(approved)} />{/if}
    {#if !pending}
      <form class="code" onsubmit={lookUp}>
        <Field
          id="pairing-code"
          label={t.codeLabel}
          placeholder="ABCD-EFGH"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck={false}
          maxlength={12}
          bind:value={code}
          disabled={looking}
          error={lookError ?? undefined}
        />
        <Button type="submit" working={looking} disabled={code.trim().length === 0}>{looking ? t.looking : t.continue}</Button>
      </form>
    {:else}
      <div class="ask">
        <div>
          <h3>{t.askingTitle}</h3>
          <p>{t.askingBody}</p>
        </div>
        <dl>
          <div><dt>{t.callsItself}</dt><dd>{pending.name}</dd></div>
          <div><dt>{t.itsKey}</dt><dd class="key">{pending.fingerprint}</dd></div>
        </dl>
        <Field id="key-name" label={t.nameIt} maxlength={80} bind:value={pendingName} disabled={approving} />
        <fieldset disabled={approving}>
          <legend>{t.mayDo}</legend>
          {#each PERMISSIONS as permission (permission.id)}
            <Tick bind:checked={chosen[permission.id]} help={permission.about}>{permission.label}</Tick>
          {/each}
        </fieldset>
        <p>{t.lasts}</p>
        {#if approveError}<Notice kind="bad" title={approveError} />{/if}
        <div class="row">
          <Button kind="primary" onclick={approve} working={approving} disabled={chosenList.length === 0}>
            {approving ? t.approving : t.approve}
          </Button>
          <Button kind="soft" onclick={cancelApprove} disabled={approving}>{t.dontApprove}</Button>
        </div>
      </div>
    {/if}
  </Setting>
</SettingGroup>

<SettingGroup title={t.yourKeys}>
  {#snippet aside()}
    {#if !loading && maxKeys > 0}<span class="count">{t.onPlan(activeCount, maxKeys)}</span>{/if}
  {/snippet}
  {#if loadError}
    <Setting><Notice kind="bad" title={loadError} /></Setting>
  {:else if loading}
    <Loading label={t.loading} rows={2} />
  {:else}
    {#if rowError}<Setting><Notice kind="bad" title={rowError} /></Setting>{/if}
    {#each shown as key (key.id)}
      {@const left = daysLeft(key.expiresAt)}
      <Setting title={key.name} body={about(key)} beside>
        {#snippet control()}
          {#if busyId === key.id && !revokeId}
            <Status>{t.renewing}</Status>
          {:else if !key.active}
            <Status kind="off">{t.expired}</Status>
          {:else if left <= 14}
            <Status kind="warn">{t.daysLeft(left)}</Status>
          {/if}
          <MoreMenu label={t.moreFor(key.name)} items={choices(key)} />
        {/snippet}
        <p class="may">{may(key)}</p>
      </Setting>
    {:else}
      <Setting><p>{t.none}</p></Setting>
    {/each}
  {/if}
  {#if portalsAllowed && accountKey}
    <Setting title={t.accountKey}>
      <p class="key">{accountKey.fingerprint}</p>
      <p>
        {t.accountKeyBody} (<code>tessil trust</code>). {t.accountKeyConfirm}
        {#if !accountKey.checked}
          {t.serverReported}
          <button type="button" class="link" onclick={() => unlockPrompt.request()}>{t.unlockVault}</button>
          {t.checkFirst}
        {:else}
          {t.checked}
        {/if}
      </p>
    </Setting>
  {/if}
</SettingGroup>
<p class="foot">{t.signOutNote}</p>

<Dialog
  open={revokeKey !== null}
  title={t.revokeTitle}
  onClose={() => {
    if (!busyId) revokeId = null;
  }}
>
  {t.revokeBody(revokeKey?.name ?? "")}
  {#snippet actions()}
    <Button kind="soft" onclick={() => (revokeId = null)} disabled={busyId !== null}>{t.keep}</Button>
    <Button kind="final" onclick={confirmRevoke} working={busyId !== null}>{busyId ? t.revoking : t.revokeKey}</Button>
  {/snippet}
</Dialog>

<Dialog open={portalsFor !== null} title={t.portalsFor(portalsFor?.name ?? "")} onClose={() => (portalsFor = null)}>
  <div class="pick">
    <p>{t.portalsBody}</p>
    {#if portalsLoading}
      <Loading label={t.loading} rows={2} />
    {:else if myPortals.length === 0}
      <p>{t.noPortals}</p>
    {:else}
      {#if vaultLocked}
        <Notice kind="warn" title={t.lockedHidden}>
          {#snippet action()}<Button kind="plain" size="sm" onclick={() => unlockPrompt.request()}>{t.unlock}</Button>{/snippet}
        </Notice>
      {/if}
      <ul>
        {#each myPortals as portal (portal.id)}
          <li>
            <!-- Set again after each answer, so a refused tick does not stay. -->
            {#key `${granted.has(portal.id)}${togglingPortal}`}
              <Tick
                checked={granted.has(portal.id)}
                onChange={() => void togglePortal(portal)}
                disabled={togglingPortal !== null || (portal.state !== "open" && !granted.has(portal.id))}
              >
                {portal.title ?? (portal.kind === "form" ? t.lockedForm : t.lockedPortal)}{#if portal.title && portal.kind !== "form"}, {t.oldPortal}{/if}{#if togglingPortal === portal.id}, {t.saving}{/if}
              </Tick>
            {/key}
          </li>
        {/each}
      </ul>
    {/if}
    {#if portalsError}<Notice kind="bad" title={portalsError} />{/if}
    <p>{t.portalsNote}</p>
  </div>
  {#snippet actions()}<Button kind="strong" onclick={() => (portalsFor = null)}>{t.done}</Button>{/snippet}
</Dialog>

<style>
  p {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.45;
    color: var(--t-ink-2);
  }
  h3 {
    margin: 0 0 2px;
    font-size: 13.5px;
    font-weight: 560;
  }
  .code {
    display: grid;
    grid-template-columns: minmax(0, 14rem) auto;
    gap: 8px;
    justify-content: start;
    align-items: start;
  }
  /* Beside the field, not beside its label. */
  .code > :global(.btn) {
    margin-top: 22px;
  }
  @media (pointer: coarse) {
    .code > :global(.btn) {
      margin-top: 26px;
    }
  }
  .ask {
    display: grid;
    gap: 14px;
    max-width: 28rem;
  }
  dl {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 12px 14px;
    border-radius: 9px;
    background: var(--t-paper);
    font-size: 13px;
  }
  dl div {
    display: grid;
    grid-template-columns: 7rem minmax(0, 1fr);
    gap: 10px;
  }
  dt {
    color: var(--t-ink-2);
  }
  dd {
    margin: 0;
    overflow-wrap: anywhere;
  }
  /* Read out and compared letter by letter. */
  .key,
  code {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12.5px;
    color: var(--t-ink);
    overflow-wrap: anywhere;
  }
  fieldset {
    display: grid;
    gap: 10px;
    margin: 0;
    padding: 0;
    border: 0;
  }
  legend {
    padding: 0 0 8px;
    font-size: 12.5px;
    font-weight: 520;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
  .count {
    font-size: 13px;
    color: var(--t-ink-2);
    font-variant-numeric: tabular-nums;
  }
  .may {
    margin-top: -10px;
  }
  .foot {
    margin-top: -16px;
  }
  .link {
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    color: var(--t-ink);
    text-decoration: underline;
    text-underline-offset: 2px;
    cursor: pointer;
  }
  .link:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
    border-radius: 3px;
  }
  .pick {
    display: grid;
    gap: 12px;
    padding-top: 4px;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    max-height: 16rem;
    overflow: auto;
    border: 1px solid var(--t-hair);
    border-radius: 9px;
    color: var(--t-ink);
  }
  li {
    padding: 9px 12px;
  }
  li + li {
    border-top: 1px solid var(--t-hair);
  }
</style>
