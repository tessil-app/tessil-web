<script lang="ts">
  // Shows the current toast. Place it once, near the root of the page.
  import { toast } from "./toast.svelte";

  let { undoLabel = "Undo" }: { undoLabel?: string } = $props();
</script>

<div class="slot" role="status" aria-live="polite">
  {#if toast.current}
    {#key toast.current.id}
      <div class="toast">
        <span>{toast.current.text}</span>
        {#if toast.current.undo}<button type="button" onclick={() => toast.undo()}>{undoLabel}</button>{/if}
      </div>
    {/key}
  {/if}
</div>

<style>
  .slot {
    position: fixed;
    left: 0;
    right: 0;
    bottom: calc(16px + env(safe-area-inset-bottom, 0px));
    z-index: 60;
    display: grid;
    justify-items: center;
    pointer-events: none;
  }
  .toast {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 36px;
    max-width: calc(100% - 32px);
    padding: 0 12px;
    border-radius: 10px;
    background: var(--t-strong);
    color: var(--t-on-strong);
    font-size: 13px;
    box-shadow: var(--t-shadow);
    animation: up 0.18s var(--t-appear);
  }
  .toast:has(button) {
    padding-right: 5px;
  }
  @keyframes up {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }
  button {
    height: 26px;
    padding: 0 9px;
    border: 0;
    border-radius: 7px;
    background: color-mix(in srgb, currentColor 14%, transparent);
    color: inherit;
    font: inherit;
    font-size: 12.5px;
    font-weight: 520;
    cursor: pointer;
  }
  button:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
</style>
