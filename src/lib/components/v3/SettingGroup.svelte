<script lang="ts">
  // One softly bordered group of Setting rows, with a title when a page has
  // more than one.
  import { setContext, type Snippet } from "svelte";

  interface Props {
    title?: string;
    body?: string;
    /** Beside the title, a count or a status. */
    aside?: Snippet;
    children: Snippet;
  }
  let { title, body, aside, children }: Props = $props();
  const uid = $props.id();
  // A row's name is one level below the group's title, when there is one.
  setContext("setting-level", () => (title ? "h3" : "h2"));
</script>

<section aria-labelledby={title ? `${uid}-t` : undefined}>
  {#if title}
    <header>
      <div>
        <h2 id="{uid}-t">{title}</h2>
        {#if aside}{@render aside()}{/if}
      </div>
      {#if body}<p>{body}</p>{/if}
    </header>
  {/if}
  <div class="group">{@render children()}</div>
</section>

<style>
  section {
    display: grid;
    gap: 10px;
    min-width: 0;
    color: var(--t-ink);
  }
  header {
    display: grid;
    gap: 3px;
  }
  header div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
  h2 {
    margin: 0;
    font-size: 15px;
    font-weight: 560;
    letter-spacing: -0.01em;
  }
  p {
    margin: 0;
    font-size: 13px;
    line-height: 1.45;
    color: var(--t-ink-2);
    text-wrap: pretty;
  }
  .group {
    min-width: 0;
    border: 1px solid var(--t-hair);
    border-radius: 11px;
    background: var(--t-panel);
  }
</style>
