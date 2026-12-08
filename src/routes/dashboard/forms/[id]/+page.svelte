<script lang="ts">
  // The responses to one form. Answers and files are decrypted here with the
  // form's private key from the member's vault.

  import { page } from "$app/stores";
  import PageLayout from "$lib/components/PageLayout.svelte";
  import PortalSharingDrawer from "$lib/components/PortalSharingDrawer.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import Dialog from "$lib/components/v3/Dialog.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import Ghost from "$lib/components/v3/Ghost.svelte";
  import List from "$lib/components/v3/List.svelte";
  import ListRow from "$lib/components/v3/ListRow.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import Segmented from "$lib/components/v3/Segmented.svelte";
  import Status from "$lib/components/v3/Status.svelte";
  import ResponseDrawer from "$lib/components/form/ResponseDrawer.svelte";
  import ResponseSummary from "$lib/components/form/ResponseSummary.svelte";
  import { api } from "$lib/api/client";
  import { saveDecryptedFile, StreamInterruptedError } from "$lib/download/saveFile";
  import { saveTextFile } from "$lib/download/saveTextFile";
  import { answersCsv, answerText, leadingAnswer } from "$lib/form/answers";
  import { pickedOption, summarise, type QuestionSummary } from "$lib/form/summary";
  import { loadDeposits, openMemberPortal, type OpenedDeposit, type OpenedMemberPortal } from "$lib/portal/deposits";
  import { hasClosed } from "$lib/portal/keys";
  import { buildReceiptText } from "$lib/portal/receipt";
  import { loadSharing, type PortalSharing } from "$lib/portal/sharing";
  import { auth } from "$lib/stores/auth.svelte";
  import { formatSize } from "$lib/utils";
  import { subscribeToVaultState } from "$lib/vault/client";
  import { unlockPrompt } from "$lib/vault/prompt.svelte";
  import { onDestroy } from "svelte";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { formsAppMessages } from "$lib/i18n/messages/formsApp";
  import { portalsAppMessages } from "$lib/i18n/messages/portalsApp";

  const locale = $derived(appLocale());
  const t = $derived(formsAppMessages[locale].responses);
  const d = $derived(portalsAppMessages[locale].detail);
  const l = $derived(portalsAppMessages[locale].list);

  type Phase = "loading" | "locked" | "missing" | "unreadable" | "ready";
  type FileStatus = "idle" | "downloading" | "complete" | "error";

  const formId = $derived($page.params.id ?? "");

  let phase = $state<Phase>("loading");
  let form = $state<OpenedMemberPortal | null>(null);
  let responses = $state<OpenedDeposit[]>([]);
  let unreadable = $state(0);
  let nextCursor = $state<string | null>(null);
  let isLoadingMore = $state(false);
  let errorMessage = $state<string | null>(null);
  let hasLoaded = $state(false);

  let fileStates = $state<Record<string, { status: FileStatus; percent: number; error?: string }>>({});
  let confirmDeleteId = $state<string | null>(null);
  let isDeleting = $state(false);
  let copied = $state(false);

  // ─── finding a response ───────────────────────────────────────────────────
  type Filter = "all" | "new" | "soon";
  const SOON_DAYS = 7;

  let query = $state("");
  let filter = $state<Filter>("all");
  let openId = $state<string | null>(null);
  let seenBefore = $state<string | null>(null);

  // ─── summary ──────────────────────────────────────────────────────────────
  let view = $state<"responses" | "summary">("responses");
  /** Set by picking an option in the summary: only responses that chose it. */
  let picked = $state<{ questionId: string; value: string | boolean; label: string } | null>(null);
  let loadingAll = $state(false);
  const summaries = $derived(view === "summary" ? summarise(form?.questions ?? [], responses) : []);

  function daysUntil(iso: string): number {
    return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
  }

  const hasFileQuestions = $derived((form?.questions ?? []).some((q) => q.type === "file"));
  const rows = $derived(
    responses.map((response) => {
      const answers = response.answers ?? [];
      return {
        response,
        lead: leadingAnswer(answers),
        // The second answer worth showing, under the first.
        second: answers.filter((a) => a.type !== "file" && a.value !== null).map((a) => answerText(a, t))[1] ?? null,
        soon: daysUntil(response.expiresAt) <= SOON_DAYS,
        isNew: seenBefore !== null && response.createdAt > seenBefore,
        haystack: [response.reference, ...answers.map((a) => answerText(a, t)), ...response.files.map((f) => f.name)]
          .join("\n")
          .toLowerCase(),
      };
    }),
  );
  const counts = $derived({
    all: rows.length,
    new: rows.filter((r) => r.isNew).length,
    soon: rows.filter((r) => r.soon).length,
  });
  const filters = $derived<{ id: Filter; label: string }[]>([
    { id: "all", label: d.filters.all },
    ...(rows.some((r) => r.isNew) ? [{ id: "new" as const, label: d.filters.new }] : []),
    { id: "soon", label: d.filters.soon },
  ]);
  const visible = $derived.by(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (filter === "all" || (filter === "new" ? r.isNew : r.soon)) &&
        (needle === "" || r.haystack.includes(needle)) &&
        (!picked || pickedOption(r.response.answers, picked.questionId, picked.value)),
    );
  });
  const openResponse = $derived(responses.find((r) => r.id === openId) ?? null);

  // ─── sharing with one other account ───────────────────────────────────────
  let sharing = $state<PortalSharing | null>(null);
  let sharingOpen = $state(false);
  const readyInvite = $derived(sharing?.invites.find((i) => i.ready) ?? null);
  const sharingLabel = $derived(
    sharing?.guests.length ? d.sharedWithOne : sharing?.invites.length ? d.sharingInvited : d.sharing,
  );

  async function reloadSharing() {
    if (form?.role !== "owner") return;
    try {
      sharing = await loadSharing(form.id);
    } catch {
      sharing = null;
    }
  }

  async function load() {
    if (!auth.user) return;
    errorMessage = null;
    try {
      const opened = await openMemberPortal(auth.user.id, formId, window.location.origin);
      if (!opened.ok) {
        form = null;
        phase = opened.reason === "locked" ? "locked" : opened.reason === "not_found" ? "missing" : "unreadable";
        return;
      }
      form = opened.portal;
      void reloadSharing();
      const first = await loadDeposits(opened.portal);
      if (seenBefore === null) {
        seenBefore = first.lastSeenAt;
        void api.markPortalSeen(opened.portal.id).catch(() => {});
      }
      responses = first.deposits;
      unreadable = first.unreadable;
      nextCursor = first.nextCursor;
      phase = "ready";
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : t.errors.load;
      phase = form ? "ready" : "missing";
    }
  }

  $effect(() => {
    if (!auth.loaded || !auth.user || hasLoaded) return;
    hasLoaded = true;
    void load();
  });

  const unsubscribe = subscribeToVaultState(() => {
    if (hasLoaded) void load();
  });
  onDestroy(unsubscribe);

  async function loadMore() {
    if (!form || !nextCursor || isLoadingMore) return;
    isLoadingMore = true;
    try {
      const more = await loadDeposits(form, nextCursor);
      responses = [...responses, ...more.deposits];
      unreadable += more.unreadable;
      nextCursor = more.nextCursor;
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : d.errors.more;
    } finally {
      isLoadingMore = false;
    }
  }

  // ─── files ────────────────────────────────────────────────────────────────

  async function download(response: OpenedDeposit, fileId: string) {
    if (!form) return;
    const file = response.files.find((f) => f.id === fileId);
    if (!file || fileStates[fileId]?.status === "downloading") return;
    fileStates[fileId] = { status: "downloading", percent: 0 };
    try {
      const { downloadUrl } = await api.getDepositFileUrl(form.id, fileId);
      await saveDecryptedFile({
        downloadUrl,
        key: response.key,
        fileIv: file.fileIv,
        size: file.size,
        name: file.name,
        mimeType: file.mimeType,
        onProgress: (percent) => {
          fileStates[fileId] = { status: "downloading", percent };
        },
      });
      fileStates[fileId] = { status: "complete", percent: 100 };
    } catch (err) {
      fileStates[fileId] = {
        status: "error",
        percent: 0,
        error:
          err instanceof StreamInterruptedError
            ? d.errors.interrupted
            : d.errors.download,
      };
    }
  }

  let downloadingAll = $state<string | null>(null);

  async function downloadAll(response: OpenedDeposit) {
    if (downloadingAll) return;
    downloadingAll = response.id;
    try {
      for (const file of response.files) {
        if (fileStates[file.id]?.status === "complete") continue;
        await download(response, file.id);
        if (fileStates[file.id]?.status === "error") {
          openId = response.id;
          break;
        }
      }
    } finally {
      downloadingAll = null;
    }
  }

  function allSaved(response: OpenedDeposit): boolean {
    return response.files.every((f) => fileStates[f.id]?.status === "complete");
  }

  // ─── records and export ───────────────────────────────────────────────────

  function saveRecord(response: OpenedDeposit) {
    if (!form) return;
    saveTextFile(
      `tessil-${response.reference}.txt`,
      buildReceiptText({
        kind: "received",
        locale,
        portalTitle: form.title,
        reference: response.reference,
        at: new Date(response.createdAt),
        note: null,
        answers: (response.answers ?? []).map((a) => ({ label: a.label, value: answerText(a, t) })),
        files: response.files.map((f) => ({ name: f.name, size: formatSize(f.plainSize) })),
        deletedOn: new Date(response.expiresAt),
      }),
    );
  }

  let exporting = $state(false);
  // Responses whose answers did not load or open: they would pass for empty ones.
  const unreadAnswers = $derived(responses.filter((r) => r.answersUnreadable).length);
  let exportNote = $state<string | null>(null);

  /** Loads every older response. Throws when a page does not come. */
  async function loadAll() {
    while (nextCursor) {
      const before = nextCursor;
      await loadMore();
      if (nextCursor === before) throw new Error(t.errors.loadAll);
    }
  }

  // A summary of some responses would mislead, so it waits for all of them.
  async function showSummary() {
    view = "summary";
    if (!nextCursor || loadingAll) return;
    loadingAll = true;
    errorMessage = null;
    try {
      await loadAll();
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : t.errors.loadEvery;
    } finally {
      loadingAll = false;
    }
  }

  function pick(question: QuestionSummary, value: string | boolean) {
    picked = {
      questionId: question.id,
      value,
      label: `${question.label}: ${typeof value === "boolean" ? (value ? t.yes : t.no) : value}`,
    };
    view = "responses";
  }

  // Loads every older response first, so the file holds them all.
  async function exportCsv() {
    if (!form || exporting) return;
    exporting = true;
    errorMessage = null;
    try {
      await loadAll();
      const pad = (n: number) => String(n).padStart(2, "0");
      const stamp = (iso: string) => {
        const d = new Date(iso);
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
      };
      const csv = answersCsv(
        form.questions,
        [...responses]
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
          .map((r) => ({ reference: r.reference, receivedAt: stamp(r.createdAt), answers: r.answers ?? [] })),
        { ...formsAppMessages[locale].csv, yes: t.yes, no: t.no },
      );
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tessil-${form.title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase() || "form"}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      exportNote =
        unreadAnswers > 0
          ? t.exportNote(unreadAnswers)
          : null;
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : t.errors.export;
    } finally {
      exporting = false;
    }
  }

  async function confirmDelete() {
    if (!form || !confirmDeleteId || isDeleting) return;
    isDeleting = true;
    try {
      await api.deleteDeposit(form.id, confirmDeleteId);
      responses = responses.filter((r) => r.id !== confirmDeleteId);
      if (openId === confirmDeleteId) openId = null;
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : t.errors.delete;
    } finally {
      confirmDeleteId = null;
      isDeleting = false;
    }
  }

  async function copyLink() {
    if (!form) return;
    try {
      await navigator.clipboard.writeText(form.link);
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      errorMessage = d.errors.copy;
    }
  }

  const shortFmt = $derived(
    new Intl.DateTimeFormat(locale === "nl" ? "nl-NL" : undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }),
  );

  function daysLeft(iso: string): string {
    const days = daysUntil(iso);
    if (days <= 0) return d.today;
    return d.inDays(days);
  }
