<script lang="ts">
  // One day, picked from a month. The value is "2026-12-08" or empty. The
  // calendar opens in the top layer, so nothing around it clips it.

  interface Props {
    label: string;
    value?: string;
    /** Earliest day that can be picked, "2026-12-08". */
    min?: string;
    /** BCP 47, for month and day names. */
    lang?: string;
    hint?: string;
    error?: string;
    roomy?: boolean;
    hideLabel?: boolean;
    disabled?: boolean;
    id?: string;
    /** Words in the page's language. */
    words?: { choose: string; previous: string; next: string; clear: string };
  }
  let {
    label,
    value = $bindable(""),
    min,
    lang = "en",
    hint,
    error,
    roomy = false,
    hideLabel = false,
    disabled = false,
    id,
    words = { choose: "Choose a date", previous: "Previous month", next: "Next month", clear: "Clear" },
  }: Props = $props();

  const uid = $props.id();
  const fid = $derived(id ?? `d-${uid}`);
  const note = $derived(error || hint);

  const pad = (n: number) => String(n).padStart(2, "0");
  const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function parse(s: string): Date | null {
    const [y, m, d] = s.split("-").map(Number);
    return y && m && d ? new Date(y, m - 1, d) : null;
  }

  let button = $state<HTMLButtonElement | null>(null);
  let panel = $state<HTMLElement | null>(null);
  let open = $state(false);
  let x = $state(0);
  let y = $state(0);
  /** The day the arrow keys are on; its month is the one shown. */
  let cursor = $state(new Date());

  const today = iso(new Date());
  const longFmt = $derived(new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" }));
  const monthFmt = $derived(new Intl.DateTimeFormat(lang, { month: "long", year: "numeric" }));
  const dayFmt = $derived(new Intl.DateTimeFormat(lang, { weekday: "long", day: "numeric", month: "long" }));
  const shown = $derived(parse(value));

  // Monday first.
  const weekdays = $derived.by(() => {
    const f = new Intl.DateTimeFormat(lang, { weekday: "short" });
    return Array.from({ length: 7 }, (_, i) => f.format(new Date(2024, 0, 1 + i)).slice(0, 2));
  });
  const cells = $derived.by(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const lead = (first.getDay() + 6) % 7;
    const count = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const out: (Date | null)[] = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= count; d++) out.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
    return out;
  });
  const cursorIso = $derived(iso(cursor));
  const canGoBack = $derived(!min || iso(new Date(cursor.getFullYear(), cursor.getMonth(), 0)) >= min);

  function place() {
    if (!button || !panel) return;
    const b = button.getBoundingClientRect();
    const h = panel.offsetHeight;
    const w = panel.offsetWidth;
    const up = b.bottom + 6 + h > window.innerHeight - 8 && b.top - 6 - h > 8;
    x = Math.max(8, Math.min(b.left, window.innerWidth - w - 8));
    y = up ? b.top - 6 - h : b.bottom + 6;
  }

  function focusCursor() {
    requestAnimationFrame(() => panel?.querySelector<HTMLButtonElement>(`[data-day="${cursorIso}"]`)?.focus());
  }

  function move(to: Date) {
    if (min && iso(to) < min) to = parse(min)!;
    cursor = to;
    focusCursor();
  }

  function shift(months: number) {
    const last = new Date(cursor.getFullYear(), cursor.getMonth() + months + 1, 0).getDate();
    move(new Date(cursor.getFullYear(), cursor.getMonth() + months, Math.min(cursor.getDate(), last)));
  }

  function onKey(e: KeyboardEvent) {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in step) {
      e.preventDefault();
      move(new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + step[e.key]));
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      shift(e.key === "PageUp" ? -1 : 1);
    }
  }

  function pick(d: Date | null) {
    value = d ? iso(d) : "";
    panel?.hidePopover();
    button?.focus();
  }
</script>

<svelte:window onscroll={() => open && panel?.hidePopover()} onresize={() => open && panel?.hidePopover()} />

