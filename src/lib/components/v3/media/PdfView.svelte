<script lang="ts" module>
  export interface PdfLabels {
    page: (n: number, total: number) => string;
    zoomIn: string;
    zoomOut: string;
    failed: string;
  }
</script>

<script lang="ts">
  // A PDF as a column of pages, drawn as they scroll into view.
  import { onMount, tick } from "svelte";
  import { openPdf, type PdfDoc, type PdfSize } from "$lib/pdf/reader";

  interface Props {
    data: Blob;
    label: string;
    labels: PdfLabels;
  }
  let { data, label, labels }: Props = $props();

  // Times the size at which the first page shows whole.
  const ZOOMS = [1, 1.5, 2, 3, 4];
  let doc: PdfDoc | null = null;
  let sizes = $state<PdfSize[]>([]);
  let failed = $state(false);
  let zoom = $state(0);
  let room = $state({ width: 0, height: 0 });
  let now = $state(1);
  let scroller = $state<HTMLElement | null>(null);
  const whole = $derived.by(() => {
    const first = sizes[0];
    return first ? Math.min(room.width, (room.height * first.width) / first.height) : room.width;
  });
  const width = $derived(Math.round(whole * ZOOMS[zoom]));

  const seen = new Map<number, HTMLElement>();
  const drawn = new Map<number, { width: number; stop: AbortController }>();
  let watcher: IntersectionObserver | null = null;

  async function draw(n: number, el: HTMLElement) {
    const had = drawn.get(n);
    if (!doc || !width || had?.width === width) return;
    had?.stop.abort();
    const stop = new AbortController();
    drawn.set(n, { width, stop });
    try {
      const canvas = await doc.render(n, { width, signal: stop.signal });
      if (stop.signal.aborted) return;
      el.replaceChildren(canvas);
      const size = { width: canvas.width, height: canvas.height };
      const old = sizes[n - 1];
      if (old && Math.abs(old.width / old.height - size.width / size.height) > 0.01) sizes[n - 1] = size;
    } catch {
      if (drawn.get(n)?.stop === stop) drawn.delete(n);
    }
  }
  // Pages far from view give their memory back.
  function drop(n: number, el: HTMLElement) {
    drawn.get(n)?.stop.abort();
    drawn.delete(n);
    el.replaceChildren();
  }
  function page(el: HTMLElement, n: number) {
    el.dataset.n = String(n);
    watcher?.observe(el);
    return {
      destroy: () => {
        watcher?.unobserve(el);
        seen.delete(n);
        drawn.get(n)?.stop.abort();
        drawn.delete(n);
      },
    };
  }
  $effect(() => {
    if (!width) return;
    for (const [n, el] of seen) void draw(n, el);
  });

  function where() {
    if (!scroller) return;
    const mid = scroller.scrollTop + scroller.clientHeight / 2;
    let at = 1;
    for (const el of scroller.children as HTMLCollectionOf<HTMLElement>) {
      if (el.offsetTop > mid) break;
      at = Number(el.dataset.n) || at;
    }
    now = at;
  }
  async function setZoom(to: number) {
    if (!scroller || to < 0 || to >= ZOOMS.length) return;
    const part = scroller.scrollTop / Math.max(1, scroller.scrollHeight);
    zoom = to;
    await tick();
    scroller.scrollTop = part * scroller.scrollHeight;
    scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;
  }
  // The arrow keys move through the pages wherever the focus is.
  function keys(e: KeyboardEvent) {
    if (!scroller || e.defaultPrevented || document.activeElement === scroller) return;
    const step = { ArrowDown: 80, ArrowUp: -80, PageDown: scroller.clientHeight * 0.9, PageUp: -scroller.clientHeight * 0.9 }[e.key];
    if (step) scroller.scrollBy({ top: step });
    else if (e.key === "Home") scroller.scrollTo({ top: 0 });
    else if (e.key === "End") scroller.scrollTo({ top: scroller.scrollHeight });
    else return;
    e.preventDefault();
  }

  onMount(() => {
    let gone = false;
    const el = scroller!;
    // Less the padding, and the tools under the page.
    const measure = () => (room = { width: Math.max(0, el.clientWidth - 24), height: Math.max(0, el.clientHeight - 68) });
    measure();
    const sizer = new ResizeObserver(measure);
    sizer.observe(el);
    watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const target = entry.target as HTMLElement;
          const n = Number(target.dataset.n);
          if (entry.isIntersecting) {
            seen.set(n, target);
            void draw(n, target);
          } else if (seen.delete(n)) drop(n, target);
        }
      },
      { root: el, rootMargin: "150% 0px" },
    );
    (async () => {
      try {
        const opened = await openPdf(data);
        if (gone) return void opened.close();
        doc = opened;
        const first = await opened.size(1);
        sizes = Array.from({ length: opened.pages }, () => first);
      } catch {
        failed = true;
      }
    })();
    return () => {
      gone = true;
      sizer.disconnect();
      watcher?.disconnect();
      for (const d of drawn.values()) d.stop.abort();
      void doc?.close();
    };
  });
