<script lang="ts">
  // The grid of feature squares under the send sheet. Each tile shows its
  // feature working, in a small picture built from the real components.

  import { FORMS_ANNOUNCED, PORTALS_ANNOUNCED } from "$lib/config/launch";
  import { PLANS } from "$lib/config/plans";
  import type { Locale } from "$lib/i18n/locale";
  import { homeV3Messages } from "$lib/i18n/messages/homeV3";
  import { hrefFor } from "$lib/i18n/paths";
  import Button from "../Button.svelte";
  import ProBadge from "../ProBadge.svelte";
  import ProgressLine from "../ProgressLine.svelte";
  import Tick from "../Tick.svelte";

  let { locale = "en" }: { locale?: Locale } = $props();
  const t = $derived(homeV3Messages[locale]);
  const fromPrice = PLANS.find((p) => p.id === "pro")?.price?.monthly ?? 9;

  const NAMES = ["Annual accounts 2025.pdf", "Site survey photos.zip", "Board pack November.pptx", "Walkthrough.mov"];
  const GLYPH = "x9Kq2ZfL0aRw8tYv4mPd7sJc3hNb6eUg5";
  const junk = (s: string, k: number) =>
    [...s].map((c, i) => (c === " " ? " " : GLYPH[(i * 7 + k * 13 + s.length) % GLYPH.length])).join("");

  let seen = $state(false);
  let lines = $state([...NAMES]);
  let locked = $state(false);
  let secs = $state(3 * 86400 - 19);
  let typed = $state(8);
  let sent = $state(0.4);
  let held = $state(false);
  let answer = $state(1);

  const pad = (n: number) => String(n).padStart(2, "0");
  const countdown = $derived.by(() => {
    const r = secs % 86400;
    return `${Math.floor(secs / 86400)}d ${pad(Math.floor(r / 3600))}:${pad(Math.floor((r % 3600) / 60))}:${pad(r % 60)}`;
  });

  function watch(node: HTMLElement) {
    if (typeof IntersectionObserver === "undefined") {
      seen = true;
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          seen = true;
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(node);
    return () => io.disconnect();
  }

  $effect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      seen = true;
      return;
    }
    let paused = false;
    let wasHeld = false;
    const timers = [
      setInterval(() => {
        const to = !locked;
        let n = 0;
        const id = setInterval(() => {
          n++;
          lines = NAMES.map((name) => {
            const cut = Math.round((n / 14) * name.length);
            return to ? junk(name, n).slice(0, cut) + name.slice(cut) : name.slice(0, cut) + junk(name, 14).slice(cut);
          });
          if (n >= 14) {
            clearInterval(id);
            locked = to;
          }
        }, 38);
      }, 3200),
      setInterval(() => (secs = secs > 0 ? secs - 1 : 3 * 86400), 1000),
      setInterval(() => (typed = typed >= 14 ? 0 : typed + 1), 260),
      setInterval(() => {
        if (paused) return;
        sent += 0.012;
        if (!wasHeld && sent > 0.55) {
          wasHeld = true;
          paused = true;
          held = true;
          setTimeout(() => {
            paused = false;
            held = false;
          }, 2000);
        }
        if (sent >= 1.08) {
          sent = 0.04;
          wasHeld = false;
        }
      }, 100),
      setInterval(() => (answer = (answer + 1) % 3), 1500),
    ];
    return () => timers.forEach(clearInterval);
  });
</script>

