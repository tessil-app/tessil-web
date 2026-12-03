<script lang="ts">
  // One softly bordered group of rows. Details open in a Drawer, never in place.
  import type { Snippet } from "svelte";

  interface Props {
    /** grid-template-columns for everything between the tick box and the buttons. */
    cols: string;
    /** Width kept for a row's buttons. */
    actions?: string;
    /** Some row is ticked: keep every tick box in view. */
    picking?: boolean;
    head?: Snippet;
    children: Snippet;
  }
  let { cols, actions = "7rem", picking = false, head, children }: Props = $props();
</script>

<div class="wrap">
  <div class="list" class:picking style:--cols="18px {cols} {actions}">
    {#if head}<div class="head lrow"><span></span>{@render head()}<span></span></div>{/if}
    {@render children()}
  </div>
</div>

<style>
  .wrap {
    container-type: inline-size;
    min-width: 0;
  }
  .list {
    border: 1px solid var(--t-hair);
    border-radius: 11px;
    background: var(--t-panel);
    overflow: hidden;
    color: var(--t-ink);
  }
  .list :global(.lrow) {
    display: grid;
    grid-template-columns: var(--cols);
    gap: 12px;
    align-items: center;
    padding: 0 8px 0 12px;
  }
  .head {
    min-height: 30px;
    border-bottom: 1px solid var(--t-hair);
    font-size: 12px;
    color: var(--t-ink-2);
  }
  .list :global(.r) {
    justify-self: end;
    text-align: right;
  }
  .list :global(.num) {
    font-size: 13px;
    color: var(--t-ink-2);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .picking :global(.sel) {
    opacity: 1;
  }
  @container (max-width: 600px) {
    .list .head {
      display: none;
    }
    .list :global(.lrow) {
      grid-template-columns: 18px minmax(0, 1fr) auto auto;
      gap: 10px;
    }
    .list :global(.wide) {
      display: none;
    }
    .list :global(.act) {
      opacity: 1;
    }
  }
</style>
