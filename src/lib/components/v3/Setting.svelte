<script lang="ts">
  // One setting: what it is on the left, the control or its value on the
  // right. What it opens or answers comes below, inside the same row.
  import { getContext, type Snippet } from "svelte";

  interface Props {
    title?: string;
    body?: string;
    /** The id the control can name as its label. */
    id?: string;
    /** The control is small and stays beside the name on a phone too. */
    beside?: boolean;
    control?: Snippet;
    children?: Snippet;
  }
  let { title, body, id, beside = false, control, children }: Props = $props();
  const level = getContext<(() => string) | undefined>("setting-level");
</script>

<div class="setting">
  {#if title || control}
    <div class="line" class:beside={beside || !body}>
      {#if title || body}
        <div class="what">
          {#if title}<svelte:element this={level?.() ?? "h3"} class="name" {id}>{title}</svelte:element>{/if}
          {#if body}<p>{body}</p>{/if}
        </div>
      {/if}
      {#if control}<div class="control">{@render control()}</div>{/if}
    </div>
  {/if}
  {#if children}<div class="more">{@render children()}</div>{/if}
</div>

<style>
  .setting {
    padding: 13px 16px;
    color: var(--t-ink);
  }
  :global(.setting + .setting) {
    border-top: 1px solid var(--t-hair);
  }
  .line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 20px;
  }
  .what {
    flex: 1 1 15rem;
    min-width: 0;
  }
  .beside {
    flex-wrap: nowrap;
  }
  .beside .what {
    flex-basis: 0;
  }
  .beside .control {
    flex: none;
  }
  .name {
    margin: 0;
    font-size: 13.5px;
    font-weight: 520;
    overflow-wrap: anywhere;
  }
  p {
    margin: 1px 0 0;
    max-width: 30rem;
    font-size: 12.5px;
    line-height: 1.45;
    color: var(--t-ink-2);
    text-wrap: pretty;
  }
  .control {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    font-size: 13px;
    color: var(--t-ink-2);
    overflow-wrap: anywhere;
  }
  .more {
    display: grid;
    gap: 12px;
  }
  .line + .more:has(> :global(*)) {
    margin-top: 12px;
  }
</style>