<section class="feat">
  <h2>{t.gridTitle} <em>{t.gridTitleRest}</em></h2>
  <div class="bento" class:seen {@attach watch}>
    <article class="tile blue xl" style="--i:0">
      <div class="viz"><div class="scr">{#each lines as line, i (i)}<span>{line}</span>{/each}</div></div>
      {#key locked}<span class="where t-in">{locked ? t.onServers : t.onScreen}</span>{/key}
      <b>{t.tiles.locked.title}</b>
      <p>{t.tiles.locked.body}</p>
    </article>
    <article class="tile" style="--i:1">
      <div class="viz"><span class="cdn">{countdown}</span></div>
      <b>{t.tiles.gone.title}</b>
      <p>{t.tiles.gone.body}</p>
    </article>
    <article class="tile" style="--i:2">
      <div class="viz"><div class="pwbox"><span>{"•".repeat(Math.min(typed, 10))}</span><i></i></div></div>
      <b>{t.tiles.password.title}</b>
      <p>{t.tiles.password.body}</p>
    </article>
    <article class="tile wide" style="--i:3">
      <div class="viz">
        <div class="mini">
          <div class="mrow"><span>Site survey photos.zip</span><span>{Math.floor(Math.min(1, sent) * 100)}%</span></div>
          <ProgressLine value={sent} state={held ? "held" : "moving"} label="Site survey photos.zip" />
          {#key held}<small class="t-in" class:held>{held ? t.dropped : sent >= 1 ? t.sent : "38 MB/s"}</small>{/key}
        </div>
      </div>
      <b>{t.tiles.survives.title}</b>
      <p>{t.tiles.survives.body}</p>
    </article>
    {#if PORTALS_ANNOUNCED}
      <article class="tile wide" style="--i:4">
        <span class="badge"><ProBadge /></span>
        <div class="viz"><div class="slot"><i>PDF</i><i>JPG</i><i>ZIP</i></div></div>
        <b>{t.tiles.portals.title}</b>
        <p>{t.tiles.portals.body}</p>
      </article>
    {/if}
    {#if FORMS_ANNOUNCED}
      <article class="tile" style="--i:5">
        <span class="badge"><ProBadge /></span>
        <div class="viz">
          <div class="fq" inert>
            <span class="q"></span>
            <Tick checked={answer === 1}>{t.yes}</Tick>
            <Tick checked={answer === 2}>{t.no}</Tick>
          </div>
        </div>
        <b>{t.tiles.forms.title}</b>
        <p>{t.tiles.forms.body}</p>
      </article>
    {/if}
    <article class="tile" style="--i:6">
      <div class="viz"><span class="oss">AGPL-3.0</span></div>
      <b>{t.tiles.open.title}</b>
      <p>{t.tiles.open.body}</p>
    </article>
    <article class="tile wide" style="--i:7">
      <div class="viz">
        <div class="anat"><span class="a1">tessil.app/d/k3Rw9t2m</span><span class="a2">#Yx2vQ8fLr0aZ</span></div>
      </div>
      <b>{t.tiles.key.title}</b>
      <p>{t.tiles.key.body}</p>
    </article>
    {#if PORTALS_ANNOUNCED}
      <article class="tile ink wide" style="--i:8">
        <div class="price"><ProBadge size="lg" /><span class="eur"><small>{t.tiles.plan.from}</small>€{fromPrice}<small>{t.tiles.plan.perMonth}</small></span></div>
        <b>{t.tiles.plan.title}</b>
        <p>{t.tiles.plan.body}</p>
        <Button kind="primary" href={hrefFor("/pricing", locale)}>{t.tiles.plan.cta}</Button>
      </article>
    {/if}
  </div>
</section>

<style>
  .feat {
    display: grid;
    gap: 1.75rem;
    padding-block: 4.5rem 3rem;
    color: var(--t-ink);
  }
  h2 {
    font-size: clamp(1.7rem, 3.6vw, 2.9rem);
    font-weight: 480;
    letter-spacing: -0.04em;
    line-height: 1.04;
    text-wrap: balance;
  }
  h2 em {
    font-style: normal;
    color: var(--t-ink-3);
  }
  .bento {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }
  .tile {
    position: relative;
    aspect-ratio: 1;
    min-width: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 3px;
    padding: 18px;
    border-radius: 22px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair);
    opacity: 0;
    transform: translateY(16px) scale(0.985);
    transition:
      opacity 0.45s,
      transform 0.55s var(--t-appear);
    transition-delay: calc(var(--i) * 50ms);
  }
  .seen .tile {
    opacity: 1;
    transform: none;
  }
  .wide {
    grid-column: span 2;
    aspect-ratio: 2.042 / 1;
  }
  .xl {
    grid-column: span 2;
    grid-row: span 2;
  }
  .tile b {
    font-size: 17px;
    font-weight: 560;
    letter-spacing: -0.02em;
    line-height: 1.15;
  }
  .xl b {
    font-size: 24px;
  }
  .tile p {
    font-size: 13px;
    color: var(--t-ink-2);
    max-width: 32ch;
  }
  .blue {
    background: #1b4dff;
    color: #fff;
    box-shadow: none;
  }
  .blue p {
    color: rgba(255, 255, 255, 0.8);
  }
  .ink {
    background: var(--t-strong);
    color: var(--t-on-strong);
    box-shadow: none;
    align-items: flex-start;
  }
  .ink p {
    color: color-mix(in srgb, var(--t-on-strong) 70%, transparent);
    margin-bottom: 10px;
  }
  .viz {
    position: absolute;
    inset: 18px 18px 84px;
    display: grid;
    place-items: center;
    transition: transform 0.25s var(--t-move);
  }
  .xl .viz {
    inset: 26px 26px 150px;
    place-items: center start;
  }
  @media (hover: hover) {
    .tile:hover .viz {
      transform: scale(1.04);
    }
  }
  .badge {
    position: absolute;
    top: 14px;
    right: 14px;
    z-index: 1;
  }
  .scr {
    display: grid;
    gap: 6px;
    font-size: clamp(17px, 2.1vw, 25px);
    font-weight: 520;
    letter-spacing: -0.02em;
    white-space: nowrap;
  }
  .where {
    align-self: flex-start;
    margin-bottom: 10px;
    height: 22px;
    padding: 0 8px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.18);
    font-size: 12px;
    font-weight: 520;
    display: inline-grid;
    place-items: center;
  }
  .cdn {
    font-size: clamp(22px, 2.6vw, 32px);
    font-weight: 480;
    letter-spacing: -0.03em;
    font-variant-numeric: tabular-nums;
  }
  .pwbox {
    width: 86%;
    min-height: 32px;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 10px;
    border-radius: 9px;
    box-shadow: inset 0 0 0 1px var(--t-hair-2);
  }
  .pwbox span {
    font-size: 18px;
    letter-spacing: 3px;
    line-height: 1;
  }
  .pwbox i {
    width: 1.5px;
    height: 16px;
    background: var(--t-blue);
    animation: caret 1s steps(2) infinite;
  }
  @keyframes caret {
    50% {
      opacity: 0;
    }
  }
  .mini {
    width: min(26rem, 92%);
    display: grid;
    gap: 7px;
  }
  .mrow {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 14px;
    font-weight: 520;
    font-variant-numeric: tabular-nums;
  }
  .mini small {
    font-size: 12px;
    color: var(--t-ink-2);
    min-height: 1.4em;
  }
  .mini small.held {
    color: var(--t-ink);
  }
  .slot {
    width: 12rem;
    height: 5.5rem;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 8px;
    padding-bottom: 10px;
    border: 1.5px solid var(--t-hair-2);
    border-top: 0;
    border-radius: 0 0 12px 12px;
  }
  .slot i {
    font-style: normal;
    display: grid;
    place-items: center;
    width: 44px;
    height: 30px;
    border-radius: 7px;
    background: var(--t-sink);
    font-size: 9px;
    font-weight: 600;
    color: var(--t-ink-2);
    animation: fall 4.2s var(--t-move) infinite;
  }
  .slot i:nth-child(2) {
    animation-delay: 0.35s;
  }
  .slot i:nth-child(3) {
    animation-delay: 0.7s;
  }
  @keyframes fall {
    0% {
      transform: translateY(-64px);
      opacity: 0;
    }
    14%,
    78% {
      transform: none;
      opacity: 1;
    }
    90%,
    100% {
      transform: none;
      opacity: 0;
    }
  }
  .fq {
    display: grid;
    gap: 9px;
    width: 78%;
  }
  .fq .q {
    height: 9px;
    width: 80%;
    border-radius: 3px;
    background: var(--t-sink);
  }
  .oss {
    font-size: clamp(20px, 2.4vw, 28px);
    font-weight: 480;
    letter-spacing: -0.03em;
    color: var(--t-ink-3);
  }
  .anat {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    font-size: clamp(14px, 1.6vw, 18px);
    font-variant-numeric: tabular-nums;
  }
  .a1 {
    color: var(--t-ink-3);
  }
  .a2 {
    font-weight: 560;
    border-bottom: 2px solid var(--t-blue);
  }
  .price {
    position: absolute;
    top: 18px;
    left: 18px;
    right: 18px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }
  .eur {
    display: flex;
    align-items: baseline;
    gap: 6px;
    font-size: clamp(34px, 4.4vw, 54px);
    font-weight: 480;
    letter-spacing: -0.04em;
    line-height: 0.9;
    font-variant-numeric: tabular-nums;
  }
  .eur small {
    font-size: 13px;
    font-weight: 400;
    letter-spacing: 0;
    opacity: 0.7;
  }
  @media (max-width: 760px) {
    .bento {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .wide {
      aspect-ratio: 2 / 1.15;
    }
    .xl {
      aspect-ratio: 1 / 1.05;
    }
    .tile:not(.wide, .xl) p {
      display: none;
    }
    .viz {
      inset: 14px 14px 46px;
    }
    .wide .viz {
      inset: 14px 14px 84px;
    }
    .xl .viz {
      inset: 20px 20px 150px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .tile {
      opacity: 1;
      transform: none;
    }
    .slot i,
    .pwbox i {
      animation: none;
    }
  }
</style>