</script>

<Seo title={t.seoTitle(form?.title ?? null)} robots="noindex" />

<PageLayout width="5xl">
  <a class="back" href="/dashboard/forms">
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3.5 5 8l4.5 4.5" /></svg>
    {t.allForms}
  </a>

  {#if phase === "loading"}
    <p class="quiet" role="status" aria-live="polite">{d.loading}</p>
  {:else if phase === "locked"}
    <Notice title={auth.needsVaultSetup ? d.needsVault : d.vaultLocked}>
      {t.lockedBody}
      {#snippet action()}
        {#if auth.needsVaultSetup}
          <Button kind="plain" size="sm" href="/setup/vault">{d.setUpVault}</Button>
        {:else}
          <Button kind="plain" size="sm" onclick={() => unlockPrompt.request()}>{d.unlockVault}</Button>
        {/if}
      {/snippet}
    </Notice>
  {:else if phase === "missing" || phase === "unreadable"}
    <Notice kind={errorMessage ? "bad" : "plain"} title={phase === "missing" ? t.notFound : t.cantOpen}>
      {errorMessage ?? (phase === "missing" ? t.notFoundBody : d.cantOpenBody)}
    </Notice>
  {:else if form}
    {@const over = form.isDisabled || hasClosed(form.closesAt)}
    <header class="top">
      <div class="what">
        <div class="h">
          <h1>{form.title}</h1>
          <Status kind={over ? "off" : "ok"}>{form.isDisabled ? d.off : hasClosed(form.closesAt) ? d.closed : t.open}</Status>
        </div>
        <p class="quiet">{form.role === "member" ? t.taglineMember : t.taglineOwner}</p>
      </div>
      <div class="acts">
        {#if form.role === "owner"}
          <Button kind="plain" href="/dashboard/forms/{form.id}/settings">{t.editForm}</Button>
          <Button kind="plain" onclick={() => (sharingOpen = true)}>{sharingLabel}</Button>
        {/if}
        <Button kind="primary" onclick={copyLink}>
          {#key copied}<span class="t-in">{copied ? d.copied : d.copyLink}</span>{/key}
        </Button>
      </div>
    </header>

    <div class="stack">
      {#if errorMessage}
        <Notice kind="bad" title={errorMessage} />
      {/if}

      {#if exportNote}
        <Notice kind="warn" title={exportNote}>
          {#snippet action()}
            <Button kind="plain" size="sm" onclick={() => (exportNote = null)}>{t.gotIt}</Button>
          {/snippet}
        </Notice>
      {/if}

      {#if readyInvite}
        <Notice title={t.readyInvite(readyInvite.email)}>
          {#snippet action()}
            <Button kind="plain" size="sm" onclick={() => (sharingOpen = true)}>{d.giveAccess}</Button>
          {/snippet}
        </Notice>
      {/if}

      {#if unreadable > 0}
        <Notice kind="warn" title={t.unreadable(unreadable)} />
      {/if}

      {#if responses.length === 0}
        <div class="none first">
          <Ghost state="asleep" size={56} />
          <strong>{t.emptyTitle}</strong>
          <p>{t.emptyBody}</p>
          <Button onclick={copyLink}>{copied ? d.copied : d.copyLink}</Button>
        </div>
      {:else}
        <div class="bar">
          <Segmented
            size="sm"
            label={t.view}
            value={view}
            onChange={(v) => (v === "summary" ? void showSummary() : (view = v))}
            options={[
              { value: "responses", label: t.tabResponses },
              { value: "summary", label: t.tabSummary },
            ]}
          />
          {#if view === "responses"}
            <div class="search">
              <Field label={t.search} hideLabel type="search" placeholder={t.searchPlaceholder} bind:value={query}>
                {#snippet lead()}
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
                {/snippet}
              </Field>
            </div>
            <Segmented
              size="sm"
              label={d.show}
              bind:value={filter}
              options={filters.map((f) => ({ value: f.id, label: counts[f.id] > 0 && f.id !== "all" ? `${f.label} ${counts[f.id]}` : f.label }))}
            />
            <span class="grow"></span>
            <Button onclick={exportCsv} working={exporting}>{t.exportCsv}</Button>
          {/if}
        </div>

        {#if view === "summary"}
          {#if loadingAll}
            <p class="quiet" role="status">{t.loadingAll(responses.length)}</p>
          {:else if nextCursor}
            <Notice kind="warn" title={t.newestOnly(responses.length)} />
          {/if}
          {#if unreadAnswers > 0}
            <Notice kind="warn" title={t.unreadAnswers(unreadAnswers)} />
          {/if}
          <ResponseSummary {summaries} total={responses.length} onPick={pick} onOpen={(id) => (openId = id)} />
        {:else}
          {#if picked}
            <p class="chip">
              <span class="quiet">{t.answered}</span>
              <span class="tag">
                <span>{picked.label}</span>
                <button type="button" aria-label={t.showAll} onclick={() => (picked = null)}>
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7" /></svg>
                </button>
              </span>
            </p>
          {/if}

          <div>
            <List cols={hasFileQuestions ? "minmax(0, 1fr) 8.5rem 8rem 6.5rem" : "minmax(0, 1fr) 8.5rem 6.5rem"} actions="4rem">
              {#snippet head()}
                <span>{t.colResponse}</span>
                <span class="r">{d.colReceived}</span>
                {#if hasFileQuestions}<span class="r">{d.colFiles}</span>{/if}
                <span class="r">{d.colDeleted}</span>
              {/snippet}

              {#each visible as row (row.response.id)}
                {@const response = row.response}
                <ListRow
                  name={row.lead ?? response.reference}
                  sub={[row.lead ? response.reference : null, row.second, response.answersUnreadable ? t.answersUnreadable : null]
                    .filter(Boolean)
                    .join(", ")}
                  mark={row.isNew ? d.newBadge : undefined}
                  current={openId === response.id}
                  onOpen={() => (openId = response.id)}
                >
                  {#snippet cells()}
                    <span class="num r wide">{shortFmt.format(new Date(response.createdAt))}</span>
                    {#if hasFileQuestions}
                      <span class="num r wide">
                        {response.files.length > 0 ? `${response.files.length}, ${formatSize(response.totalBytes)}` : t.none}
                      </span>
                    {/if}
                    <span class="num r" class:soon={row.soon}>{daysLeft(response.expiresAt)}</span>
                  {/snippet}
                  {#snippet actions()}
                    {#if response.files.length > 0}
                      <Button
                        kind="plain"
                        size="sm"
                        icon
                        aria-label={t.downloadFilesOf(response.reference)}
                        onclick={() => downloadAll(response)}
                        disabled={downloadingAll !== null && downloadingAll !== response.id}
                        working={downloadingAll === response.id}
                      >
                        {#if allSaved(response)}
                          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" /></svg>
                        {:else}
                          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5v8m0 0 3-3m-3 3-3-3M3 13.5h10" /></svg>
                        {/if}
                      </Button>
                    {/if}
                    <Button kind="plain" size="sm" icon aria-label={d.deleteRef(response.reference)} onclick={() => (confirmDeleteId = response.id)}>
                      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5v-2h3v2M4.5 4.5l.6 8.5h5.8l.6-8.5" /></svg>
                    </Button>
                  {/snippet}
                </ListRow>
              {:else}
                <div class="none">
                  <strong>{t.noMatchTitle}</strong>
                  <p>{t.noMatch}</p>
                  <Button
                    onclick={() => {
                      query = "";
                      filter = "all";
                      picked = null;
                    }}
                  >
                    {t.showAll}
                  </Button>
                </div>
              {/each}
            </List>

            <div class="foot">
              <span role="status">{t.showing(visible.length, responses.length, nextCursor !== null)}</span>
              {#if nextCursor}
                <Button size="sm" onclick={loadMore} working={isLoadingMore}>{d.showOlder}</Button>
              {/if}
            </div>
          </div>
        {/if}
      {/if}
    </div>
  {/if}
</PageLayout>

<ResponseDrawer
  open={openResponse !== null}
  response={openResponse}
  questions={form?.questions ?? []}
  {fileStates}
  busy={downloadingAll !== null}
  onClose={() => (openId = null)}
  onDownload={(fileId) => openResponse && download(openResponse, fileId)}
  onDownloadAll={() => openResponse && downloadAll(openResponse)}
  onSaveRecord={() => openResponse && saveRecord(openResponse)}
  onDelete={() => (confirmDeleteId = openId)}
/>

{#if auth.user && form?.role === "owner"}
  <PortalSharingDrawer
    open={sharingOpen}
    userId={auth.user.id}
    portalId={form.id}
    {sharing}
    onClose={() => (sharingOpen = false)}
    onChanged={reloadSharing}
    noun="form"
  />
{/if}

<Dialog open={confirmDeleteId !== null} title={t.deleteTitle} onClose={() => (confirmDeleteId = null)}>
  {t.deleteBody}
  {#snippet actions()}
    <Button kind="soft" onclick={() => (confirmDeleteId = null)} disabled={isDeleting}>{l.keep}</Button>
    <Button kind="final" onclick={confirmDelete} working={isDeleting}>{t.deleteResponse}</Button>
  {/snippet}
</Dialog>

<style>
  .back {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-bottom: 14px;
    font-size: 13px;
    color: var(--t-ink-2);
    border-radius: 6px;
  }
  .back svg {
    width: 14px;
    height: 14px;
  }
  @media (hover: hover) {
    .back:hover {
      color: var(--t-ink);
    }
  }
  .back:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    justify-content: space-between;
    gap: 14px 20px;
    margin-bottom: 22px;
  }
  .what {
    min-width: 0;
    display: grid;
    gap: 5px;
  }
  .h {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    min-width: 0;
  }
  h1 {
    margin: 0;
    min-width: 0;
    font-size: 26px;
    line-height: 1.15;
    font-weight: 520;
    letter-spacing: -0.03em;
    color: var(--t-ink);
    overflow-wrap: anywhere;
  }
  .acts {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .quiet {
    margin: 0;
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .stack {
    display: grid;
    gap: 12px;
    min-width: 0;
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 10px;
  }
  .search {
    width: 17rem;
    max-width: 100%;
  }
  .search svg {
    width: 14px;
    height: 14px;
    color: var(--t-ink-3);
    flex: none;
  }
  .grow {
    flex: 1;
  }
  .chip {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }
  .tag {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
    height: 26px;
    padding: 0 3px 0 10px;
    border-radius: 7px;
    background: var(--t-sink);
    font-size: 13px;
    color: var(--t-ink);
  }
  .tag span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tag button {
    width: 22px;
    height: 22px;
    flex: none;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 5px;
    background: none;
    color: var(--t-ink-2);
    cursor: pointer;
  }
  .tag svg {
    width: 13px;
    height: 13px;
  }
  @media (hover: hover) {
    .tag button:hover {
      color: var(--t-ink);
      background: var(--t-sink);
    }
  }
  .tag button:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 1px;
  }
  .soon {
    color: var(--t-amber) !important;
  }
  .foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 26px;
    padding-top: 10px;
    font-size: 12.5px;
    color: var(--t-ink-2);
    font-variant-numeric: tabular-nums;
  }
  .none {
    display: grid;
    justify-items: center;
    text-align: center;
    gap: 3px;
    padding: 26px 16px;
    color: var(--t-ink);
  }
  .none strong {
    font-size: 15px;
    font-weight: 560;
  }
  .none p {
    max-width: 30rem;
    margin: 0 0 10px;
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .none.first {
    padding: 56px 16px;
  }
  .none.first strong {
    margin-top: 10px;
  }
  @media (max-width: 560px) {
    .search {
      width: 100%;
    }
  }
</style>
