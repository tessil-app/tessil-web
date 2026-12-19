<script lang="ts">
  // A text file as text, or a spreadsheet export as a table. Nothing in
  // the file is ever read as markup.
  import { onMount } from "svelte";
  import { decodeText, parseTable, type Table } from "$lib/download/text";

  interface Props {
    data: Blob;
    label: string;
    /** Rows of cells, as in a .csv. */
    table?: boolean;
    labels: { failed: string; rows: (n: number) => string };
  }
  let { data, label, table = false, labels }: Props = $props();

  const ROWS = 1000;
  const COLUMNS = 60;
  let text = $state<string | null>(null);
  let grid = $state<Table | null>(null);
  let failed = $state(false);

  onMount(async () => {
    try {
      const read = decodeText(new Uint8Array(await data.arrayBuffer()));
      if (read === null) return void (failed = true);
      const parsed = table ? parseTable(read, ROWS + 1) : null;
      if (parsed && parsed.rows.some((r) => r.length > 1)) grid = parsed;
      else text = read;
    } catch {
      failed = true;
    }
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="text" class:failed class:grid={!!grid} tabindex="0" role="document" aria-label={label}>
  {#if failed}
    <p>{labels.failed}</p>
  {:else if grid}
    <table>
      <thead>
        <tr>{#each grid.rows[0].slice(0, COLUMNS) as cell, i (i)}<th scope="col">{cell}</th>{/each}</tr>
      </thead>
      <tbody>
        {#each grid.rows.slice(1) as row, r (r)}
          <tr>{#each row.slice(0, COLUMNS) as cell, i (i)}<td>{cell}</td>{/each}</tr>
        {/each}
      </tbody>
    </table>
    {#if grid.more}<p class="more">{labels.rows(ROWS)}</p>{/if}
  {:else if text !== null}
    <pre>{text}</pre>
  {/if}
</div>

<style>
  .text {
    width: min(100%, 58rem);
    max-height: calc(100svh - 10rem);
    min-height: 6rem;
    overflow: auto;
    overscroll-behavior: contain;
    border-radius: 12px;
    background: #fff;
    color: #131416;
    text-align: left;
  }
  /* A table is as wide as its columns. */
  .text.grid {
    width: auto;
    max-width: min(100%, 58rem);
  }
  .text:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 2px;
  }
  pre {
    margin: 0;
    padding: 1.25rem 1.4rem;
    font:
      13px/1.6 ui-monospace,
      "SF Mono",
      Menlo,
      Consolas,
      monospace;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    tab-size: 4;
  }
  table {
    border-collapse: separate;
    border-spacing: 0;
    font-size: 13px;
    line-height: 1.4;
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    max-width: 26rem;
    padding: 0.45rem 0.8rem;
    border-bottom: 1px solid #ececec;
    border-right: 1px solid #f3f3f3;
    vertical-align: top;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    text-align: left;
    font-weight: 400;
  }
  th {
    position: sticky;
    top: 0;
    background: #f6f6f4;
    font-weight: 600;
    border-bottom-color: #dcdcdc;
  }
  p {
    margin: 0;
    padding: 2rem 1.5rem;
    text-align: center;
    font-size: 14px;
    color: #5b5d63;
  }
  .more {
    position: sticky;
    left: 0;
    padding: 0.8rem;
    font-size: 13px;
  }
  .failed {
    background: rgba(255, 255, 255, 0.07);
  }
  .failed p {
    color: rgba(255, 255, 255, 0.7);
  }
</style>
