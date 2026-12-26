<script lang="ts" generics="T extends string">
  // Pick one of many. An option can carry a note, such as the plan it needs.
  // It opens in the top layer, up or down, so nothing around it clips it.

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

  const uid = $props.id();
  let open = $state(false);
  let button = $state<HTMLButtonElement | null>(null);
  let menu = $state<HTMLElement | null>(null);
  let x = $state(0);
  let y = $state(0);
  let room = $state(0);
  let up = $state(false);
  const current = $derived(options.find((o) => o.value === value));

  /** On the side with the most room when it does not fit below; it scrolls when it fits on neither. */
  function place() {
    if (!button || !menu) return;
    const b = button.getBoundingClientRect();
    const below = window.innerHeight - b.bottom - 12;
    const above = b.top - 12;
    const h = menu.scrollHeight;
    up = h > below && above > below;
    room = Math.max(120, up ? above : below);
    const left = align === "end" ? b.right - menu.offsetWidth : b.left;
    x = Math.max(8, Math.min(left, window.innerWidth - menu.offsetWidth - 8));
    y = up ? b.top - 4 - Math.min(h, room) : b.bottom + 4;
  }

  function pick(o: Option) {
    value = o.value;
    onChange?.(o.value);
    menu?.hidePopover();
    button?.focus({ preventScroll: true });
  }

  function onKey(e: KeyboardEvent) {
    const all = [...(menu?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? [])];
    const i = all.indexOf(document.activeElement as HTMLButtonElement);
    const to: Record<string, number> = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: -1 };
    if (!(e.key in to)) return;
    e.preventDefault();
    all.at(to[e.key] % all.length)?.focus();
  }

  function onScroll(e: Event) {
    if (open && !menu?.contains(e.target as Node)) menu?.hidePopover();
  }
</script>

<svelte:window onscrollcapture={onScroll} onresize={() => open && menu?.hidePopover()} />

<span class="wrap" class:open>
  <button
    type="button"
    class="pick"
    bind:this={button}
    popovertarget="menu-{uid}"
    aria-haspopup="menu"
    aria-expanded={open}
    aria-label="{label}: {current?.label ?? ''}"
    onkeydown={(e) => {
      if (open || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
      e.preventDefault();
      menu?.showPopover();
    }}
  >
    <span>{current?.label ?? ""}</span>
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" /></svg>
  </button>
  <div
    id="menu-{uid}"
    class="menu {align}"
    class:up
    popover="auto"
    role="menu"
    aria-label={label}
    tabindex="-1"
    bind:this={menu}
    style:left="{x}px"
    style:top="{y}px"
    style:max-height={room ? `${room}px` : undefined}
    onkeydown={onKey}
    onfocusout={(e) => {
      const to = e.relatedTarget as Node | null;
      if (open && to && to !== button && !menu?.contains(to)) menu?.hidePopover();
    }}
    ontoggle={(e) => {
      open = e.newState === "open";
      if (!open) return;
      place();
      const first = menu?.querySelector<HTMLButtonElement>('[aria-checked="true"]:not(:disabled)') ?? menu?.querySelector<HTMLButtonElement>("button:not(:disabled)");
      first?.focus({ preventScroll: true });
      if (first && menu) menu.scrollTop = first.offsetTop + first.offsetHeight - menu.clientHeight + 4;
    }}
  >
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
  .pick:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .menu button:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: -2px;
  }
  .menu {
    position: fixed;
    inset: auto;
    margin: 0;
    min-width: 12rem;
    max-width: calc(100vw - 16px);
    padding: 4px;
    border: 0;
    border-radius: 10px;
    background: var(--t-panel);
    color: var(--t-ink);
    overflow-y: auto;
    overscroll-behavior: contain;
    box-shadow:
      0 0 0 1px var(--t-hair-2),
      var(--t-shadow);
  }
  .menu:popover-open {
    display: grid;
    gap: 1px;
    animation: in 0.14s var(--t-appear);
    transform-origin: top left;
  }
  .menu.end:popover-open {
    transform-origin: top right;
  }
  .menu.up:popover-open {
    transform-origin: bottom;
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
    gap: 16px;
    height: 28px;
    padding: 0 8px;
    white-space: nowrap;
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
  @media (pointer: coarse) {
    .pick,
    .menu button {
      height: 40px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .menu:popover-open {
      animation: none;
    }
  }
</style>
