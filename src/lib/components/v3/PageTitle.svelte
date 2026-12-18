<script lang="ts">
  // The opening of a public page: one large title with one sentence under it.
  import "./tokens.css";

  interface Props {
    title: string;
    tagline?: string;
    /** A small line under the tagline, such as a date. */
    note?: string;
  }

  let { title, tagline, note }: Props = $props();
</script>

<header class="t3 head">
  <h1>{title}</h1>
  {#if tagline || note}
    <div>
      {#if tagline}<p class="tag">{tagline}</p>{/if}
      {#if note}<p class="note">{note}</p>{/if}
    </div>
  {/if}
</header>

<style>
  .head {
    display: grid;
    gap: 1.25rem;
    color: var(--t-ink);
  }
  h1 {
    font-size: clamp(2.4rem, 5.6vw, 4.25rem);
    font-weight: 600;
    letter-spacing: -0.04em;
    line-height: 1;
    text-wrap: balance;
  }
  .tag {
    max-width: 38rem;
    font-size: 19px;
    line-height: 1.45;
    color: var(--t-ink-2);
  }
  .note {
    margin-top: 0.6rem;
    font-size: 14px;
    color: var(--t-ink-3);
  }
</style>