</script>

<svelte:window onkeydown={keys} />

<div class="pdf" class:failed>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="pages" bind:this={scroller} onscroll={where} tabindex="0" role="document" aria-label={label}>
    {#each sizes as size, i (i)}
      <div class="page" style="width:{width}px;aspect-ratio:{size.width}/{size.height}" use:page={i + 1}></div>
    {/each}
  </div>
  {#if failed}
    <p>{labels.failed}</p>
  {:else if !sizes.length}
    <i class="busy" aria-hidden="true"></i>
  {:else}
    <div class="tools">
      <button type="button" aria-label={labels.zoomOut} disabled={zoom === 0} onclick={() => setZoom(zoom - 1)}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3.5 8h9" /></svg>
      </button>
      <button type="button" aria-label={labels.zoomIn} disabled={zoom === ZOOMS.length - 1} onclick={() => setZoom(zoom + 1)}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3.5 8h9M8 3.5v9" /></svg>
      </button>
      <span aria-live="polite">{labels.page(now, sizes.length)}</span>
    </div>
  {/if}
</div>

<style>
  .pdf {
    position: relative;
    width: min(100%, 62rem);
    height: 100%;
    min-height: 12rem;
    border-radius: 12px;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.06);
  }
  .pages {
    height: 100%;
    overflow: auto;
    overscroll-behavior: contain;
    padding: 12px 12px 52px;
  }
  .pages:focus-visible {
    outline: 2px solid #fff;
    outline-offset: -2px;
  }
  .page {
    margin: 0 auto 12px;
    background: #fff;
    border-radius: 3px;
    overflow: hidden;
  }
  .page :global(canvas) {
    display: block;
    width: 100%;
    height: 100%;
  }
  .failed .pages {
    display: none;
  }
  p {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    margin: 0;
    padding: 1.5rem;
    text-align: center;
    font-size: 14px;
    color: rgba(255, 255, 255, 0.7);
  }
  .busy {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 22px;
    height: 22px;
    margin: -11px;
    border-radius: 50%;
    border: 2px solid rgba(255, 255, 255, 0.25);
    border-top-color: #fff;
    animation: turn 800ms linear infinite;
  }
  .tools {
    position: absolute;
    left: 50%;
    bottom: 12px;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 4px;
    border-radius: 12px;
    background: rgba(20, 21, 24, 0.86);
    color: #fff;
    box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.12);
    white-space: nowrap;
  }
  .tools button {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    display: grid;
    place-items: center;
    transition: background-color 150ms;
  }
  .tools button:disabled {
    opacity: 0.35;
  }
  .tools button:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 1px;
  }
  .tools svg {
    width: 16px;
    height: 16px;
  }
  .tools span {
    padding: 0 0.6rem 0 0.45rem;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    color: rgba(255, 255, 255, 0.8);
  }
  @keyframes turn {
    to {
      transform: rotate(360deg);
    }
  }
  @media (hover: hover) {
    .tools button:not(:disabled):hover {
      background: rgba(255, 255, 255, 0.14);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .busy {
      animation-duration: 2400ms;
    }
  }
</style>
