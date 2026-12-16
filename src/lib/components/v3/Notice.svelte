<script lang="ts">
  // Stays next to what it is about until it stops being true.
  import type { Snippet } from "svelte";

  interface Props {
    kind?: "plain" | "ok" | "warn" | "bad";
    title: string;
    children?: Snippet;
    /** At most one plain button. */
    action?: Snippet;
  }
  let { kind = "plain", title, children, action }: Props = $props();
</script>

<div class="notice {kind}" role={kind === "bad" ? "alert" : "status"}>
  <div><b>{title}</b> {#if children}<span>{@render children()}</span>{/if}</div>
  {#if action}{@render action()}{/if}
</div>

<style>
  .notice {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 2px 10px;
    align-items: start;
    padding: 8px 8px 8px 12px;
    border-radius: 9px;
    background: color-mix(in srgb, var(--c, var(--t-ink)) 7%, transparent);
    font-size: 13px;
    color: var(--t-ink);
  }
  .notice::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 1.5px;
    background: var(--c, var(--t-ink-3));
    margin-top: 6.5px;
  }
  b {
    font-weight: 560;
  }
  span {
    color: var(--t-ink-2);
  }
  .ok {
    --c: var(--t-green-mark);
  }
  .warn {
    --c: var(--t-amber-mark);
  }
  .bad {
    --c: var(--t-red-mark);
  }
</style>
