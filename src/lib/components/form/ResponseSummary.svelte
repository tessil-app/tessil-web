<script lang="ts">
  // Every response to a form, counted per question. Picking an option
  // shows the responses that chose it.

  import Status from "$lib/components/v3/Status.svelte";
  import { share, type QuestionSummary } from "$lib/form/summary";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { formsAppMessages } from "$lib/i18n/messages/formsApp";

  const f = $derived(formsAppMessages[appLocale()]);
  const t = $derived(f.summary);

  interface Props {
    summaries: QuestionSummary[];
    /** Responses counted. */
    total: number;
    onPick: (question: QuestionSummary, value: string | boolean) => void;
    onOpen: (responseId: string) => void;
  }

  let { summaries, total, onPick, onOpen }: Props = $props();

  function optionLabel(value: string | boolean): string {
    return typeof value === "boolean" ? (value ? f.responses.yes : f.responses.no) : value;
  }
</script>

<ol>
  {#each summaries as s, i (s.id)}
    <li>
      <div class="q">
        <h3>
          <span class="n">{i + 1}.</span>
          {s.label}
          {#if !s.current}<Status kind="off">{t.noLonger}</Status>{/if}
        </h3>
        <p class="quiet">{t.answered(s.answered, total, s.type === "file" ? s.files : 0)}</p>
      </div>

      {#if s.options.length > 0}
        <ul>
          {#each s.options as option (`${typeof option.value}:${option.value}`)}
            {@const percent = share(option.count, total)}
            <li>
              <button
                type="button"
                class="opt"
                onclick={() => onPick(s, option.value)}
                disabled={option.count === 0}
                aria-label={t.optionAria(optionLabel(option.value), option.count, total)}
              >
                <span class="row">
                  <span class="name">
                    {optionLabel(option.value)}
                    {#if s.current && !option.current}<small>{t.removed}</small>{/if}
                  </span>
                  <span class="count"><b>{option.count}</b> {percent}%</span>
                </span>
                <span class="track" aria-hidden="true"><span style:width="{percent}%"></span></span>
              </button>
            </li>
          {/each}
        </ul>
        {#if s.type === "choices"}
          <p class="quiet">{t.several}</p>
        {/if}
      {:else if s.latest.length > 0}
        <ul class="texts">
          {#each s.latest as entry (entry.responseId)}
            <li>
              <button type="button" class="said" onclick={() => onOpen(entry.responseId)}>{entry.text}</button>
            </li>
          {/each}
        </ul>
        {#if s.answered > s.latest.length}
          <p class="quiet">{t.newest(s.latest.length)}</p>
        {/if}
      {/if}
    </li>
  {/each}
</ol>

<style>
  ol,
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  ol {
    border: 1px solid var(--t-hair);
    border-radius: 11px;
    background: var(--t-panel);
    color: var(--t-ink);
  }
  ol > li {
    display: grid;
    gap: 10px;
    padding: 16px;
  }
  ol > li + li {
    border-top: 1px solid var(--t-hair);
  }
  .q {
    display: grid;
    gap: 2px;
  }
  h3 {
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 4px 8px;
    font-size: 14px;
    font-weight: 520;
    overflow-wrap: anywhere;
  }
  .n {
    color: var(--t-ink-3);
    font-variant-numeric: tabular-nums;
  }
  .quiet {
    margin: 0;
    font-size: 12.5px;
    color: var(--t-ink-2);
  }
  ul {
    display: grid;
    gap: 2px;
    max-width: 34rem;
  }
  .opt,
  .said {
    display: block;
    width: 100%;
    border: 0;
    border-radius: 7px;
    background: none;
    font: inherit;
    font-size: 13.5px;
    color: var(--t-ink);
    text-align: left;
    cursor: pointer;
    transition: background-color 0.15s;
  }
  .opt {
    display: grid;
    gap: 5px;
    padding: 6px 8px;
    margin: 0 -8px;
    width: calc(100% + 16px);
  }
  .opt:disabled {
    cursor: default;
    color: var(--t-ink-2);
  }
  .row {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .name small {
    margin-left: 6px;
    font-size: 12px;
    color: var(--t-ink-3);
  }
  .count {
    flex: none;
    font-size: 12.5px;
    color: var(--t-ink-2);
    font-variant-numeric: tabular-nums;
  }
  .count b {
    font-weight: 520;
    color: var(--t-ink);
    margin-right: 4px;
  }
  .track {
    display: block;
    height: 4px;
    background: var(--t-sink);
  }
  .track span {
    display: block;
    height: 100%;
    background: var(--t-ink);
  }
  .texts {
    gap: 4px;
  }
  .said {
    padding: 7px 10px;
    background: var(--t-sink);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    overflow-wrap: anywhere;
  }
  @media (hover: hover) {
    .opt:not(:disabled):hover {
      background: var(--t-sink);
    }
    .said:hover {
      background: color-mix(in srgb, var(--t-ink) 9%, transparent);
    }
  }
  .opt:focus-visible,
  .said:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 1px;
  }
</style>
