<script lang="ts">
  // The grid of feature squares under the send sheet. Each tile shows its
  // feature working, in a small picture built from the real components.

  import { FORMS_ANNOUNCED, PORTALS_ANNOUNCED } from "$lib/config/launch";
  import { PLANS } from "$lib/config/plans";
  import type { Locale } from "$lib/i18n/locale";
  import { homeV3Messages } from "$lib/i18n/messages/homeV3";
  import { hrefFor } from "$lib/i18n/paths";
  import Button from "../Button.svelte";
  import FileGroup from "../FileGroup.svelte";
  import FileRow from "../FileRow.svelte";
  import ProBadge from "../ProBadge.svelte";
  import ProgressLine from "../ProgressLine.svelte";
  import Tick from "../Tick.svelte";

  let { locale = "en" }: { locale?: Locale } = $props();
  const t = $derived(homeV3Messages[locale]);
  const fromPrice = PLANS.find((p) => p.id === "pro")?.price?.monthly ?? 9;

  const GLYPH = "x9Kq2ZfL0aRw8tYv4mPd7sJc3hNb6eUg5ABCDEFHJ";
  const junk = (k: number) => Array.from({ length: 24 }, (_, i) => GLYPH[(i * 7 + k * 13) % GLYPH.length]).join("");

  let seen = $state(false);
  // What the servers hold of the three files: names that keep scrambling.
  let held3 = $state([junk(1), junk(5), junk(9)]);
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
        held3 = held3.map((name) => {
          const chars = [...name];
          for (let i = 0; i < 3; i++) {
            chars[Math.floor(Math.random() * chars.length)] = GLYPH[Math.floor(Math.random() * GLYPH.length)];
          }
          return chars.join("");
        });
      }, 130),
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
      <div class="viz pair" aria-hidden="true">
        <div class="card back">
          <span class="cap">{t.onServers}</span>
          {#each held3 as name, i (i)}<div class="hrow"><i></i><span><b>{name}</b><em></em></span></div>{/each}
        </div>
        <div class="card front" inert>
          <span class="cap">{t.onScreen}</span>
          <FileGroup>
            {#each t.demo.files as f (f.name)}<FileRow name={f.name} meta={f.size} />{/each}
          </FileGroup>
        </div>
      </div>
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
      <article class="tile wide two" style="--i:4">
        <div class="both" aria-hidden="true" inert>
          <div class="card front">
            <span class="cap"><strong>{t.demo.both.title}</strong><span class="st">{t.demo.both.open}</span></span>
            <FileGroup>
              {#each t.demo.both.mine as f (f.name)}<FileRow name={f.name} meta={f.size} />{/each}
              <div class="added"><FileRow name={t.demo.both.added.name} meta={t.demo.both.added.meta} /></div>
            </FileGroup>
          </div>
        </div>
        <b>{t.tiles.twoWay.title}</b>
        <p>{t.tiles.twoWay.body}</p>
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
    background: radial-gradient(120% 90% at 15% 0%, #3f6aff 0%, #1b4dff 52%, #153ee0 100%);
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
  /* Cards built from the real file rows, layered and running off the tile. */
  .card {
    position: absolute;
    border-radius: 14px;
    color: var(--t-ink);
    transition: transform 0.35s var(--t-move);
  }
  .card .cap {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 34px;
    padding: 0 12px;
    font-size: 12.5px;
    font-weight: 520;
    white-space: nowrap;
  }
  .front {
    padding: 0 6px 6px;
    background: var(--t-panel);
  }
  .front .cap {
    padding: 0 6px;
    color: var(--t-ink-2);
  }
  .pair {
    display: block;
  }
  @media (min-width: 1100px) {
    .pair {
      zoom: 1.22;
    }
  }
  .pair .front {
    left: 0;
    top: 0;
    width: min(21rem, 70%);
    box-shadow:
      0 1px 1px rgba(8, 20, 90, 0.2),
      0 14px 22px -8px rgba(8, 20, 90, 0.35),
      0 36px 56px -20px rgba(8, 20, 90, 0.5);
  }
  .pair .back {
    left: 40%;
    top: 21%;
    width: 80%;
    background: rgba(255, 255, 255, 0.1);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22);
    color: #fff;
  }
  .back .cap {
    justify-content: flex-end;
    padding-right: 28%;
    color: rgba(255, 255, 255, 0.92);
  }
  .hrow {
    display: flex;
    align-items: center;
    gap: 11px;
    height: 46px;
    padding: 0 12px;
    border-top: 1px solid rgba(255, 255, 255, 0.16);
  }
  .hrow i {
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 7px;
    background: rgba(255, 255, 255, 0.16);
  }
  .hrow span {
    display: grid;
    gap: 5px;
    min-width: 0;
  }
  .hrow b {
    font-size: 13.5px;
    font-weight: 520;
    letter-spacing: 0.01em;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .hrow em {
    width: 48px;
    height: 5px;
    border-radius: 3px;
    background: rgba(255, 255, 255, 0.3);
  }
  .both {
    position: absolute;
    inset: 0;
  }
  .both .front {
    left: 47%;
    top: 20px;
    width: 30rem;
    box-shadow:
      inset 0 0 0 1px var(--t-hair),
      0 1px 1px rgba(19, 20, 22, 0.05),
      0 10px 18px -6px rgba(19, 20, 22, 0.1),
      0 30px 48px -18px rgba(19, 20, 22, 0.22);
  }
  .both .cap strong {
    font-size: 13.5px;
    font-weight: 560;
    color: var(--t-ink);
  }
  .st {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .st::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 1.5px;
    background: var(--t-green-mark);
  }
  /* A file someone else adds slides into the list, again and again. */
  .added {
    overflow: hidden;
    background: color-mix(in srgb, var(--t-blue) 5%, transparent);
    animation: added 7s var(--t-move) infinite;
  }
  .added :global(.frow) {
    border-radius: 0 0 9px 9px;
  }
  @keyframes added {
    0%,
    10% {
      max-height: 0;
      opacity: 0;
    }
    18%,
    90% {
      max-height: 60px;
      opacity: 1;
    }
    100% {
      max-height: 0;
      opacity: 0;
    }
  }
  @media (hover: hover) {
    .tile:hover .pair,
    .tile:hover .both {
      transform: none;
    }
    .tile:hover .front {
      transform: translate(-3px, -5px);
    }
    .tile:hover .back {
      transform: translate(7px, 5px);
    }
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
    .two b,
    .two p {
      max-width: 46%;
    }
    .both .front {
      left: 51%;
      top: 14px;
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
    .added,
    .pwbox i {
      animation: none;
    }
    .card {
      transition: none;
    }
  }
</style>
