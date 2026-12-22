<script lang="ts">
  // What a visitor sees once a form link has opened: the owner's name and
  // message, the questions, and the confirmation. Answers and files are
  // encrypted here before anything is sent. The editor shows the same
  // component as a preview.

  import Button from "$lib/components/v3/Button.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import FileGroup from "$lib/components/v3/FileGroup.svelte";
  import FileRow from "$lib/components/v3/FileRow.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import DateField from "$lib/components/v3/DateField.svelte";
  import Sheet from "$lib/components/v3/Sheet.svelte";
  import Tick from "$lib/components/v3/Tick.svelte";
  import {
    ANSWER_LONG_MAX,
    ANSWER_SHORT_MAX,
    answerText,
    collectAnswers,
    missingAnswers,
    type AnswerDraft,
    type FormAnswer,
  } from "$lib/form/answers";
  import type { Question } from "$lib/form/questions";
  import { HTML_LANG, type Locale } from "$lib/i18n/locale";
  import { depositStrings, formStrings } from "$lib/i18n/messages";
  import { DepositError, sendDeposit, type OpenedPortal } from "$lib/portal/deposit";
  import { hasClosed, logoSrc } from "$lib/portal/keys";
  import { buildReceiptText, depositReference } from "$lib/portal/receipt";
  import { saveTextFile } from "$lib/download/saveTextFile";
  import { holdWhileUploading } from "$lib/upload/keepAwake";
  import { formatSize } from "$lib/utils";

  type Phase = "ready" | "sending" | "done";
  type RowStatus = "idle" | "uploading" | "complete" | "error";

  interface Row {
    file: File;
    questionId: string;
    status: RowStatus;
    percent: number;
  }

  interface Props {
    form: OpenedPortal;
    locale: Locale;
    /** Shows one state with nothing to send; the parent makes it inert. */
    preview?: "form" | "sent";
    /** Fully usable, but sending stays in the browser: the editor's try-out. */
    rehearse?: boolean;
  }

  let { form, locale, preview, rehearse = false }: Props = $props();

  const t = $derived(formStrings[locale]);
  const d = $derived(depositStrings[locale]);

  const closingDay = $derived(
    form.closesAt
      ? new Intl.DateTimeFormat(HTML_LANG[locale], { dateStyle: "long" }).format(new Date(form.closesAt))
      : null,
  );
  const closedByDate = $derived(hasClosed(form.closesAt));

  let live = $state<Phase>("ready");
  const phase = $derived<Phase>(preview === "sent" ? "done" : preview === "form" ? "ready" : live);

  let draft = $state<AnswerDraft>({});
  let rows = $state<Row[]>([]);
  let showMissing = $state(false);
  let stalled = $state(false);
  let failure = $state<DepositError | "failed" | null>(null);
  let sent = $state<{ reference: string; at: Date; answers: FormAnswer[]; files: { name: string; size: string }[] } | null>(
    null,
  );
  let controller: AbortController | null = null;

  $effect(() => {
    if (live !== "sending") return;
    return holdWhileUploading();
  });

  /** What has been filled in, with each file question answered by the names of its files. */
  const answered = $derived.by<AnswerDraft>(() => {
    const out: AnswerDraft = { ...draft };
    for (const q of form.questions) {
      if (q.type === "file") out[q.id] = rows.filter((r) => r.questionId === q.id).map((r) => r.file.name);
    }
    return out;
  });
  const missing = $derived(missingAnswers(form.questions, answered));
  const missingIds = $derived(new Set(missing.map((q) => q.id)));

  const errorMessage = $derived.by(() => {
    if (!failure) return null;
    if (failure === "failed") return t.failed;
    const name = failure.fileName ?? "";
    switch (failure.code) {
      case "blocked_script":
        return d.errors.blockedScript(name);
      case "blocked_executable":
        return d.errors.blockedExecutable(name);
      case "not_accepting":
        return t.notAccepting;
      case "closed":
        return t.closed;
      case "portal_full":
        return d.errors.portalFull;
      case "file_too_large":
        return name ? d.errors.fileTooLarge(name) : d.errors.transferTooLarge;
      case "transfer_too_large":
        return d.errors.transferTooLarge;
      case "rate_limited":
        return d.errors.rateLimited;
      case "gone":
        return t.gone;
      default:
        return t.failed;
    }
  });

  // One hidden picker serves every file question; this remembers which.
  let fileInput = $state<HTMLInputElement | null>(null);
  let pickingFor: string | null = null;

  function pickFor(questionId: string) {
    pickingFor = questionId;
    fileInput?.click();
  }

  function addFiles(questionId: string, files: FileList | null | undefined) {
    if (!files || files.length === 0) return;
    failure = null;
    rows = [...rows, ...Array.from(files, (file) => ({ file, questionId, status: "idle" as RowStatus, percent: 0 }))];
  }

  function addPicked(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    if (pickingFor) addFiles(pickingFor, input.files);
    input.value = "";
    pickingFor = null;
  }

  let dragOver = $state<string | null>(null);

  function removeRow(index: number) {
    rows = rows.filter((_, i) => i !== index);
  }

  function toggleChoice(q: Question, option: string, on: boolean) {
    const current = Array.isArray(draft[q.id]) ? (draft[q.id] as string[]) : [];
    const next = on ? [...current, option] : current.filter((o) => o !== option);
    // Kept in the order the owner listed them.
    draft[q.id] = (q.options ?? []).filter((o) => next.includes(o));
  }

  async function send() {
    if (preview || live !== "ready") return;
    if (missing.length > 0) {
      showMissing = true;
      const block = document.getElementById(`qb-${missing[0].id}`);
      block?.scrollIntoView({ block: "center", behavior: "smooth" });
      block?.querySelector<HTMLElement>("input, textarea, button")?.focus({ preventScroll: true });
      return;
    }
    failure = null;
    if (rehearse) {
      const answers = collectAnswers(form.questions, answered);
      sent = {
        reference: "7F3A-91C2",
        at: new Date(),
        answers,
        files: rows.map((r) => ({ name: r.file.name, size: formatSize(r.file.size) })),
      };
      live = "done";
      return;
    }
    rows = rows.map((r) => ({ ...r, status: "idle", percent: 0 }));
    live = "sending";
    controller = new AbortController();
    stalled = false;
    const answers = collectAnswers(form.questions, answered);
    try {
      const result = await sendDeposit(
        form,
        rows.map((r) => ({ file: r.file, itemId: r.questionId })),
        "",
        {
          answers,
          signal: controller.signal,
          onProgress: (index, status, percent, isStalled) => {
            rows[index].status = status;
            rows[index].percent = percent;
            stalled = isStalled === true;
          },
        },
      );
      sent = {
        reference: await depositReference(result.transferId),
        at: result.sentAt,
        answers,
        files: rows.map((r) => ({ name: r.file.name, size: formatSize(r.file.size) })),
      };
      live = "done";
    } catch (err) {
      live = "ready";
      if ((err as DOMException)?.name === "AbortError") return;
      failure = err instanceof DepositError ? err : "failed";
    } finally {
      controller = null;
    }
  }

  function saveConfirmation() {
    if (!sent) return;
    saveTextFile(
      d.confirmationFilename(sent.reference),
      buildReceiptText({
        kind: "sent",
        locale,
        portalTitle: form.title,
        reference: sent.reference,
        at: sent.at,
        note: null,
        answers: sent.answers.map((a) => ({ label: a.label, value: answerText(a, { yes: t.yes, no: t.no }) })),
        files: sent.files,
      }),
    );
  }

  function again() {
    sent = null;
    draft = {};
    rows = [];
    showMissing = false;
    failure = null;
    live = "ready";
  }

  const shownReference = $derived(preview === "sent" ? "7F3A-91C2" : (sent?.reference ?? null));
  const disabled = $derived(phase === "sending");
  const mood = $derived(
    phase === "done" ? "sent" : phase === "sending" ? "sending" : failure ? "trouble" : dragOver ? "drag" : "idle",
  );
