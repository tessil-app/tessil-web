<script lang="ts">
  // Files as one softly bordered group: shared edges, rounded only at the ends.
  import type { Snippet } from "svelte";
  let { children }: { children: Snippet } = $props();
</script>

<div class="group">{@render children()}</div>

<style>
  .group {
    display: grid;
  }
  .group :global(.frow) {
    border: 1px solid var(--t-hair);
    margin-top: -1px;
    padding: 7px 6px 8px 10px;
    overflow: hidden;
  }
  .group :global(.frow:first-child) {
    margin-top: 0;
    border-radius: 9px 9px 0 0;
  }
  .group :global(.frow:last-child) {
    border-radius: 0 0 9px 9px;
  }
  .group :global(.frow:only-child) {
    border-radius: 9px;
  }
</style>
