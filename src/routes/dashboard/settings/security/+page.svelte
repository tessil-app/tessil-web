<script lang="ts">
  // Security sub-route: passkeys. A passkey signs you in, and can also be
  // set to unlock the vault. Removing one never loses data: the vault
  // password and recovery phrase still open it.

  import Button from "$lib/components/v3/Button.svelte";
  import Dialog from "$lib/components/v3/Dialog.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import Loading from "$lib/components/v3/Loading.svelte";
  import MoreMenu from "$lib/components/v3/MoreMenu.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import Setting from "$lib/components/v3/Setting.svelte";
  import SettingGroup from "$lib/components/v3/SettingGroup.svelte";
  import VaultProof from "$lib/components/VaultProof.svelte";
  import { api, type PasskeySummary } from "$lib/api/client";
  import { goto } from "$app/navigation";
  import { auth } from "$lib/stores/auth.svelte";
  import {
    enrollPasskey,
    isPasskeySupported,
    PasskeyError,
  } from "$lib/auth/passkey";
  import {
    disablePasskeyUnlock,
    enablePasskeyUnlock,
    passkeysThatUnlock,
    type VaultAccess,
  } from "$lib/vault/client";
  import { vaultFailureMessage } from "$lib/vault/messages";
  import { onMount } from "svelte";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { settingsMessages } from "$lib/i18n/messages/settings";

  const t = $derived(settingsMessages[appLocale()].security);
  const r = $derived(settingsMessages[appLocale()].passkeyRow);

  let passkeySupported = $state(false);
  let passkeys = $state<PasskeySummary[] | null>(null);
  let passkeysError = $state<string | null>(null);
  let isAdding = $state(false);
  let newNickname = $state("");
  let isEnrolling = $state(false);
  let enrollError = $state<string | null>(null);
  let renamingId = $state<string | null>(null);
  let renameDraft = $state("");
  let isRenaming = $state(false);
  let renameError = $state<string | null>(null);
  let deletingId = $state<string | null>(null);
  let deleteConfirmId = $state<string | null>(null);
  let deleteError = $state<string | null>(null);

  // Which passkeys can unlock the vault, and the dialog that enables one.
  let vaultIsSetup = $derived(auth.user !== null && !auth.needsVaultSetup);
  let unlocksVault = $state(new Set<string>());
  let vaultBusyId = $state<string | null>(null);
  let vaultError = $state<string | null>(null);
  let enableFor = $state<PasskeySummary | null>(null);
  let enableProof = $state<VaultAccess | null>(null);
  let isEnabling = $state(false);
  let enableError = $state<string | null>(null);

  async function loadVaultPasskeys() {
    try {
      unlocksVault = new Set((await passkeysThatUnlock(true)).map((w) => w.authenticatorId));
    } catch {
      unlocksVault = new Set();
    }
  }

  function askVaultUnlock(p: PasskeySummary) {
    enableFor = p;
    enableProof = null;
    enableError = null;
    vaultError = null;
  }

  async function submitEnable(e?: Event) {
    e?.preventDefault();
    if (!auth.user || !enableFor || isEnabling || !enableProof) return;
    isEnabling = true;
    enableError = null;
    try {
      const result = await enablePasskeyUnlock(auth.user.id, enableFor, enableProof);
      if (result.ok) {
        unlocksVault = new Set([...unlocksVault, enableFor.id]);
        enableFor = null;
        enableProof = null;
      } else {
        enableError = vaultFailureMessage(result.reason);
      }
    } catch (err) {
      enableError = err instanceof Error ? err.message : t.errors.setUp;
    } finally {
      isEnabling = false;
    }
  }

  async function stopVaultUnlock(p: PasskeySummary) {
    vaultBusyId = p.id;
    vaultError = null;
    try {
      await disablePasskeyUnlock(p.id);
      const next = new Set(unlocksVault);
      next.delete(p.id);
      unlocksVault = next;
    } catch (err) {
      vaultError = err instanceof Error ? err.message : t.errors.change;
    } finally {
      vaultBusyId = null;
    }
  }

  onMount(() => {
    passkeySupported = isPasskeySupported();
    void loadPasskeys();
    void loadVaultPasskeys();
  });

  async function loadPasskeys() {
    passkeysError = null;
    try {
      const { authenticators } = await api.listPasskeys();
      passkeys = authenticators;
    } catch (err) {
      passkeysError =
        err instanceof Error ? err.message : t.errors.load;
      passkeys = [];
    }
  }

  function startAddPasskey() {
    isAdding = true;
    newNickname = "";
    enrollError = null;
  }

  function cancelAddPasskey() {
    if (isEnrolling) return;
    isAdding = false;
    newNickname = "";
    enrollError = null;
  }

  async function addPasskey(e: SubmitEvent) {
    e.preventDefault();
    if (isEnrolling) return;
    enrollError = null;
    isEnrolling = true;
    try {
      const nickname = newNickname.trim();
      await enrollPasskey(nickname.length > 0 ? nickname : null);
      isAdding = false;
      newNickname = "";
      await loadPasskeys();
    } catch (err) {
      if (err instanceof PasskeyError) {
        if (err.kind !== "cancelled") enrollError = err.message;
      } else {
        enrollError =
          err instanceof Error ? err.message : t.errors.add;
      }
    } finally {
      isEnrolling = false;
    }
  }

  function startRename(p: PasskeySummary) {
    renamingId = p.id;
    renameDraft = p.nickname ?? "";
    renameError = null;
    deleteConfirmId = null;
  }

  function cancelRename() {
    if (isRenaming) return;
    renamingId = null;
    renameDraft = "";
    renameError = null;
  }

  async function saveRename(e: SubmitEvent) {
    e.preventDefault();
    if (!renamingId || isRenaming) return;
    isRenaming = true;
    renameError = null;
    try {
      const trimmed = renameDraft.trim();
      await api.renamePasskey(renamingId, trimmed.length > 0 ? trimmed : null);
      renamingId = null;
      renameDraft = "";
      await loadPasskeys();
    } catch (err) {
      renameError =
        err instanceof Error ? err.message : t.errors.rename;
    } finally {
      isRenaming = false;
    }
  }

  function askDelete(p: PasskeySummary) {
    deleteConfirmId = p.id;
    deleteError = null;
    renamingId = null;
  }

  function cancelDelete() {
    if (deletingId) return;
    deleteConfirmId = null;
    deleteError = null;
  }

  async function confirmDelete(id: string) {
    if (deletingId) return;
    deletingId = id;
    deleteError = null;
    try {
      await api.deletePasskey(id);
      deleteConfirmId = null;
      await loadPasskeys();
    } catch (err) {
      deleteError =
        err instanceof Error ? err.message : t.errors.remove;
    } finally {
      deletingId = null;
    }
  }

  const dateFmt = $derived(new Intl.DateTimeFormat(appLocale() === "nl" ? "nl-NL" : undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }));

  function passkeyMeta(p: PasskeySummary): string {
    const when = p.lastUsedAt ? t.lastUsed(dateFmt.format(new Date(p.lastUsedAt))) : t.neverUsed;
    const parts = [
      p.deviceType === "multiDevice" ? t.synced : t.thisDevice,
      when,
      ...(auth.user?.currentAuthenticatorId === p.id ? [r.current] : []),
      ...(vaultIsSetup && unlocksVault.has(p.id) ? [t.opensVault] : []),
    ];
    return parts.map((part, i) => (i === 0 ? part : part[0].toLowerCase() + part.slice(1))).join(", ") + ".";
  }

  function choices(p: PasskeySummary) {
    const idle = vaultBusyId !== p.id;
    return [
      { label: t.rename, onSelect: () => startRename(p) },
      ...(vaultIsSetup
        ? [
            unlocksVault.has(p.id)
              ? { label: t.stopVault, onSelect: () => void stopVaultUnlock(p), disabled: !idle }
              : { label: t.startVault, onSelect: () => askVaultUnlock(p), disabled: !idle },
          ]
        : []),
      { label: t.remove, careful: true, onSelect: () => askDelete(p) },
    ];
  }

  const removing = $derived(passkeys?.find((p) => p.id === deleteConfirmId) ?? null);

  // ─── signing out everywhere ───────────────────────────────────────────────
  let confirmingSignOut = $state(false);
  let signingOut = $state(false);
  let signOutError = $state<string | null>(null);

  async function signOutEverywhere() {
    if (signingOut) return;
    signingOut = true;
    signOutError = null;
    try {
      await auth.logoutEverywhere();
      await goto("/login", { replaceState: true });
    } catch {
      signOutError = t.errors.signOut;
      signingOut = false;
    }
  }