<div class="field" class:roomy>
  {#if !hideLabel}<label for={fid}>{label}</label>{/if}
  <button
    type="button"
    id={fid}
    class="box"
    class:bad={!!error}
    class:open
    bind:this={button}
    popovertarget="cal-{uid}"
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-label={hideLabel ? `${label}: ${shown ? longFmt.format(shown) : words.choose}` : undefined}
    aria-describedby={note ? `${fid}-note` : undefined}
    {disabled}
  >
    <span class:empty={!shown}>{shown ? longFmt.format(shown) : words.choose}</span>
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="3.5" width="11" height="10" rx="2" /><path d="M2.5 6.5h11M5.5 2v2.5M10.5 2v2.5" /></svg>
  </button>
  {#if note}
    {#key note}<span class="note t-in" class:bad={!!error} id="{fid}-note">{note}</span>{/key}
  {/if}
</div>

<div
  id="cal-{uid}"
  class="cal"
  popover="auto"
  role="dialog"
  aria-label={label}
  tabindex="-1"
  bind:this={panel}
  style:left="{x}px"
  style:top="{y}px"
  onkeydown={onKey}
  ontoggle={(e) => {
    open = e.newState === "open";
    if (!open) return;
    const start = shown ?? new Date();
    cursor = min && iso(start) < min ? parse(min)! : start;
    place();
    focusCursor();
  }}
>
  <div class="head">
    <b aria-live="polite">{monthFmt.format(cursor)}</b>
    <button type="button" class="nav" aria-label={words.previous} disabled={!canGoBack} onclick={() => shift(-1)}>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3.5 5 8l4.5 4.5" /></svg>
    </button>
    <button type="button" class="nav" aria-label={words.next} onclick={() => shift(1)}>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.5 11 8l-4.5 4.5" /></svg>
    </button>
  </div>
  <div class="grid" aria-hidden="true">
    {#each weekdays as w, i (i)}<span class="wd">{w}</span>{/each}
  </div>
  <div class="grid">
    {#each cells as d, i (i)}
      {#if d}
        {@const key = iso(d)}
        <button
          type="button"
          class="day"
          class:today={key === today}
          data-day={key}
          aria-label={dayFmt.format(d)}
          aria-pressed={key === value}
          tabindex={key === cursorIso ? 0 : -1}
          disabled={!!min && key < min}
          onclick={() => pick(d)}
        >
          {d.getDate()}
        </button>
      {:else}
        <span></span>
      {/if}
    {/each}
  </div>
  {#if value}
    <div class="foot">
      <button type="button" class="clear" onclick={() => pick(null)}>{words.clear}</button>
    </div>
  {/if}
</div>

<style>
  .field {
    display: grid;
    gap: 4px;
    min-width: 0;
  }
  label {
    font-size: 12.5px;
    font-weight: 520;
  }
  .box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    min-height: 32px;
    padding: 0 10px;
    border: 0;
    border-radius: 9px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair-2);
    font: inherit;
    font-size: 13.5px;
    color: var(--t-ink);
    text-align: left;
    cursor: pointer;
    transition: box-shadow 0.15s;
  }
  .box span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .empty {
    color: var(--t-ink-3);
  }
  .box svg {
    width: 15px;
    height: 15px;
    flex: none;
    color: var(--t-ink-3);
  }
  @media (hover: hover) {
    .box:hover:not(:disabled) {
      box-shadow: inset 0 0 0 1px var(--t-ink-3);
    }
  }
  .box:focus-visible,
  .box.open {
    outline: 0;
    box-shadow: inset 0 0 0 1.5px var(--t-blue);
  }
  .box.bad,
  .box.bad:focus-visible {
    box-shadow: inset 0 0 0 1.5px var(--t-red);
  }
  .box:disabled {
    background: var(--t-sink);
    box-shadow: none;
    color: var(--t-ink-3);
    cursor: not-allowed;
  }
  .note {
    font-size: 12px;
    color: var(--t-ink-2);
  }
  .note.bad {
    color: var(--t-red);
  }
  .roomy {
    gap: 8px;
  }
  .roomy label {
    font-size: 16px;
  }
  .roomy .box {
    min-height: 44px;
    padding: 0 14px;
    border-radius: 11px;
    font-size: 16px;
  }
  .roomy .note {
    font-size: 13.5px;
  }
  @media (pointer: coarse) {
    .box {
      min-height: 40px;
      font-size: 16px;
    }
  }

  .cal {
    position: fixed;
    inset: auto;
    margin: 0;
    width: 17rem;
    max-width: calc(100vw - 16px);
    padding: 10px;
    border: 0;
    border-radius: 12px;
    background: var(--t-panel);
    color: var(--t-ink);
    box-shadow:
      0 0 0 1px var(--t-hair-2),
      var(--t-shadow);
  }
  .cal:popover-open {
    display: grid;
    gap: 6px;
    animation: in 0.14s var(--t-appear);
  }
  @keyframes in {
    from {
      opacity: 0;
      transform: translateY(-4px) scale(0.98);
    }
  }
  .head {
    display: flex;
    align-items: center;
    gap: 2px;
    padding-left: 6px;
  }
  .head b {
    flex: 1;
    font-size: 13.5px;
    font-weight: 560;
  }
  .head b::first-letter {
    text-transform: uppercase;
  }
  .nav {
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 8px;
    background: none;
    color: var(--t-ink-2);
    cursor: pointer;
  }
  .nav svg {
    width: 15px;
    height: 15px;
  }
  .nav:disabled {
    color: var(--t-ink-3);
    opacity: 0.5;
    cursor: not-allowed;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 2px;
    justify-items: center;
  }
  .wd {
    font-size: 11.5px;
    color: var(--t-ink-3);
    padding: 2px 0;
  }
  .day {
    width: 100%;
    aspect-ratio: 1;
    max-width: 34px;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 8px;
    background: none;
    font: inherit;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    color: var(--t-ink);
    cursor: pointer;
    transition: background-color 0.12s;
  }
  .day.today {
    box-shadow: inset 0 0 0 1px var(--t-hair-2);
    font-weight: 560;
  }
  .day[aria-pressed="true"] {
    background: var(--t-blue);
    color: #fff;
    box-shadow: none;
    font-weight: 560;
  }
  .day:disabled {
    color: var(--t-ink-3);
    opacity: 0.55;
    cursor: not-allowed;
  }
  .foot {
    display: flex;
    justify-content: flex-end;
    padding-top: 6px;
    border-top: 1px solid var(--t-hair);
  }
  .clear {
    height: 26px;
    padding: 0 8px;
    border: 0;
    border-radius: 7px;
    background: none;
    font: inherit;
    font-size: 12.5px;
    color: var(--t-ink-2);
    cursor: pointer;
  }
  @media (hover: hover) {
    .nav:hover:not(:disabled),
    .clear:hover {
      background: var(--t-sink);
      color: var(--t-ink);
    }
    .day:hover:not(:disabled):not([aria-pressed="true"]) {
      background: var(--t-sink);
    }
  }
  .nav:focus-visible,
  .day:focus-visible,
  .clear:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 1px;
  }
  @media (prefers-reduced-motion: reduce) {
    .cal:popover-open {
      animation: none;
    }
  }
</style>
