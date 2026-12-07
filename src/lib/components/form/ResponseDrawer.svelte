<script lang="ts">
  // One response to a form: the answers, the files that came with them,
  // and what can be done with it. Download state lives in the page so it
  // survives closing the drawer.

  import type { DepositFileState } from "$lib/components/DepositDrawer.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import Drawer from "$lib/components/v3/Drawer.svelte";
  import FileGroup from "$lib/components/v3/FileGroup.svelte";
  import FileRow from "$lib/components/v3/FileRow.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import Status from "$lib/components/v3/Status.svelte";
  import { answerText } from "$lib/form/answers";
  import type { Question } from "$lib/form/questions";
  import type { OpenedDeposit } from "$lib/portal/deposits";
  import { formatSize } from "$lib/utils";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { formsAppMessages } from "$lib/i18n/messages/formsApp";
  import { portalsAppMessages } from "$lib/i18n/messages/portalsApp";

  interface Props {
    open: boolean;
    response: OpenedDeposit | null;
    /** The form's questions now, to tell when a response words one differently. */
    questions: Question[];
    fileStates: Record<string, DepositFileState>;
    /** A "download all" is running somewhere on the page. */
    busy: boolean;
    onClose: () => void;
    onDownload: (fileId: string) => void;
    onDownloadAll: () => void;
    onSaveRecord: () => void;
    onDelete: () => void;
  }

  let { open, response, questions, fileStates, busy, onClose, onDownload, onDownloadAll, onSaveRecord, onDelete }: Props =
    $props();

  // Files whose question is gone from the answers, so they show somewhere.
  const loose = $derived(
    response
      ? response.files.filter((f) => !(response.answers ?? []).some((a) => a.type === "file" && a.id === f.itemId))
      : [],
  );

  const locale = $derived(appLocale());
  const f = $derived(formsAppMessages[locale]);
  const t = $derived(f.drawer);
  const r = $derived(f.responses);
  const p = $derived(portalsAppMessages[locale].deposit);
  const tag = $derived(locale === "nl" ? "nl-NL" : undefined);
  const dateFmt = $derived(
    new Intl.DateTimeFormat(tag, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }),
  );
  const dayFmt = $derived(new Intl.DateTimeFormat(tag, { year: "numeric", month: "short", day: "numeric" }));

  function showDate(value: string): string {
    const [y, m, d] = value.split("-").map(Number);
    return y && m && d ? dayFmt.format(new Date(y, m - 1, d)) : value;
  }
</script>