</script>

{#snippet problem(q: Question)}
  {#if showMissing && missingIds.has(q.id)}
    <p id="q-{q.id}-error" role="alert" class="bad">{t.missingOne}</p>
  {/if}
{/snippet}

{#snippet words(q: Question)}
  <span class="lab">{q.label}{#if q.required}<span class="star" aria-hidden="true">*</span><span class="sr-only">, {t.required}</span>{/if}</span>
  {#if q.hint}<span id="q-{q.id}-hint" class="hint">{q.hint}</span>{/if}
{/snippet}

<div class="fv">
  {#if form.logo}
    <img src={logoSrc(form.logo)} alt="" class="logo" />
  {/if}

  {#if phase === "done"}
    <Sheet roomy mood="sent" title={t.sentTitle} sub={t.sentBody(form.title)}>
      <div role="status" class="stack">
        {#if form.thanks}
          <p class="note">{form.thanks}</p>
        {/if}
        {#if shownReference}
          <div class="receipt">
            <span><small>{d.reference}</small><b>{shownReference}</b></span>
            <Button kind="secondary" onclick={saveConfirmation}>{d.saveConfirmation}</Button>
          </div>
        {/if}
      </div>
      <div class="foot">
        <Button kind="soft" size="lg" wide onclick={again}>{t.again}</Button>
      </div>
    </Sheet>
  {:else if closedByDate && closingDay}
    <Sheet roomy mood="gone" title={t.closedOnTitle}>
      <p class="message">{t.closedOnBody(form.title, closingDay)}</p>
    </Sheet>
  {:else if !form.accepting}
    <Sheet roomy mood="gone" title={t.closedTitle}>
      <p class="message">{t.closedBody(form.title)}</p>
    </Sheet>
  {:else}
    <input bind:this={fileInput} type="file" multiple hidden onchange={addPicked} {disabled} />
    <Sheet roomy {mood} title={form.title} sub={closingDay ? t.openUntil(closingDay) : undefined}>
      {#if form.message}
        <p class="message">{form.message}</p>
      {/if}
      <form
        novalidate
        onsubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        {#each form.questions as q (q.id)}
          {@const invalid = showMissing && missingIds.has(q.id)}
          {#if q.type === "date"}
            <div class="q" id="qb-{q.id}">
              <label for="q-{q.id}">{@render words(q)}</label>
              <div class="narrow">
                <DateField
                  roomy
                  hideLabel
                  id="q-{q.id}"
                  label={q.label}
                  lang={HTML_LANG[locale]}
                  words={t.dateWords}
                  bind:value={() => (draft[q.id] as string | undefined) ?? "", (v) => (draft[q.id] = v)}
                  error={invalid ? t.missingOne : undefined}
                  {disabled}
                />
              </div>
            </div>
          {:else if q.type === "short" || q.type === "long"}
            <div class="q" id="qb-{q.id}">
              <label for="q-{q.id}">{@render words(q)}</label>
              <div>
                <Field
                  roomy
                  hideLabel
                  id="q-{q.id}"
                  label={q.label}
                  area={q.type === "long"}
                  rows={4}
                  type="text"
                  maxlength={q.type === "short" ? ANSWER_SHORT_MAX : q.type === "long" ? ANSWER_LONG_MAX : undefined}
                  bind:value={() => (draft[q.id] as string | undefined) ?? "", (v) => (draft[q.id] = v)}
                  error={invalid ? t.missingOne : undefined}
                  {disabled}
                />
              </div>
            </div>
          {:else if q.type === "yesno"}
            <fieldset class="q" id="qb-{q.id}" {disabled}>
              <legend>{@render words(q)}</legend>
              <div class="ticks">
                <Tick round name="q-{q.id}" value="yes" checked={draft[q.id] === true} onChange={(on) => on && (draft[q.id] = true)} {disabled}>{t.yes}</Tick>
                <Tick round name="q-{q.id}" value="no" checked={draft[q.id] === false} onChange={(on) => on && (draft[q.id] = false)} {disabled}>{t.no}</Tick>
              </div>
              {@render problem(q)}
            </fieldset>
          {:else if q.type === "choice" || q.type === "choices"}
            <fieldset class="q" id="qb-{q.id}" {disabled}>
              <legend>{@render words(q)}</legend>
              <div class="ticks">
                {#each q.options ?? [] as option (option)}
                  {#if q.type === "choice"}
                    <Tick
                      round
                      name="q-{q.id}"
                      value={option}
                      checked={draft[q.id] === option}
                      onChange={(on) => on && (draft[q.id] = option)}
                      {disabled}>{option}</Tick
                    >
                  {:else}
                    <Tick
                      checked={Array.isArray(draft[q.id]) && (draft[q.id] as string[]).includes(option)}
                      onChange={(on) => toggleChoice(q, option, on)}
                      {disabled}>{option}</Tick
                    >
                  {/if}
                {/each}
              </div>
              {@render problem(q)}
            </fieldset>
          {:else if q.type === "file"}
            {@const own = rows.map((row, index) => ({ row, index })).filter(({ row }) => row.questionId === q.id)}
            <fieldset class="q" id="qb-{q.id}">
              <legend>{@render words(q)}</legend>
              {#if own.length > 0}
                <FileGroup>
                  {#each own as { row, index } (row.file)}
                    <FileRow
                      name={row.file.name}
                      meta={formatSize(row.file.size)}
                      state={row.status === "complete"
                        ? "sent"
                        : row.status === "error"
                          ? "stopped"
                          : row.status === "uploading"
                            ? "sending"
                            : phase === "sending"
                              ? "waiting"
                              : "ready"}
                      progress={row.percent / 100}
                      mark={row.status === "uploading" ? `${Math.floor(row.percent)}%` : undefined}
                    >
                      {#snippet action()}
                        {#if phase !== "sending"}
                          <Button kind="plain" size="sm" icon aria-label={d.remove(row.file.name)} onclick={() => removeRow(index)}>
                            <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7" /></svg>
                          </Button>
                        {/if}
                      {/snippet}
                    </FileRow>
                  {/each}
                </FileGroup>
              {/if}
              <button
                type="button"
                class="drop"
                class:over={dragOver === q.id}
                onclick={() => pickFor(q.id)}
                ondragover={(e) => {
                  e.preventDefault();
                  dragOver = q.id;
                }}
                ondragleave={() => (dragOver = null)}
                ondrop={(e) => {
                  e.preventDefault();
                  dragOver = null;
                  if (!disabled) addFiles(q.id, e.dataTransfer?.files);
                }}
                {disabled}
              >
                {own.length > 0 ? t.addFiles : t.dropFiles}
              </button>
              {@render problem(q)}
            </fieldset>
          {/if}
        {/each}

        {#if showMissing && missing.length > 0}
          <Notice kind="warn" title={t.missing(missing.length)} />
        {/if}
        {#if errorMessage}
          <Notice kind="bad" title={errorMessage} />
        {/if}
        {#if phase === "sending" && stalled}
          <Notice kind="warn" title={d.reconnecting} />
        {/if}

        <div class="foot">
          <Button kind="primary" size="lg" wide type="submit" working={phase === "sending"}>
            {phase === "sending" ? t.sending : t.send}
          </Button>
          {#if phase === "sending" && rows.length > 0}
            <Button kind="plain" wide onclick={() => controller?.abort()}>{d.cancel}</Button>
          {/if}
          <p class="cap">{t.footnote(form.title)} <a href="/security" target="_blank" rel="noopener">{d.howItWorks}</a></p>
        </div>
      </form>
    </Sheet>
  {/if}
</div>

<style>
  .fv {
    display: grid;
    gap: 18px;
    width: 100%;
    max-width: 44rem;
    margin-inline: auto;
    color: var(--t-ink);
  }
  .logo {
    max-height: 56px;
    max-width: 220px;
    object-fit: contain;
    object-position: left;
  }
  .message {
    font-size: 16px;
    line-height: 1.5;
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
  form {
    display: grid;
    gap: 24px;
  }
  .q {
    display: grid;
    gap: 10px;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }
  .q legend {
    padding: 0;
    margin-bottom: 10px;
  }
  .lab {
    display: block;
    font-size: 16px;
    font-weight: 520;
    overflow-wrap: anywhere;
  }
  .star {
    margin-left: 3px;
    color: var(--t-red);
  }
  .hint {
    display: block;
    margin-top: 2px;
    font-size: 14px;
    color: var(--t-ink-2);
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
  .narrow {
    max-width: 14rem;
  }
  .bad {
    font-size: 13.5px;
    color: var(--t-red);
  }
  .ticks {
    display: grid;
    gap: 11px;
  }
  .ticks :global(.tick) {
    font-size: 16px;
    gap: 11px;
  }
  .ticks :global(.tick input) {
    width: 19px;
    height: 19px;
    margin-top: 2px;
  }
  .q :global(.seg) {
    border-radius: 11px;
  }
  .q :global(.seg button) {
    height: 34px;
    padding: 0 18px;
    font-size: 14.5px;
    border-radius: 9px;
  }
  .q :global(.seg .thumb) {
    border-radius: 9px;
  }
  .drop {
    width: 100%;
    min-height: 6.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 16px;
    border: 1px dashed var(--t-hair-2);
    border-radius: 12px;
    background: none;
    font: inherit;
    font-size: 15px;
    color: var(--t-ink-2);
    cursor: pointer;
    transition:
      border-color 0.15s,
      background-color 0.15s;
  }
  .drop.over {
    border-color: var(--t-blue);
    background: color-mix(in srgb, var(--t-blue) 6%, transparent);
  }
  .drop:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .drop:disabled {
    cursor: not-allowed;
    color: var(--t-ink-3);
  }
  .foot {
    display: grid;
    gap: 10px;
  }
  .foot :global(.btn.lg) {
    height: 48px;
    font-size: 16px;
    border-radius: 12px;
  }
  .cap {
    font-size: 13px;
    color: var(--t-ink-2);
    text-align: center;
  }
  .cap a {
    color: var(--t-ink);
  }
  .stack {
    display: grid;
    gap: 12px;
  }
  .note {
    padding: 12px 14px;
    border-radius: 11px;
    background: var(--t-sink);
    font-size: 15.5px;
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
  .receipt {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 14px;
    border: 1px solid var(--t-hair);
    border-radius: 11px;
  }
  .receipt small {
    display: block;
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .receipt b {
    font-size: 14.5px;
    font-weight: 560;
    letter-spacing: 0.04em;
    font-variant-numeric: tabular-nums;
  }
</style>
