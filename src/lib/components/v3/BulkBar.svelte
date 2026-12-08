<script lang="ts">
  // What can be done to every ticked row. One bar, at the bottom.
  import type { Snippet } from "svelte";

  interface Props {
    open: boolean;
    /** "2 selected". */
    text: string;
    children: Snippet;
  }
  let { open, text, children }: Props = $props();
</script>

{#if open}
  <div class="slot">
    <div class="bar" role="status">
      <span>{text}</span>
      {@render children()}
    </div>
  </div>
{/if}

<style>
  .slot {
    position: fixed;
    left: 0;
    right: 0;
    bottom: calc(16px + env(safe-area-inset-bottom, 0px));
    z-index: 55;
    display: grid;
    justify-items: center;
    pointer-events: none;
  }
  .bar {
    pointer-events: auto;
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    max-width: calc(100% - 32px);
    padding: 0 5px 0 12px;
    border-radius: 10px;
    background: var(--t-strong);
    color: var(--t-on-strong);
    font-size: 13px;
    white-space: nowrap;
    box-shadow: var(--t-shadow);
    animation: up 0.18s var(--t-appear);
  }
  .bar span {
    margin-right: 6px;
    font-variant-numeric: tabular-nums;
  }
  @keyframes up {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
  }
  .bar :global(button) {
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
  .bar :global(button.careful) {
    background: var(--t-red-fill);
    color: #fff;
  }
  .bar :global(button:focus-visible) {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
</style>