</script>

<SettingGroup title={t.passkeys} body={passkeySupported && passkeys?.length !== 0 ? t.framing : undefined}>
  {#if !passkeySupported}
    <Setting><Notice title={t.unsupportedTitle}>{t.unsupportedBody}</Notice></Setting>
  {:else if passkeys === null}
    <Loading label={t.loading} rows={2} />
  {:else}
    {#if passkeysError || vaultError}
      <Setting>
        {#if passkeysError}<Notice kind="bad" title={passkeysError} />{/if}
        {#if vaultError}<Notice kind="bad" title={vaultError} />{/if}
      </Setting>
    {/if}
    {#each passkeys as p (p.id)}
      <Setting title={p.nickname ?? r.unnamed} body={passkeyMeta(p)} beside>
        {#snippet control()}<MoreMenu label={t.moreFor(p.nickname ?? r.unnamed)} items={choices(p)} />{/snippet}
      </Setting>
    {/each}
    <Setting body={passkeys.length === 0 ? t.empty : undefined} title={passkeys.length === 0 ? t.noneYet : undefined}>
      {#snippet control()}
        <Button kind={passkeys?.length === 0 ? "primary" : "secondary"} onclick={startAddPasskey}>{t.add}</Button>
      {/snippet}
    </Setting>
  {/if}
</SettingGroup>

<SettingGroup title={t.devicesTitle}>
  <Setting title={t.signOutEverywhere} body={t.devicesBody}>
    {#snippet control()}
      <Button
        kind="careful"
        onclick={() => {
          signOutError = null;
          confirmingSignOut = true;
        }}>{t.signOutEverywhere}</Button
      >
    {/snippet}
  </Setting>
</SettingGroup>

<Dialog open={isAdding} title={t.add} onClose={cancelAddPasskey}>
  <form id="add-passkey" onsubmit={addPasskey} novalidate>
    <p>{isEnrolling ? t.confirmOnDevice : t.browserWillAsk}</p>
    <Field
      id="new-passkey-nickname"
      label={t.nickname}
      optional
      optionalWord={t.optional}
      placeholder={t.nicknameExample}
      bind:value={newNickname}
      maxlength={64}
      disabled={isEnrolling}
    />
    {#if enrollError}<Notice kind="bad" title={enrollError} />{/if}
  </form>
  {#snippet actions()}
    <Button kind="soft" onclick={cancelAddPasskey} disabled={isEnrolling}>{t.cancel}</Button>
    <Button kind="primary" type="submit" form="add-passkey" working={isEnrolling} ghost="locking">
      {isEnrolling ? t.waiting : t.continue}
    </Button>
  {/snippet}
</Dialog>

<Dialog open={renamingId !== null} title={t.rename} onClose={cancelRename}>
  <form id="rename-passkey" onsubmit={saveRename} novalidate>
    <Field
      id="passkey-nickname"
      label={t.nickname}
      placeholder={t.nicknameExample}
      bind:value={renameDraft}
      maxlength={64}
      disabled={isRenaming}
      error={renameError ?? undefined}
    />
  </form>
  {#snippet actions()}
    <Button kind="soft" onclick={cancelRename} disabled={isRenaming}>{t.cancel}</Button>
    <Button kind="strong" type="submit" form="rename-passkey" working={isRenaming}>{isRenaming ? t.saving : t.save}</Button>
  {/snippet}
</Dialog>

<Dialog open={removing !== null} title={t.removeAsk} onClose={cancelDelete}>
  <div class="stack">
    <p><b>{removing?.nickname ?? r.unnamed}</b></p>
    <p>{removing && auth.user?.currentAuthenticatorId === removing.id ? t.currentWarning : t.removeBody}</p>
    {#if deleteError}<Notice kind="bad" title={deleteError} />{/if}
  </div>
  {#snippet actions()}
    <Button kind="soft" onclick={cancelDelete} disabled={deletingId !== null}>{t.keepIt}</Button>
    <Button kind="final" onclick={() => removing && confirmDelete(removing.id)} working={deletingId !== null}>
      {deletingId ? t.removing : t.confirmRemove}
    </Button>
  {/snippet}
</Dialog>

<Dialog
  open={confirmingSignOut}
  title={t.signOutAsk}
  onClose={() => {
    if (!signingOut) confirmingSignOut = false;
  }}
>
  <div class="stack">
    <p>{t.signOutBody}</p>
    {#if signOutError}<Notice kind="bad" title={signOutError} />{/if}
  </div>
  {#snippet actions()}
    <Button kind="soft" onclick={() => (confirmingSignOut = false)} disabled={signingOut}>{t.staySignedIn}</Button>
    <Button kind="final" onclick={signOutEverywhere} working={signingOut}>
      {signingOut ? t.signingOut : t.signOutEverywhere}
    </Button>
  {/snippet}
</Dialog>

<Dialog
  open={enableFor !== null}
  title={t.unlockTitle}
  onClose={() => {
    if (!isEnabling) enableFor = null;
  }}
>
  <form id="enable-passkey-unlock" onsubmit={submitEnable} novalidate>
    <p>{t.unlockBody}</p>
    {#if enableFor}
      <VaultProof bind:access={enableProof} idPrefix="enable-passkey" disabled={isEnabling} />
    {/if}
    {#if enableError}<Notice kind="bad" title={enableError} />{/if}
  </form>
  {#snippet actions()}
    <Button kind="soft" onclick={() => (enableFor = null)} disabled={isEnabling}>{t.cancel}</Button>
    <Button kind="primary" type="submit" form="enable-passkey-unlock" working={isEnabling} ghost="locking" disabled={!enableProof}>
      {isEnabling ? t.waiting : t.continue}
    </Button>
  {/snippet}
</Dialog>

<style>
  form,
  .stack {
    display: grid;
    gap: 12px;
    padding-top: 4px;
  }
  form :global(label) {
    color: var(--t-ink);
  }
  p {
    margin: 0;
  }
  b {
    font-weight: 520;
    color: var(--t-ink);
    overflow-wrap: anywhere;
  }
</style>
