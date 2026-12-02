<script lang="ts" generics="T extends string">
  // Pick one of many. An option can carry a note, such as the plan it needs.

  interface Option {
    value: T;
    label: string;
    note?: string;
    disabled?: boolean;
  }
  interface Props {
    options: Option[];
    value: T;
    label: string;
    /** Which edge the list lines up with. */
    align?: "start" | "end";
    onChange?: (value: T) => void;
  }
  let { options, value = $bindable(), label, align = "start", onChange }: Props = $props();

  let open = $state(false);
  let root = $state<HTMLElement | null>(null);
  let button = $state<HTMLButtonElement | null>(null);
  const current = $derived(options.find((o) => o.value === value));

  function pick(o: Option) {
    value = o.value;
    onChange?.(o.value);
    open = false;
    button?.focus();
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "Escape" && open) {
      open = false;
      button?.focus();
      return;
    }
    if (!open || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const items = [...(root?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]:not(:disabled)') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  }
</script>

<svelte:window
  onclick={(e) => {
    if (open && !root?.contains(e.target as Node)) open = false;
  }}
/>

<span class="wrap" class:open bind:this={root} onkeydown={onKey} role="presentation">
  <button
    type="button"
    class="pick"
    bind:this={button}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-label={label}
    onclick={() => (open = !open)}
  >
    <span>{current?.label ?? ""}</span>
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" /></svg>
  </button>
  <div class="menu {align}" role="menu" inert={!open}>
    {#each options as o (o.value)}
      <button type="button" role="menuitemradio" aria-checked={o.value === value} disabled={o.disabled} onclick={() => pick(o)}>
        <span>{o.label}</span>
        {#if o.note}<small>{o.note}</small>{/if}
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" /></svg>
      </button>
    {/each}
  </div>
</span>

<style>
  .wrap {
    position: relative;
    display: inline-block;
  }
  .pick {
    display: inline-flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    height: 32px;
    min-width: 7.5rem;
    padding: 0 8px 0 10px;
    border: 0;
    border-radius: 9px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair-2);
    font: inherit;
    font-size: 13.5px;
    color: var(--t-ink);
    cursor: pointer;
  }
  .pick svg {
    width: 14px;
    height: 14px;
    color: var(--t-ink-3);
    transition: transform 0.15s;
  }
  .open .pick svg {
    transform: rotate(180deg);
  }
  .pick:focus-visible,
  .menu button:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .menu {
    position: absolute;
    top: calc(100% + 4px);
    left: 0;
    z-index: 20;
    display: grid;
    gap: 1px;
    min-width: 12rem;
    padding: 4px;
    border-radius: 10px;
    background: var(--t-panel);
    box-shadow:
      0 0 0 1px var(--t-hair-2),
      var(--t-shadow);
    opacity: 0;
    visibility: hidden;
    transform: translateY(-4px) scale(0.98);
    transform-origin: top left;
    transition:
      opacity 0.1s,
      transform 0.14s var(--t-appear),
      visibility 0s 0.14s;
  }
  .menu.end {
    left: auto;
    right: 0;
    transform-origin: top right;
  }
  .open .menu {
    opacity: 1;
    visibility: visible;
    transform: none;
    transition-delay: 0s;
  }
  .menu button {
    display: flex;
    align-items: center;
    gap: 16px;
    height: 28px;
    padding: 0 8px;
    border: 0;
    border-radius: 6px;
    background: none;
    font: inherit;
    font-size: 13.5px;
    color: var(--t-ink);
    text-align: left;
    cursor: pointer;
  }
  @media (hover: hover) {
    .menu button:hover:not(:disabled) {
      background: var(--t-sink);
    }
  }
  .menu button small {
    margin-left: auto;
    font-size: 12px;
    color: var(--t-ink-3);
  }
  .menu button svg {
    width: 14px;
    height: 14px;
    color: var(--t-blue);
    visibility: hidden;
  }
  .menu button span + svg {
    margin-left: auto;
  }
  .menu button[aria-checked="true"] {
    font-weight: 520;
  }
  .menu button[aria-checked="true"] svg {
    visibility: visible;
  }
  .menu button:disabled {
    color: var(--t-ink-3);
    cursor: not-allowed;
  }
</style>
