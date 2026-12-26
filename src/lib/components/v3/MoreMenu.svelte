<script lang="ts">
  // The second and later actions of a row, behind three dots. It opens in
  // the top layer, so a list that clips its corners does not clip it.

  interface Item {
    label: string;
    onSelect: () => void;
    /** Removes or ends something. */
    careful?: boolean;
    disabled?: boolean;
  }
  interface Props {
    /** "More for Intake". */
    label: string;
    items: Item[];
  }
  let { label, items }: Props = $props();

  const uid = $props.id();
  let button = $state<HTMLButtonElement | null>(null);
  let menu = $state<HTMLElement | null>(null);
  let open = $state(false);
  let x = $state(0);
  let y = $state(0);
  let up = $state(false);

  function place() {
    if (!button || !menu) return;
    const b = button.getBoundingClientRect();
    const h = menu.offsetHeight;
    up = b.bottom + 4 + h > window.innerHeight - 8 && b.top - 4 - h > 8;
    x = Math.max(8, Math.min(b.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth - 8));
    y = up ? b.top - 4 - h : b.bottom + 4;
  }

  function onKey(e: KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const all = [...(menu?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [])];
    const i = all.indexOf(document.activeElement as HTMLButtonElement);
    all[(i + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length]?.focus();
  }

  function pick(item: Item) {
    menu?.hidePopover();
    button?.focus();
    item.onSelect();
  }
</script>

<svelte:window onscroll={() => open && menu?.hidePopover()} onresize={() => open && menu?.hidePopover()} />

<button
  type="button"
  class="dots"
  class:open
  bind:this={button}
  popovertarget="mm-{uid}"
  aria-haspopup="menu"
  aria-expanded={open}
  aria-label={label}
>
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="8" r="1.25" /><circle cx="8" cy="8" r="1.25" /><circle cx="12.5" cy="8" r="1.25" /></svg>
</button>
<div
  id="mm-{uid}"
  class="menu"
  class:up
  popover="auto"
  role="menu"
  tabindex="-1"
  bind:this={menu}
  style:left="{x}px"
  style:top="{y}px"
  onkeydown={onKey}
  ontoggle={(e) => {
    open = e.newState === "open";
    if (open) {
      place();
      menu?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    }
  }}
>
  {#each items as item (item.label)}
    <button type="button" role="menuitem" class:careful={item.careful} disabled={item.disabled} onclick={() => pick(item)}>
      {item.label}
    </button>
  {/each}
</div>

<style>
  .dots {
    position: relative;
    width: 28px;
    height: 28px;
    flex: none;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--t-ink-2);
    cursor: pointer;
    transition:
      background-color 0.15s,
      color 0.15s;
  }
  /* A thumb gets more room than the eye sees. */
  @media (pointer: coarse) {
    .dots::after {
      content: "";
      position: absolute;
      inset: -6px -1px;
    }
  }
  .dots svg {
    width: 16px;
    height: 16px;
  }
  .dots.open {
    background: var(--t-sink);
    color: var(--t-ink);
  }
  @media (hover: hover) {
    .dots:hover {
      background: var(--t-sink);
      color: var(--t-ink);
    }
  }
  .dots:focus-visible,
  .menu button:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 1px;
  }
  .menu {
    position: fixed;
    inset: auto;
    margin: 0;
    min-width: 11rem;
    padding: 4px;
    border: 0;
    border-radius: 10px;
    background: var(--t-panel);
    color: var(--t-ink);
    box-shadow:
      0 0 0 1px var(--t-hair-2),
      var(--t-shadow);
  }
  .menu:popover-open {
    display: grid;
    gap: 1px;
    animation: in 0.14s var(--t-appear);
    transform-origin: top right;
  }
  .menu.up:popover-open {
    transform-origin: bottom right;
  }
  @keyframes in {
    from {
      opacity: 0;
      transform: translateY(-4px) scale(0.98);
    }
  }
  .menu button {
    display: flex;
    align-items: center;
    height: 28px;
    padding: 0 8px;
    border: 0;
    border-radius: 6px;
    background: none;
    font: inherit;
    font-size: 13.5px;
    color: var(--t-ink);
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
  }
  @media (pointer: coarse) {
    .menu button {
      height: 40px;
    }
  }
  .menu button.careful {
    color: var(--t-red);
  }
  .menu button:disabled {
    color: var(--t-ink-3);
    cursor: not-allowed;
  }
  @media (hover: hover) {
    .menu button:hover:not(:disabled) {
      background: var(--t-sink);
    }
    .menu button.careful:hover:not(:disabled) {
      background: color-mix(in srgb, var(--t-red) 9%, transparent);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .menu:popover-open {
      animation: none;
    }
  }
</style>
