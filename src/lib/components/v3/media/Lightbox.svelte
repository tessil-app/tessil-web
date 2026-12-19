<script lang="ts" module>
  export interface ViewItem {
    id: string;
    name: string;
    /** Under the name, e.g. a size. */
    meta: string;
    ext: string;
    kind: "img" | "vid" | "pdf" | "snd" | "txt";
    /** An object URL once the file is decrypted. */
    url?: string;
    /** The decrypted file itself, which a PDF or text is read from. */
    data?: Blob;
    /** A small preview, shown until the file itself is there. */
    thumb?: string;
    loading?: boolean;
    /** 0 to 1 while loading. */
    progress?: number;
    failed?: boolean;
  }
  export interface ViewLabels {
    save: string;
    close: string;
    previous: string;
    next: string;
    show: string;
    notLoaded: string;
    failed: string;
    of: (n: number, total: number) => string;
    player: { play: string; pause: string; mute: string; unmute: string; full: string; seek: string };
    pdf: { page: (n: number, total: number) => string; zoomIn: string; zoomOut: string };
    rows: (n: number) => string;
  }
</script>

<script lang="ts">
  // The files of a transfer that can be shown, one at a time, over the page.
  import "../tokens.css";
  import { tick } from "svelte";
  import Player from "./Player.svelte";
  import PdfView from "./PdfView.svelte";
  import TextView from "./TextView.svelte";

  interface Props {
    items: ViewItem[];
    labels: ViewLabels;
    /** Asked when a file that is not loaded should be. */
    onwant: (index: number) => void;
    onsave: (index: number) => void;
    /** Where the file sits on the page, to grow out of and back into. */
    origin?: (index: number) => DOMRect | undefined;
  }
  let { items, labels, onwant, onsave, origin }: Props = $props();

  let at = $state(-1);
  let dir = $state(0);
  let closing = $state(false);
  let fit = $state<HTMLElement | null>(null);
  let shut = $state<HTMLButtonElement | null>(null);
  let cameFrom: HTMLElement | null = null;
  const cur = $derived(items[at]);
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "cubic-bezier(0.3, 0.7, 0, 1)";

  function fly(from: DOMRect, back: boolean) {
    const el = fit?.firstElementChild as HTMLElement | null;
    if (!el || calm()) return null;
    const to = el.getBoundingClientRect();
    if (!to.width || !to.height) return null;
    const s = Math.max(from.width / to.width, from.height / to.height);
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const small = { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: back ? 0 : 0.4 };
    const big = { transform: "none", opacity: 1 };
    return el.animate(back ? [big, small] : [small, big], {
      duration: back ? 220 : 340,
      easing: EASE,
      fill: back ? "forwards" : "none",
    });
  }

  export async function open(index: number) {
    cameFrom = document.activeElement as HTMLElement | null;
    const from = origin?.(index);
    dir = 0;
    at = index;
    document.documentElement.style.overflow = "hidden";
    await tick();
    shut?.focus();
    if (from) fly(from, false);
  }
  async function close() {
    if (at < 0 || closing) return;
    closing = true;
    const from = origin?.(at);
    const a = from ? fly(from, true) : null;
    if (a) await a.finished.catch(() => {});
    else await new Promise((r) => setTimeout(r, calm() ? 0 : 160));
    at = -1;
    closing = false;
    document.documentElement.style.overflow = "";
    cameFrom?.focus();
  }
  function go(to: number, d: number) {
    dir = d;
    at = (to + items.length) % items.length;
  }
  // The next file comes in from the side it is on.
  function slide(node: HTMLElement) {
    if (!dir || calm()) return;
    node.animate(
      [
        { transform: `translateX(${dir * 48}px)`, opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 260, easing: EASE },
    );
  }
  function portal(node: HTMLElement) {
    document.body.appendChild(node);
    return {
      destroy: () => {
        node.remove();
        document.documentElement.style.overflow = "";
      },
    };
  }
  let downX = 0;
  function swipe(e: PointerEvent) {
    const dx = e.clientX - downX;
    if (items.length > 1 && Math.abs(dx) > 56 && !(e.target as HTMLElement).closest(".bar, .pdf, .text")) go(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  }
  function keys(e: KeyboardEvent) {
    if (at < 0) return;
    if (e.key === "Escape") void close();
    else if (items.length < 2 || (e.target as HTMLElement).closest?.(".player")) return;
    else if (e.key === "ArrowRight") go(at + 1, 1);
    else if (e.key === "ArrowLeft") go(at - 1, -1);
  }
</script>

<svelte:window onkeydown={keys} />

{#if cur}
  <div class="t3 box" class:closing class:one={items.length < 2} role="dialog" aria-modal="true" aria-label={cur.name} use:portal>
    <button class="veil" type="button" tabindex="-1" aria-label={labels.close} onclick={close}></button>
    <header>
      <span class="who">
        <b>{cur.name}</b>
        <small>{cur.meta}{#if items.length > 1} · {labels.of(at + 1, items.length)}{/if}</small>
      </span>
      <button class="lite" type="button" onclick={() => onsave(at)}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5v8m0 0L4.5 7M8 10.5 11.5 7M3 13.5h10" /></svg>
        {labels.save}
      </button>
      <button class="lite x" type="button" bind:this={shut} onclick={close}>{labels.close}</button>
    </header>
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="stage" class:free={(cur.kind === "pdf" || cur.kind === "txt") && !!cur.data} onpointerdown={(e) => (downX = e.clientX)} onpointerup={swipe}>
      <button class="nav" type="button" aria-label={labels.previous} onclick={() => go(at - 1, -1)}><i class="chev l"></i></button>
      {#key cur.id}
        <div class="fit" bind:this={fit} use:slide>
          {#if !cur.url && cur.thumb && !cur.failed}
            <div class="ph">
              <img src={cur.thumb} alt={cur.name} />
              <button class="lite" type="button" disabled={cur.loading} onclick={() => onwant(at)}>
                {cur.loading ? `${Math.round((cur.progress ?? 0) * 100)}%` : `${labels.show} · ${cur.meta}`}
              </button>
              {#if cur.loading}<i class="prog" style="--p:{cur.progress ?? 0}"></i>{/if}
            </div>
          {:else if !cur.url}
            <div class="wait">
              <i class="chip">{cur.ext}</i>
              <b>{cur.name}</b>
              <small>{cur.failed ? labels.failed : `${cur.meta}. ${labels.notLoaded}`}</small>
              <button class="lite" type="button" disabled={cur.loading} onclick={() => onwant(at)}>
                {cur.loading ? `${Math.round((cur.progress ?? 0) * 100)}%` : labels.show}
              </button>
              {#if cur.loading}<i class="prog" style="--p:{cur.progress ?? 0}"></i>{/if}
            </div>
          {:else if cur.kind === "pdf" && cur.data}
            <PdfView data={cur.data} label={cur.name} labels={{ ...labels.pdf, failed: labels.failed }} />
          {:else if cur.kind === "txt" && cur.data}
            <TextView data={cur.data} label={cur.name} table={["csv", "tsv"].includes(cur.ext.toLowerCase())} labels={{ failed: labels.failed, rows: labels.rows }} />
          {:else if cur.kind === "vid" || cur.kind === "snd"}
            <Player src={cur.url} label={cur.name} sound={cur.kind === "snd"} labels={labels.player} />
          {:else}
            <img src={cur.url} alt={cur.name} />
          {/if}
        </div>
      {/key}
      <button class="nav" type="button" aria-label={labels.next} onclick={() => go(at + 1, 1)}><i class="chev"></i></button>
    </div>
    <footer>
      {#if items.length > 1}
        {#each items as it, i (it.id)}
          <button type="button" class:on={i === at} aria-label={it.name} aria-current={i === at} onclick={() => go(i, i > at ? 1 : -1)}>
            {#if it.thumb || (it.url && it.kind === "img")}<img src={it.thumb ?? it.url} alt="" />{:else}<i class="chip">{it.ext}</i>{/if}
          </button>
        {/each}
      {/if}
    </footer>
  </div>
{/if}

<style>
  .box {
    position: fixed;
    inset: 0;
    z-index: 300;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    color: #fff;
    font-size: 14px;
  }
  .veil {
    position: absolute;
    inset: 0;
    background: #0e0f11;
    cursor: default;
    animation: fade 240ms ease-out both;
  }
  header,
  footer,
  .nav {
    position: relative;
    animation: fade 300ms 80ms ease-out both;
  }
  header {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.9rem max(1.1rem, env(safe-area-inset-right, 0px)) 0.9rem max(1.1rem, env(safe-area-inset-left, 0px));
  }
  .who {
    flex: 1;
    min-width: 0;
    display: grid;
  }
  .who b {
    font-size: 15px;
    font-weight: 550;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .who small {
    font-size: 13px;
    color: rgba(255, 255, 255, 0.6);
    font-variant-numeric: tabular-nums;
  }
  .lite {
    flex: none;
    display: inline-flex;
    align-items: center;
    white-space: nowrap;
    height: 34px;
    padding: 0 0.85rem;
    border-radius: 10px;
    background: #fff;
    color: #131416;
    font-size: 13.5px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    transition: background-color 150ms;
  }
  .lite svg {
    width: 15px;
    height: 15px;
    margin: 0 0.35rem 0 -0.15rem;
  }
  /* The preview stands in, enlarged, until the file is there. */
  .ph {
    position: relative;
    overflow: hidden;
    display: grid;
    place-items: center;
    border-radius: 12px;
    max-height: calc(100svh - 11rem);
  }
  .ph img {
    width: min(100vw - 1rem, 60rem);
    max-height: calc(100svh - 11rem);
    object-fit: contain;
    border-radius: 0;
    filter: blur(6px) brightness(0.8);
    transform: scale(1.04);
  }
  .ph .lite {
    position: absolute;
  }
  .lite.x {
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
  }
  .lite:focus-visible,
  .nav:focus-visible,
  footer button:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 2px;
  }
  .stage {
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.5rem;
    padding: 0 0.75rem;
    min-height: 0;
    pointer-events: none;
    touch-action: pan-y;
  }
  /* A PDF or a table scrolls both ways, so a sideways drag does not change file. */
  .stage.free {
    touch-action: auto;
  }
  .stage > * {
    pointer-events: auto;
  }
  .fit {
    display: grid;
    place-items: center;
    min-height: 0;
    height: 100%;
    pointer-events: none;
  }
  .fit > :global(*) {
    pointer-events: auto;
    animation: fade 200ms ease-out both;
  }
  .fit :global(img),
  .fit :global(.player) {
    max-width: 100%;
    max-height: calc(100svh - 11rem);
    border-radius: 12px;
  }
  .fit :global(.player) {
    width: min(100%, calc((100svh - 11rem) * 1.6));
  }
  .fit :global(.player.sound) {
    width: min(100%, 32rem);
  }
  .fit :global(.pdf) {
    height: calc(100svh - 10rem);
  }
  .wait {
    position: relative;
    overflow: hidden;
    display: grid;
    justify-items: center;
    gap: 0.35rem;
    width: min(100%, 26rem);
    padding: 2.5rem 1.5rem;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.07);
    text-align: center;
  }
  .chip {
    font-style: normal;
    font-size: 10.5px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.02em;
    color: rgba(255, 255, 255, 0.75);
  }
  .wait b {
    max-width: 100%;
    font-size: 17px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .wait small {
    font-size: 13.5px;
    color: rgba(255, 255, 255, 0.6);
    margin-bottom: 0.9rem;
  }
  .prog {
    position: absolute;
    left: 0;
    bottom: 0;
    width: 100%;
    height: 3px;
    background: var(--t-blue);
    transform-origin: 0 50%;
    transform: scaleX(var(--p));
    transition: transform 120ms linear;
  }
  .nav {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.1);
    display: grid;
    place-items: center;
    transition: background-color 150ms;
  }
  .one .nav {
    visibility: hidden;
  }
  .chev {
    width: 9px;
    height: 9px;
    border: solid #fff;
    border-width: 2px 2px 0 0;
    transform: translateX(-2px) rotate(45deg);
  }
  .chev.l {
    transform: translateX(2px) rotate(-135deg);
  }
  footer {
    display: flex;
    justify-content: safe center;
    gap: 0.5rem;
    min-height: 1.25rem;
    padding: 0.9rem;
    overflow-x: auto;
  }
  footer button {
    flex: none;
    width: 52px;
    height: 52px;
    border-radius: 10px;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.1);
    opacity: 0.5;
    transition:
      opacity 150ms,
      transform 200ms var(--t-move);
  }
  footer button.on {
    opacity: 1;
    box-shadow: 0 0 0 2px #fff;
    transform: scale(1.08);
  }
  footer img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .closing .veil,
  .closing header,
  .closing footer,
  .closing .nav {
    animation: none;
    opacity: 0;
    transition: opacity 200ms;
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  @media (max-width: 640px) {
    .stage {
      grid-template-columns: minmax(0, 1fr);
      padding: 0 0.5rem;
    }
    .nav {
      display: none;
    }
  }
  @media (hover: hover) {
    .nav:hover,
    .lite.x:hover {
      background: rgba(255, 255, 255, 0.2);
    }
    footer button:hover {
      opacity: 0.85;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .fit > :global(*),
    .veil,
    header,
    footer,
    .nav {
      animation: none;
    }
  }
</style>
