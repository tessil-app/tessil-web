<script lang="ts" generics="T extends string">
  // Two to four short options on one line. More or longer: use Menu.

  interface Option {
    value: T;
    label: string;
    /** Shown but not selectable, for an option the plan does not include. */
    disabled?: boolean;
  }
  interface Props {
    options: Option[];
    value: T;
    label: string;
    size?: "sm" | "md";
    onChange?: (value: T) => void;
  }
  let { options, value = $bindable(), label, size = "md", onChange }: Props = $props();

  let root = $state<HTMLElement | null>(null);
  let x = $state(0);
  let w = $state(0);
  let cold = $state(true);

  function place() {
    const b = root?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!b) return;
    x = b.offsetLeft;
    w = b.offsetWidth;
  }

  $effect(() => {
    void value;
    void options;
    place();
  });

  $effect(() => {
    if (!root) return;
    const ro = new ResizeObserver(() => {
      cold = true;
      place();
    });
    ro.observe(root);
    return () => ro.disconnect();
  });

  function pick(v: T) {
    cold = false;
    value = v;
    onChange?.(v);
  }
</script>

<span class="seg {size}" class:cold role="group" aria-label={label} bind:this={root}>
  <i class="thumb" style:width="{w}px" style:transform="translateX({x}px)"></i>
  {#each options as o (o.value)}
    <button type="button" aria-pressed={o.value === value} disabled={o.disabled} onclick={() => pick(o.value)}>
      {o.label}
    </button>
  {/each}
</span>

<style>
  .seg {
    position: relative;
    display: inline-flex;
    padding: 2px;
    gap: 2px;
    border-radius: 9px;
    background: var(--t-sink);
    max-width: 100%;
  }
  button {
    position: relative;
    z-index: 1;
    height: 28px;
    padding: 0 12px;
    border: 0;
    border-radius: 7px;
    background: none;
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    color: var(--t-ink-2);
    white-space: nowrap;
    cursor: pointer;
    transition: color 0.15s;
  }
  @media (hover: hover) {
    button:hover:not(:disabled) {
      color: var(--t-ink);
    }
  }
  button[aria-pressed="true"] {
    color: var(--t-ink);
  }
  button:disabled {
    color: var(--t-ink-3);
    cursor: not-allowed;
  }
  button:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  /* A thumb gets more room than the eye sees. */
  @media (pointer: coarse) {
    button::after {
      content: "";
      position: absolute;
      inset: -6px -1px;
    }
  }
  .thumb {
    position: absolute;
    top: 2px;
    left: 0;
    height: calc(100% - 4px);
    border-radius: 7px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair-2);
    pointer-events: none;
    transition:
      transform 0.2s var(--t-move),
      width 0.2s var(--t-move);
  }
  .cold .thumb {
    transition: none;
  }
  @media (pointer: coarse) {
    .sm button::after {
      inset: -9px -1px;
    }
  }
  .sm button {
    height: 22px;
    padding: 0 9px;
    font-size: 12.5px;
  }
</style>
