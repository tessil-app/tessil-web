<script lang="ts">
  // A square and a word. The word carries the meaning, the square the colour.
  import type { Snippet } from "svelte";

  interface Props {
    /** ok works, warn soon, bad wrong, new arrived, off over, plain a fact. */
    kind?: "plain" | "ok" | "warn" | "bad" | "new" | "off";
    /** In a tinted box, for when it stands alone. */
    boxed?: boolean;
    children: Snippet;
  }
  let { kind = "plain", boxed = false, children }: Props = $props();
</script>

<span class="status {kind}" class:boxed>{@render children()}</span>

<style>
  .status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 12.5px;
    color: var(--t-ink-2);
    white-space: nowrap;
  }
  .status::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 1.5px;
    background: var(--c, var(--t-ink-3));
    flex: none;
  }
  .boxed {
    height: 20px;
    padding: 0 7px;
    border-radius: 6px;
    background: color-mix(in srgb, var(--c, var(--t-ink)) 9%, transparent);
    color: var(--t-ink);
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
  .new {
    --c: var(--t-blue);
  }
  .off {
    color: var(--t-ink-3);
  }
</style>
