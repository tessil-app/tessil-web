<script lang="ts">
  // Forms the signed-in user is a member of: copy the link, switch off,
  // delete. Titles and links are decrypted in the browser, so they need an
  // unlocked vault. A form is a portal underneath (ADR-0016).

  import { goto } from "$app/navigation";
  import PageLayout from "$lib/components/PageLayout.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import Dialog from "$lib/components/v3/Dialog.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import Ghost from "$lib/components/v3/Ghost.svelte";
  import List from "$lib/components/v3/List.svelte";
  import ListRow from "$lib/components/v3/ListRow.svelte";
  import MoreMenu from "$lib/components/v3/MoreMenu.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import Status from "$lib/components/v3/Status.svelte";
  import { toast } from "$lib/components/v3/toast.svelte";
  import { api } from "$lib/api/client";
  import { ApiError } from "$lib/api/client";
  import { PRO_PRICE, euro } from "$lib/config/plans";
  import { saveTemplate, TEMPLATE_NAME_MAX } from "$lib/form/templates";
  import { DEFAULT_LOCALE, HTML_LANG } from "$lib/i18n/locale";
  import { loadMyPortals, type MyPortal } from "$lib/portal/client";
  import { openMemberPortal } from "$lib/portal/deposits";
  import { hasClosed } from "$lib/portal/keys";
  import { acceptShare, myFingerprint } from "$lib/portal/sharing";
  import { auth } from "$lib/stores/auth.svelte";
  import { formatSize } from "$lib/utils";
  import { isUnlocked, subscribeToVaultState } from "$lib/vault/client";
  import { unlockPrompt } from "$lib/vault/prompt.svelte";
  import { onDestroy } from "svelte";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { hrefFor } from "$lib/i18n/paths";
  import { formsAppMessages } from "$lib/i18n/messages/formsApp";
  import { portalsAppMessages } from "$lib/i18n/messages/portalsApp";

  const locale = $derived(appLocale());
  const t = $derived(formsAppMessages[locale].list);
  const l = $derived(portalsAppMessages[locale].list);

  let portals = $state<MyPortal[]>([]);
  let maxForms = $state(0);
  let isLoading = $state(true);
  let hasLoaded = $state(false);
  let errorMessage = $state<string | null>(null);
  let vaultUnlocked = $state(false);

  let busyId = $state<string | null>(null);
  let confirmDeleteId = $state<string | null>(null);
  let isDeleting = $state(false);

  const ownedCount = $derived(portals.filter((p) => p.role === "owner").length);
  const confirmDeletePortal = $derived(
    confirmDeleteId ? (portals.find((p) => p.id === confirmDeleteId) ?? null) : null,
  );

  let storage = $state<{ usedBytes: number; quotaBytes: number } | null>(null);

  async function load() {
    if (!auth.user) return;
    errorMessage = null;
    // Shown next to the list; the page works without it.
    void api
      .getMyUsage()
      .then((u) => (storage = u.storage ?? null))
      .catch(() => {});
    try {
      vaultUnlocked = await isUnlocked(auth.user.id);
      const res = await loadMyPortals(auth.user.id, window.location.origin);
      portals = res.portals.filter((p) => p.kind === "form");
      maxForms = res.maxForms;
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : t.errors.load;
    } finally {
      isLoading = false;
    }
  }

  $effect(() => {
    if (!auth.loaded || !auth.user || hasLoaded) return;
    hasLoaded = true;
    void load();
  });

  // Titles and links appear as soon as the vault is unlocked, and are
  // dropped again when it locks.
  const unsubscribe = subscribeToVaultState(() => {
    if (hasLoaded) void load();
  });
  onDestroy(unsubscribe);

  async function copyLink(portal: MyPortal) {
    if (!portal.link) return;
    try {
      await navigator.clipboard.writeText(portal.link);
    } catch {
      errorMessage = l.errors.copy;
    }
  }

  async function toggleDisabled(portal: MyPortal) {
    if (busyId) return;
    busyId = portal.id;
    errorMessage = null;
    try {
      await api.updatePortal(portal.id, { isDisabled: !portal.isDisabled });
      portals = portals.map((p) =>
        p.id === portal.id ? { ...p, isDisabled: !portal.isDisabled } : p,
      );
      toast.say(portal.isDisabled ? t.switchedOn : t.switchedOff);
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : t.errors.update;
    } finally {
      busyId = null;
    }
  }

  // ─── forms shared with this account ───────────────────────────────────────
  let acceptId = $state<string | null>(null);
  let isAccepting = $state(false);
  let acceptError = $state<string | null>(null);
  let ownFingerprint = $state<string | null>(null);
  let leaveId = $state<string | null>(null);
  let isLeaving = $state(false);

  const acceptPortal = $derived(acceptId ? (portals.find((p) => p.id === acceptId) ?? null) : null);
  const leavePortal = $derived(leaveId ? (portals.find((p) => p.id === leaveId) ?? null) : null);

  async function openAccept(portal: MyPortal) {
    // Accepting stores the keys in the vault.
    if (auth.needsVaultSetup) {
      goto("/setup/vault");
      return;
    }
    if (!vaultUnlocked) {
      unlockPrompt.request();
      return;
    }
    acceptError = null;
    ownFingerprint = await myFingerprint();
    acceptId = portal.id;
  }

  async function confirmAccept() {
    if (!auth.user || !acceptId || isAccepting) return;
    isAccepting = true;
    acceptError = null;
    try {
      const result = await acceptShare(auth.user.id, acceptId);
      if (!result.ok) {
        acceptError =
          result.reason === "locked"
            ? l.errors.locked
            : t.errors.notSealed;
        return;
      }
      acceptId = null;
      await load();
    } catch (err) {
      acceptError = err instanceof Error ? err.message : l.errors.accept;
    } finally {
      isAccepting = false;
    }
  }

  async function confirmLeave() {
    if (!auth.user || !leaveId || isLeaving) return;
    isLeaving = true;
    errorMessage = null;
    try {
      await api.removePortalMember(leaveId, auth.user.id);
      portals = portals.filter((p) => p.id !== leaveId);
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : t.errors.leave;
    } finally {
      leaveId = null;
      isLeaving = false;
    }
  }

  async function confirmDelete() {
    if (!confirmDeleteId || isDeleting) return;
    isDeleting = true;
    errorMessage = null;
    try {
      await api.deletePortal(confirmDeleteId);
      portals = portals.filter((p) => p.id !== confirmDeleteId);
      confirmDeleteId = null;
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : t.errors.delete;
      confirmDeleteId = null;
    } finally {
      isDeleting = false;
    }
  }

  // ─── keeping a form's setup as a template ─────────────────────────────────
  let templateOf = $state<MyPortal | null>(null);
  let templateName = $state("");
  let savingTemplate = $state(false);
  let templateError = $state<string | null>(null);

  function askTemplate(portal: MyPortal) {
    templateOf = portal;
    templateName = (portal.title ?? "").slice(0, TEMPLATE_NAME_MAX);
    templateError = null;
  }

  async function confirmTemplate(e: Event) {
    e.preventDefault();
    if (!auth.user || !templateOf || savingTemplate || !templateName.trim()) return;
    savingTemplate = true;
    templateError = null;
    try {
      const opened = await openMemberPortal(auth.user.id, templateOf.id, window.location.origin);
      if (!opened.ok) {
        templateError =
          opened.reason === "locked" ? l.errors.locked : t.errors.cantOpen;
        return;
      }
      const form = opened.portal;
      const saved = await saveTemplate(auth.user.id, {
        name: templateName.trim(),
        title: form.title,
        lang: form.lang ?? DEFAULT_LOCALE,
        message: form.message,
        thanks: form.thanks,
        questions: form.questions,
        notifyOnDelivery: form.notifyOnDelivery,
      });
      if (!saved) {
        templateError = l.errors.locked;
        return;
      }
      toast.say(t.templateSaved(templateName.trim()));
      templateOf = null;
    } catch (err) {
      templateError =
        err instanceof ApiError && err.code === "template_limit_reached"
          ? t.errors.templateLimit
          : err instanceof ApiError && err.code === "forms_require_paid_plan"
            ? t.errors.templatePaid
            : t.errors.templateSave;
    } finally {
      savingTemplate = false;
    }
  }

  const dateFmt = $derived(
    new Intl.DateTimeFormat(HTML_LANG[locale], { year: "numeric", month: "short", day: "numeric" }),
  );

  function nameOf(portal: MyPortal): string {
    if (portal.state === "open") return portal.title ?? "";
    if (portal.state === "invited") return t.from(portal.sharedBy?.email ?? l.someone);
    return portal.state === "locked" ? t.locked : t.unreadable;
  }

  function subOf(portal: MyPortal): string {
    if (portal.state === "unreadable") return t.unreadableNote(portal.role === "owner");
    if (portal.state === "invited") return l.invitedNote;
    const made = l.created(dateFmt.format(new Date(portal.createdAt)));
    return portal.role === "member" ? `${made}, ${l.sharedBy(portal.sharedBy?.email ?? l.someoneElse)}` : made;
  }

  function statusOf(portal: MyPortal): { label: string; kind: "ok" | "new" | "off" } {
    if (portal.state === "invited") return { label: l.waiting, kind: "new" };
    if (portal.isDisabled) return { label: l.off, kind: "off" };
    if (hasClosed(portal.closesAt)) return { label: l.closed, kind: "off" };
    return { label: t.open, kind: "ok" };
  }

  function openRow(portal: MyPortal) {
    if (portal.state === "open") void goto(`/dashboard/forms/${portal.id}`);
    else if (portal.state === "invited") void openAccept(portal);
    else if (portal.state === "locked") unlockPrompt.request();
  }

  type MoreItem = { label: string; onSelect: () => void; careful?: boolean; disabled?: boolean };

  function moreOf(portal: MyPortal): MoreItem[] {
    const busy = busyId === portal.id;
    const items: MoreItem[] = [];
    if (portal.link) items.push({ label: l.copyLink, onSelect: () => void copyLink(portal) });
    if (portal.role === "member") {
      items.push({
        label: portal.state === "invited" ? l.decline : l.leave,
        careful: true,
        disabled: busy,
        onSelect: () => (leaveId = portal.id),
      });
    }
    if (portal.role === "owner") {
      if (portal.state === "open") {
        items.push(
          { label: t.edit, onSelect: () => void goto(`/dashboard/forms/${portal.id}/settings`) },
          { label: l.duplicate, onSelect: () => void goto(`/dashboard/forms/new?from=${portal.id}`) },
          { label: t.saveAsTemplate, onSelect: () => askTemplate(portal) },
        );
      }
      items.push(
        { label: portal.isDisabled ? l.switchOn : l.switchOff, disabled: busy, onSelect: () => void toggleDisabled(portal) },
        { label: l.delete, careful: true, disabled: busy, onSelect: () => (confirmDeleteId = portal.id) },
      );
    }
    return items;
  }