{#snippet fileRows(files: OpenedDeposit["files"])}
  <FileGroup>
    {#each files as file (file.id)}
      {@const fs = fileStates[file.id]}
      <FileRow
        name={file.name}
        meta={fs?.status === "error" ? (fs.error ?? "") : formatSize(file.plainSize)}
        state={fs?.status === "downloading" ? "sending" : fs?.status === "error" ? "stopped" : "ready"}
        progress={(fs?.percent ?? 0) / 100}
        mark={fs?.status === "downloading" ? `${Math.floor(fs.percent)}%` : fs?.status === "complete" ? t.saved : undefined}
      >
        {#snippet action()}
          {#if fs?.status !== "downloading"}
            <button type="button" class="get" aria-label={t.downloadNamed(file.name)} onclick={() => onDownload(file.id)}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5v8m0 0 3-3m-3 3-3-3M3 13.5h10" /></svg>
            </button>
          {/if}
        {/snippet}
      </FileRow>
    {/each}
  </FileGroup>
{/snippet}

<Drawer {open} title={response?.reference ?? ""} {onClose}>
  {#snippet meta()}
    {#if response}
      <Status>{t.response}, {dateFmt.format(new Date(response.createdAt))}</Status>
    {/if}
  {/snippet}

  {#if response}
    <section>
      <h3>{t.answers}</h3>
      {#if response.answers}
        <dl class="answers">
          {#each response.answers as answer (answer.id)}
            {@const asked = questions.find((q) => q.id === answer.id)?.label}
            <div>
              <dt>
                {answer.label}
                {#if asked !== undefined && asked !== answer.label}
                  <span class="differs"><Status kind="warn">{t.wordingDiffers}</Status> {t.nowAsks(asked)}</span>
                {/if}
              </dt>
              <dd>
                {#if answer.type === "file"}
                  {@const files = response.files.filter((f) => f.itemId === answer.id)}
                  {#if files.length === 0}
                    <span class="quiet">{t.noFile}</span>
                  {:else}
                    {@render fileRows(files)}
                  {/if}
                {:else if answer.value === null}
                  <span class="quiet">{t.notAnswered}</span>
                {:else if answer.type === "date" && typeof answer.value === "string"}
                  {showDate(answer.value)}
                {:else}
                  <span class="text">{answerText(answer, r)}</span>
                {/if}
              </dd>
            </div>
          {/each}
        </dl>
      {:else if response.answersUnreadable}
        <Notice kind="warn" title={t.unreadable} />
      {:else}
        <p class="quiet">{t.noAnswers}</p>
      {/if}
    </section>

    {#if loose.length > 0}
      <section>
        <h3>{t.otherFiles}</h3>
        {@render fileRows(loose)}
      </section>
    {/if}

    <section>
      <h3>{t.details}</h3>
      <dl class="facts">
        <div><dt>{p.received}</dt><dd>{dateFmt.format(new Date(response.createdAt))}</dd></div>
        <div><dt>{p.deletedOn}</dt><dd>{dayFmt.format(new Date(response.expiresAt))}</dd></div>
        {#if response.files.length > 0}
          <div><dt>{t.files}</dt><dd>{p.files(response.files.length, formatSize(response.totalBytes))}</dd></div>
        {/if}
      </dl>
    </section>

    <section>
      <h3>{p.recordTitle}</h3>
      <p class="quiet">{t.recordBody}</p>
      <div><Button size="sm" onclick={onSaveRecord}>{p.saveRecord}</Button></div>
    </section>
  {/if}

  {#snippet actions()}
    {#if response}
      {#if response.files.length > 0}
        <Button kind="strong" onclick={onDownloadAll} working={busy}>
          {response.files.length > 1 ? t.downloadAll(response.files.length) : t.downloadFile}
        </Button>
      {/if}
      <Button kind="careful" onclick={onDelete}>{p.delete}</Button>
    {/if}
  {/snippet}
</Drawer>

<style>
  section {
    display: grid;
    gap: 8px;
    min-width: 0;
  }
  h3 {
    margin: 0;
    font-size: 12.5px;
    font-weight: 520;
    color: var(--t-ink-2);
  }
  dl {
    margin: 0;
    display: grid;
  }
  dd {
    margin: 0;
  }
  .answers {
    gap: 14px;
  }
  .answers div {
    display: grid;
    gap: 3px;
    min-width: 0;
  }
  .answers dt {
    font-size: 12.5px;
    color: var(--t-ink-2);
    overflow-wrap: anywhere;
  }
  .answers dd {
    font-size: 14px;
    color: var(--t-ink);
    min-width: 0;
  }
  .text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .differs {
    display: block;
    margin-top: 3px;
    font-size: 12px;
  }
  .quiet {
    margin: 0;
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .facts {
    font-size: 13px;
  }
  .facts div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 6px 0;
    border-top: 1px solid var(--t-hair);
  }
  .facts div:first-child {
    border-top: 0;
    padding-top: 0;
  }
  .facts dt {
    color: var(--t-ink-2);
  }
  .facts dd {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .get {
    width: 26px;
    height: 26px;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 7px;
    background: none;
    color: var(--t-ink-2);
    cursor: pointer;
  }
  .get svg {
    width: 15px;
    height: 15px;
  }
  @media (hover: hover) {
    .get:hover {
      background: var(--t-sink);
      color: var(--t-ink);
    }
  }
  .get:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 1px;
  }
</style>