</script>

<Seo title={t.seoTitle} robots="noindex" />

<PageLayout width="5xl">
  {#if !auth.loaded || (auth.user && isLoading)}
    <p class="quiet" role="status" aria-live="polite">{l.loading}</p>
  {:else if auth.user}
    <header class="top">
      <div class="what">
        <h1>{t.title}</h1>
        <p class="quiet">{t.tagline}</p>
      </div>
      <!-- The empty state has its own button; two would be one too many. -->
      {#if maxForms > 0 && portals.length > 0}
        <Button kind="primary" href="/dashboard/forms/new">{t.newForm}</Button>
      {/if}
    </header>

    <div class="stack">
      {#if errorMessage}
        <Notice kind="bad" title={errorMessage} />
      {/if}

      {#if auth.needsVaultSetup && maxForms > 0}
        <Notice title={t.needsVaultTitle}>
          {t.needsVaultNote}
          {#snippet action()}
            <Button kind="plain" size="sm" href="/setup/vault">{l.setUpVault}</Button>
          {/snippet}
        </Notice>
      {:else if !vaultUnlocked && maxForms > 0}
        <Notice title={t.lockedTitle}>
          {t.lockedNote}
          {#snippet action()}
            <Button kind="plain" size="sm" onclick={() => unlockPrompt.request()}>{l.unlockVault}</Button>
          {/snippet}
        </Notice>
      {/if}

      {#if maxForms === 0 && portals.length === 0}
        <div class="none">
          <Ghost state="idle" size={56} />
          <strong>{t.paidTitle}</strong>
          <p>{t.paidBody}</p>
          <Button kind="primary" href={hrefFor("/pricing", locale)}>{t.seePro(euro(PRO_PRICE.monthly, locale))}</Button>
        </div>
      {:else if portals.length === 0}
        <div class="none">
          <Ghost state="asleep" size={56} />
          <strong>{t.emptyTitle}</strong>
          <p>{t.emptyBody}</p>
          <Button kind="primary" href="/dashboard/forms/new">{t.createFirst}</Button>
        </div>
      {:else}
        <div>
          <List cols="minmax(0, 1fr) 5.5rem 7.5rem 5rem 8.5rem" actions="7.5rem">
            {#snippet head()}
              <span>{t.colForm}</span>
              <span class="r">{t.colResponses}</span>
              <span class="r">{t.colLast}</span>
              <span class="r">{l.colStored}</span>
              <span>{l.colStatus}</span>
            {/snippet}

            {#each portals as portal (portal.id)}
              {@const status = statusOf(portal)}
              {@const more = moreOf(portal)}
              <ListRow
                name={nameOf(portal)}
                sub={subOf(portal)}
                mark={portal.unseen > 0 ? l.newCount(portal.unseen) : undefined}
                gone={status.kind === "off"}
                onOpen={() => openRow(portal)}
              >
                {#snippet cells()}
                  <span class="num r wide">{portal.deliveries}</span>
                  <span class="num r wide">
                    {portal.lastDeliveryAt ? dateFmt.format(new Date(portal.lastDeliveryAt)) : l.noneYet}
                  </span>
                  <span class="num r wide">{portal.storedBytes > 0 ? formatSize(portal.storedBytes) : "0"}</span>
                  <Status kind={status.kind}>{status.label}</Status>
                {/snippet}
                {#snippet actions()}
                  {#if portal.state === "invited"}
                    <Button kind="plain" size="sm" onclick={() => openAccept(portal)}>{l.accept}</Button>
                  {:else if portal.link}
                    <Button kind="plain" size="sm" class="wide" aria-label={l.copyLinkFor(portal.title ?? "")} onclick={() => copyLink(portal)}>
                      {l.copyLink}
                    </Button>
                  {/if}
                  {#if more.length > 0}
                    <MoreMenu label={t.moreFor(portal.title)} items={more} />
                  {/if}
                {/snippet}
              </ListRow>
            {/each}
          </List>

          {#if maxForms > 0}
            <p class="foot">
              {t.onPlan(ownedCount, maxForms)}
              {#if storage}
                {l.storage(formatSize(storage.usedBytes), formatSize(storage.quotaBytes))}
                <a href="/dashboard/settings/usage">{l.details}</a>
              {/if}
            </p>
          {/if}
        </div>
      {/if}
    </div>
  {/if}
</PageLayout>

<Dialog open={confirmDeletePortal !== null} title={t.deleteTitle} onClose={() => (confirmDeleteId = null)}>
  {t.deleteBody}
  {#snippet actions()}
    <Button kind="soft" onclick={() => (confirmDeleteId = null)} disabled={isDeleting}>{l.keep}</Button>
    <Button kind="final" onclick={confirmDelete} working={isDeleting}>{t.deleteForm}</Button>
  {/snippet}
</Dialog>

<Dialog
  open={templateOf !== null}
  title={t.templateTitle}
  onClose={() => {
    if (!savingTemplate) templateOf = null;
  }}
>
  <form id="save-template" class="dform" onsubmit={confirmTemplate} novalidate>
    <p>{t.templateBody}</p>
    <Field
      label={t.templateName}
      maxlength={TEMPLATE_NAME_MAX}
      autocomplete="off"
      bind:value={templateName}
      disabled={savingTemplate}
      error={templateError ?? undefined}
    />
  </form>
  {#snippet actions()}
    <Button kind="soft" onclick={() => (templateOf = null)} disabled={savingTemplate}>{l.cancel}</Button>
    <Button kind="strong" type="submit" form="save-template" disabled={!templateName.trim()} working={savingTemplate}>
      {t.saveTemplate}
    </Button>
  {/snippet}
</Dialog>

<Dialog open={acceptPortal !== null} title={t.acceptTitle} onClose={() => (acceptId = null)}>
  <div class="dform">
    <p>{t.acceptBody(acceptPortal?.sharedBy?.email ?? null)}</p>
    <dl>
      <div><dt>{l.theirKey}</dt><dd>{acceptPortal?.sharedBy?.fingerprint ?? l.unknown}</dd></div>
      <div><dt>{l.yourKey}</dt><dd>{ownFingerprint ?? l.unknown}</dd></div>
    </dl>
    <p>{l.compare}</p>
    {#if acceptError}
      <Notice kind="bad" title={acceptError} />
    {/if}
  </div>
  {#snippet actions()}
    <Button kind="soft" onclick={() => (acceptId = null)} disabled={isAccepting}>{l.notNow}</Button>
    <Button kind="strong" onclick={confirmAccept} working={isAccepting}>{l.accept}</Button>
  {/snippet}
</Dialog>

<Dialog
  open={leavePortal !== null}
  title={leavePortal?.state === "invited" ? t.declineTitle : t.leaveTitle}
  onClose={() => (leaveId = null)}
>
  {t.leaveBody}
  {#snippet actions()}
    <Button kind="soft" onclick={() => (leaveId = null)} disabled={isLeaving}>{l.cancel}</Button>
    <Button kind="final" onclick={confirmLeave} working={isLeaving}>
      {leavePortal?.state === "invited" ? l.decline : l.leave}
    </Button>
  {/snippet}
</Dialog>

<style>
  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    justify-content: space-between;
    gap: 12px 20px;
    margin-bottom: 18px;
  }
  .what {
    display: grid;
    gap: 5px;
    min-width: 0;
  }
  h1 {
    margin: 0;
    font-size: 26px;
    line-height: 1.15;
    font-weight: 520;
    letter-spacing: -0.03em;
    color: var(--t-ink);
  }
  .quiet {
    margin: 0;
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .stack {
    display: grid;
    gap: 14px;
  }
  .foot {
    margin: 0;
    padding-top: 10px;
    font-size: 12.5px;
    color: var(--t-ink-2);
    font-variant-numeric: tabular-nums;
  }
  .foot a {
    color: var(--t-ink);
    text-decoration: underline;
    text-decoration-color: var(--t-hair-2);
    text-underline-offset: 3px;
    border-radius: 3px;
  }
  .foot a:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .none {
    display: grid;
    justify-items: center;
    text-align: center;
    gap: 3px;
    padding: 56px 16px;
    color: var(--t-ink);
  }
  .none strong {
    margin-top: 10px;
    font-size: 15px;
    font-weight: 560;
  }
  .none p {
    max-width: 30rem;
    margin: 0 0 10px;
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .dform {
    display: grid;
    gap: 10px;
  }
  .dform p {
    margin: 0;
  }
  dl {
    margin: 0;
    display: grid;
    gap: 8px;
  }
  dt {
    font-size: 12px;
    color: var(--t-ink-2);
  }
  dd {
    margin: 0;
    font-family: ui-monospace, "SF Mono", Menlo, monospace;
    font-size: 12px;
    color: var(--t-ink);
    overflow-wrap: anywhere;
  }
</style>
