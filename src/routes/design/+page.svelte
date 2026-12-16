<script lang="ts">
  // The design language as a wall of plates, not a manual. Rules:
  // docs/design/design-language-v3.md.

  import { page } from "$app/state";
  import Mark from "$lib/components/brand/Mark.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import SiteFooter from "$lib/components/SiteFooter.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import { localeFromPath } from "$lib/i18n/locale";
  import { designMessages } from "$lib/i18n/messages/design";

  const locale = $derived(localeFromPath(page.url.pathname));
  const t = $derived(designMessages[locale]);

  const MOODS = ["idle", "drag", "sending", "sent", "shut", "trouble", "gone"] as const;
  let mood = $state(0);

  // Shares of a typical screen, by eye.
  const BANDS = [
    { key: "paper", hex: "#f4f4f0", share: 46, dark: false },
    { key: "panel", hex: "#ffffff", share: 24, dark: false },
    { key: "ink", hex: "#131416", share: 15, dark: true },
    { key: "blue", hex: "#1b4dff", share: 7, dark: true },
  ] as const;
  const SIGNALS = [
    { key: "green", hex: "#12a866", dark: false },
    { key: "amber", hex: "#f2a100", dark: false },
    { key: "red", hex: "#e5403a", dark: true },
  ] as const;

  let copied = $state<string | null>(null);
  async function copy(hex: string) {
    try {
      await navigator.clipboard.writeText(hex);
      copied = hex;
      setTimeout(() => (copied = copied === hex ? null : copied), 1400);
    } catch {
      // Clipboard refused; the value is on the page.
    }
  }

  // The big eyes look at the pointer; the type takes its weight from it.
  let root = $state<HTMLElement | null>(null);
  let face = $state<HTMLElement | null>(null);
  let specimen = $state<HTMLElement | null>(null);
  $effect(() => {
    if (!root || !face) return;
    if (!matchMedia("(hover: hover)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = root;
    const eyes = face;
    let queued = false;
    const move = (e: PointerEvent) => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const r = eyes.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        const reach = Math.min(1, d / 420);
        el.style.setProperty("--lx", `${((dx / d) * reach).toFixed(3)}`);
        el.style.setProperty("--ly", `${((dy / d) * reach).toFixed(3)}`);
        if (specimen) {
          const s = specimen.getBoundingClientRect();
          const at = Math.max(0, Math.min(1, (e.clientX - s.left) / s.width));
          specimen.style.setProperty("--w", String(Math.round(260 + at * 520)));
        }
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  });

  // The sheet's own edge, drawn the same way, only larger. Faster while pointed at,
  // as it is while sending.
  let hem = $state<SVGSVGElement | null>(null);
  let hemPath = $state<SVGPathElement | null>(null);
  let fast = $state(false);
  $effect(() => {
    if (!hem || !hemPath) return;
    const svg = hem;
    const line = hemPath;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let phase = 0;
    let amp = 13;
    let last = performance.now();
    let raf = 0;
    const draw = (now: number) => {
      const dt = calm ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      amp += ((fast ? 19 : 13) - amp) * Math.min(1, dt * 5 || 1);
      phase += dt * (fast ? 9 : 2.6);
      const w = svg.clientWidth || 1;
      const h = svg.clientHeight || 48;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      let d = `M0 0H${w}`;
      for (let x = w; x >= 0; x -= 4) {
        d += `L${x} ${(h - amp - 2 + amp * Math.sin((x / w) * Math.PI * 7 + phase)).toFixed(2)}`;
      }
      // The steps of 4 can stop short of the left side.
      d += `L0 ${(h - amp - 2 + amp * Math.sin(phase)).toFixed(2)}`;
      line.setAttribute("d", `${d}Z`);
      if (!calm) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  });
</script>

<Seo title={t.seoTitle} description={t.description} path="/design" />

<div class="dz" bind:this={root}>
  <div class="wrap">
    <header class="top">
      <p class="kicker">{t.kicker}</p>
      <button type="button" class="face {MOODS[mood]}" bind:this={face} onclick={() => (mood = (mood + 1) % MOODS.length)} aria-label={t.poke}>
        <i></i><i></i>
      </button>
      <h1>{t.title} <em>{t.titleRest}</em></h1>
      <p class="lead">{t.lead}</p>
      <p class="poke" aria-hidden="true">
        {#key mood}<span class="t-in">{mood === 0 ? t.poke : t.faces.moods[MOODS[mood]]}</span>{/key}
      </p>
    </header>

    <div class="wall">
      <button type="button" class="plate blue" style="--i:0" onclick={() => copy("#1b4dff")} aria-label={t.blue.copy}>
        <span class="hex" aria-hidden="true">1b4dff</span>
        <span class="corner-shade" aria-hidden="true"><i></i></span>
        <span class="corner" aria-hidden="true"></span>
        <span class="cap"><b>01</b><strong>{t.blue.name}</strong><span>{copied === "#1b4dff" ? t.copied : t.blue.line}</span></span>
      </button>

      <article class="plate colour" style="--i:1">
        <div class="bands">
          {#each BANDS as b (b.key)}
            <button type="button" class:dark={b.dark} style:background={b.hex} style:flex-grow={b.share} onclick={() => copy(b.hex)}>
              <span>{t.colour.names[b.key]}</span><code>{copied === b.hex ? t.copied : b.hex}</code>
            </button>
          {/each}
          <div class="signals">
            {#each SIGNALS as s (s.key)}
              <button type="button" class:dark={s.dark} style:background={s.hex} onclick={() => copy(s.hex)}>
                <span>{copied === s.hex ? t.copied : t.colour.names[s.key]}</span>
              </button>
            {/each}
          </div>
        </div>
        <p class="cap"><b>02</b><strong>{t.colour.name}</strong><span>{t.colour.line}</span></p>
      </article>

      <article class="plate type" style="--i:2">
        <p class="specimen" bind:this={specimen}>{t.type.sample}</p>
        <p class="glyphs" aria-hidden="true"><span>Aa</span><span>Gg</span><span>Rr</span><span>&amp;</span><span>0123456789</span></p>
        <p class="cap"><b>03</b><strong>{t.type.name}</strong><span>{t.type.line}</span></p>
      </article>

      <article class="plate faces" style="--i:3">
        <ul>
          {#each MOODS as m (m)}
            <li><span class="mini {m}"><i></i><i></i></span><small>{t.faces.moods[m]}</small></li>
          {/each}
        </ul>
        <p class="cap"><b>04</b><strong>{t.faces.name}</strong><span>{t.faces.line}</span></p>
      </article>

      <article class="plate edge" style="--i:4" onpointerenter={() => (fast = true)} onpointerleave={() => (fast = false)}>
        <div class="paper" aria-hidden="true">
          <svg bind:this={hem} preserveAspectRatio="none"><path bind:this={hemPath} /></svg>
        </div>
        <p class="cap"><b>05</b><strong>{t.edge.name}</strong><span>{t.edge.line}</span></p>
      </article>

      <article class="plate one" style="--i:5">
        <div class="field" aria-hidden="true">
          {#each Array(15) as _, n (n)}<i style:--n={n}></i>{/each}
        </div>
        <div class="main"><Button kind="primary" size="lg">{t.one.button}</Button></div>
        <p class="cap"><b>06</b><strong>{t.one.name}</strong><span>{t.one.line}</span></p>
      </article>

      <article class="plate words" style="--i:6">
        <ul>
          {#each t.words.pairs as pair (pair.us)}
            <li><s>{pair.not}</s><span>{pair.us}</span></li>
          {/each}
        </ul>
        <p class="cap"><b>07</b><strong>{t.words.name}</strong><span>{t.words.line}</span></p>
      </article>

      <a class="plate mark" style="--i:7" href="https://github.com/tessil-app/tessil-web/tree/main/src/lib/components/v3">
        <span class="grid" aria-hidden="true"></span>
        <Mark size={220} class="logo" />
        <span class="cap"><b>08</b><strong>{t.mark.name}</strong><span>{t.mark.line}</span></span>
        <span class="go">{t.source} <u>{t.sourceLink}</u></span>
      </a>
    </div>

    <div class="footer"><SiteFooter current="design" /></div>
  </div>
</div>

<style>
  .dz {
    --lx: 0;
    --ly: 0;
    overflow-x: clip;
    background: var(--t-paper);
    color: var(--t-ink);
    font-size: 16px;
    line-height: 1.45;
  }
  .wrap {
    max-width: 76rem;
    margin-inline: auto;
    padding: 0 max(16px, env(safe-area-inset-right, 0px)) 3rem max(16px, env(safe-area-inset-left, 0px));
  }

  /* The opening: the page is the sheet. */
  .top {
    display: grid;
    justify-items: center;
    gap: 1.2rem;
    padding-block: clamp(2.5rem, 8vw, 6rem) clamp(3rem, 8vw, 6rem);
    text-align: center;
  }
  .top > * {
    animation: rise 0.6s var(--t-appear) both;
  }
  .top > :nth-child(2) {
    animation-delay: 0.06s;
  }
  .top > :nth-child(3) {
    animation-delay: 0.12s;
  }
  .top > :nth-child(4) {
    animation-delay: 0.18s;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
  }
  .kicker {
    font-size: 14px;
    font-weight: 520;
    color: color-mix(in srgb, var(--t-ink) 70%, var(--t-paper));
  }
  h1 {
    font-size: clamp(3rem, 10.5vw, 9.5rem);
    font-weight: 540;
    letter-spacing: -0.055em;
    line-height: 0.92;
    text-wrap: balance;
  }
  h1 em {
    font-style: normal;
    color: var(--t-blue);
  }
  .lead {
    max-width: 30rem;
    font-size: clamp(17px, 1.7vw, 20px);
    color: color-mix(in srgb, var(--t-ink) 76%, var(--t-paper));
    text-wrap: balance;
  }
  .poke {
    min-height: 1.4em;
    font-size: 14px;
    color: color-mix(in srgb, var(--t-ink) 62%, var(--t-paper));
  }

  /* Eyes, large and small. --e is one eye's width. */
  .face,
  .mini {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: calc(var(--e) * 0.9);
    height: calc(var(--e) * 1.9);
  }
  .face {
    --e: clamp(34px, 5.2vw, 68px);
    margin-bottom: 0.4rem;
    padding: 0 var(--e);
    border: 0;
    border-radius: 24px;
    background: none;
    cursor: pointer;
    transform: translate(calc(var(--lx) * var(--e) * 0.5), calc(var(--ly) * var(--e) * 0.4));
    transition: transform 0.25s var(--t-move);
  }
  .face:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 4px;
  }
  .mini {
    --e: 15px;
  }
  .face i,
  .mini i {
    width: var(--e);
    height: calc(var(--e) * 1.46);
    border-radius: 50%;
    background: var(--t-ink);
    transition:
      height 0.18s var(--t-move),
      width 0.18s var(--t-move),
      border-radius 0.18s,
      transform 0.18s var(--t-move),
      opacity 0.18s;
  }
  .face.idle i,
  .mini.idle i {
    animation: blink 4.3s infinite;
  }
  @keyframes blink {
    0%,
    96%,
    100% {
      transform: scaleY(1);
    }
    98% {
      transform: scaleY(0.1);
    }
  }
  .drag i {
    height: calc(var(--e) * 1.8) !important;
  }
  .sending i {
    transform: translateX(calc(var(--e) * 0.35));
  }
  .face.sent i,
  .mini.sent i {
    width: calc(var(--e) * 1.15);
    height: calc(var(--e) * 0.7);
    background: none;
    border: solid var(--t-ink);
    border-width: calc(var(--e) * 0.23) 0 0;
    border-radius: 50% 50% 0 0 / 100% 100% 0 0;
  }
  .face.shut i,
  .mini.shut i {
    width: calc(var(--e) * 1.15);
    height: calc(var(--e) * 0.23);
    border-radius: 99px;
  }
  .face.trouble i,
  .mini.trouble i {
    height: calc(var(--e) * 1.08);
  }
  .trouble i:first-child {
    transform: rotate(-22deg);
  }
  .trouble i:last-child {
    transform: rotate(22deg);
  }
  .gone i {
    opacity: 0.28;
  }

  /* The wall. */
  .wall {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 14px;
  }
  .plate {
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    min-height: 27rem;
    padding: 1.6rem;
    border: 0;
    border-radius: 28px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair);
    font: inherit;
    text-align: left;
    color: var(--t-ink);
  }
  .plate:focus-visible,
  .bands button:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 3px;
  }
  .cap {
    position: relative;
    z-index: 1;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 0 12px;
    max-width: 27rem;
    font-size: 15px;
  }
  .cap b {
    grid-row: span 2;
    padding-top: 3px;
    font-size: 13px;
    font-weight: 520;
    font-variant-numeric: tabular-nums;
    opacity: 0.6;
  }
  .cap strong {
    font-size: 19px;
    font-weight: 560;
    letter-spacing: -0.02em;
  }
  .cap span {
    opacity: 0.78;
    text-wrap: pretty;
  }

  /* 01 Blue. */
  .blue {
    grid-column: span 7;
    min-height: 34rem;
    background:
      radial-gradient(120% 90% at 0% 0%, rgba(255, 255, 255, 0.26), rgba(255, 255, 255, 0) 55%),
      linear-gradient(160deg, #2a5aff, #1b4dff 45%, #1238d6);
    box-shadow: none;
    border-top-right-radius: 0;
    color: #fff;
    cursor: pointer;
  }
  .hex {
    position: absolute;
    left: 1.2rem;
    top: 0.2rem;
    font-size: clamp(5rem, 13.5vw, 12.5rem);
    font-weight: 560;
    letter-spacing: -0.06em;
    line-height: 1;
    color: rgba(255, 255, 255, 0.16);
    font-variant-numeric: tabular-nums;
  }
  .corner,
  .corner-shade {
    --c: clamp(110px, 17vw, 210px);
    position: absolute;
    top: 0;
    right: 0;
    width: var(--c);
    height: var(--c);
  }
  /* Folded a little at rest, further on hover: the crease runs from the same corner. */
  .corner,
  .corner-shade,
  .blue::after {
    transform: scale(0.42);
    transform-origin: 100% 0;
    transition: transform 0.45s var(--t-move);
  }
  /* The paper shows where the corner has been folded away. */
  .blue::after {
    content: "";
    position: absolute;
    top: 0;
    right: 0;
    width: clamp(110px, 17vw, 210px);
    height: clamp(110px, 17vw, 210px);
    background: var(--t-paper);
    clip-path: polygon(0 0, 100% 0, 100% 100%);
  }
  .corner {
    z-index: 1;
    border-bottom-left-radius: 14px;
    background: linear-gradient(225deg, #dfe6ff 50%, #b9c8ff 60%, #8ea6ff 80%, #7d98ff 100%);
    clip-path: polygon(0 0, 100% 100%, 0 100%);
  }
  .corner-shade {
    filter: blur(14px);
    opacity: 0.5;
  }
  .corner-shade i {
    position: absolute;
    inset: 10% 8% -8% -10%;
    background: #0a2390;
    clip-path: polygon(0 0, 100% 100%, 0 100%);
  }

  /* 02 Colour. */
  .colour {
    grid-column: span 5;
    min-height: 34rem;
    gap: 1.4rem;
  }
  .bands {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid var(--t-hair-2);
    border-radius: 16px;
  }
  .bands button {
    flex: 1 0 2.4rem;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    padding: 10px 14px;
    border: 0;
    font: inherit;
    font-size: 14px;
    font-weight: 520;
    color: var(--t-ink);
    cursor: pointer;
    transition: flex-basis 0.25s var(--t-move);
  }
  .bands button + button {
    box-shadow: inset 0 1px 0 var(--t-hair);
  }
  .bands button.dark {
    color: #fff;
    box-shadow: none;
  }
  .signals button {
    box-shadow: none !important;
  }
  .bands code {
    font: inherit;
    font-weight: 400;
    font-variant-numeric: tabular-nums;
    opacity: 0.8;
  }
  .signals {
    flex: 0 0 2.6rem;
    display: flex;
  }
  .signals button {
    flex: 1;
    align-items: center;
  }

  /* 03 Type. */
  .type {
    grid-column: 1 / -1;
    min-height: 0;
    gap: 1.2rem;
    padding-top: 2.4rem;
  }
  .specimen {
    --w: 540;
    font-size: clamp(2.6rem, 9.4vw, 8.6rem);
    font-variation-settings: "wght" var(--w);
    letter-spacing: -0.05em;
    line-height: 0.95;
    text-wrap: balance;
  }
  .glyphs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 28px;
    padding-block: 0.4rem 1.4rem;
    font-size: clamp(1.4rem, 3vw, 2.4rem);
    letter-spacing: -0.03em;
    color: color-mix(in srgb, var(--t-ink) 40%, var(--t-panel));
    font-variant-numeric: tabular-nums;
  }

  /* 04 Faces. */
  .faces {
    grid-column: span 7;
    gap: 2rem;
  }
  .faces ul {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    align-content: center;
    gap: 2.6rem 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .faces li {
    display: grid;
    justify-items: center;
    gap: 6px;
  }
  .faces .mini {
    --e: clamp(15px, 2.3vw, 27px);
  }
  .faces small {
    font-size: 13.5px;
    color: color-mix(in srgb, var(--t-ink) 74%, var(--t-panel));
  }

  /* 05 The edge. */
  .edge {
    grid-column: span 5;
    background: linear-gradient(var(--t-panel) 40%, var(--t-ink) 40%);
    color: #fff;
  }
  .paper {
    position: absolute;
    inset: 0 0 auto;
    height: 46%;
    background: var(--t-panel);
  }
  .paper svg {
    position: absolute;
    left: 0;
    top: calc(100% - 1px);
    display: block;
    width: 100%;
    height: 48px;
    fill: var(--t-panel);
  }

  /* 06 One main action. */
  .one {
    grid-column: span 5;
  }
  .field {
    position: absolute;
    inset: 1.6rem 1.6rem 8rem;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-auto-rows: 44px;
    align-content: start;
    gap: 12px;
  }
  .field i {
    border-radius: 11px;
    box-shadow: inset 0 0 0 1px var(--t-hair-2);
    opacity: calc(0.95 - var(--n) * 0.05);
  }
  .field i:nth-child(8) {
    visibility: hidden;
  }
  .main {
    position: absolute;
    inset: 1.6rem 1.6rem 8rem;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    grid-auto-rows: 44px;
    gap: 12px;
    pointer-events: none;
  }
  .main > :global(*) {
    grid-area: 3 / 2;
    width: 100%;
    pointer-events: auto;
    white-space: nowrap;
  }

  /* 07 Words. */
  .words {
    grid-column: span 7;
    gap: 2rem;
  }
  .words ul {
    flex: 1;
    display: grid;
    align-content: center;
    gap: 1.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .words li {
    display: grid;
    gap: 2px;
  }
  .words s {
    font-size: 15px;
    color: color-mix(in srgb, var(--t-ink) 62%, var(--t-panel));
    text-decoration-color: var(--t-red);
    font-variant-numeric: tabular-nums;
  }
  .words li span {
    font-size: clamp(1.4rem, 2.9vw, 2.3rem);
    font-weight: 540;
    letter-spacing: -0.035em;
    line-height: 1.08;
    text-wrap: balance;
  }

  /* 08 The mark. */
  .mark {
    grid-column: 1 / -1;
    min-height: 30rem;
    background: var(--t-paper);
    box-shadow: inset 0 0 0 1px var(--t-hair-2);
    text-decoration: none;
  }
  .grid {
    position: absolute;
    inset: 0;
    background:
      linear-gradient(var(--t-hair) 1px, transparent 1px) 0 0 / 44px 44px,
      linear-gradient(90deg, var(--t-hair) 1px, transparent 1px) 0 0 / 44px 44px;
    mask-image: radial-gradient(70% 80% at 72% 45%, #000, transparent);
  }
  .mark :global(.logo) {
    position: absolute;
    right: clamp(1.5rem, 14vw, 13rem);
    top: 50%;
    width: clamp(130px, 22vw, 250px);
    height: auto;
    translate: 0 -55%;
  }
  .go {
    position: relative;
    margin-top: 1.2rem;
    max-width: 27rem;
    font-size: 14.5px;
    color: color-mix(in srgb, var(--t-ink) 76%, var(--t-paper));
  }
  .go u {
    color: var(--t-ink);
    text-underline-offset: 3px;
  }

  .footer {
    padding-top: 3rem;
  }

  @media (hover: hover) {
    .blue:hover .corner,
    .blue:hover .corner-shade,
    .blue:hover::after {
      transform: scale(1);
    }
    .bands button:hover {
      flex-basis: 4.4rem;
    }
  }
  @media (max-width: 860px) {
    .plate {
      grid-column: 1 / -1;
      min-height: 22rem;
      padding: 1.25rem;
      border-radius: 22px;
    }
    .blue,
    .colour {
      min-height: 26rem;
    }
    .field,
    .main {
      inset: 1.25rem 1.25rem 7rem;
    }
    .field i:nth-child(n + 13) {
      display: none;
    }
    .mark :global(.logo) {
      top: 34%;
      right: 50%;
      translate: 50% -50%;
    }
    .mark {
      min-height: 26rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .top > *,
    .face i,
    .mini i {
      animation: none;
    }
    .face,
    .corner,
    .corner-shade,
    .blue::after,
    .bands button {
      transition: none;
    }
  }
</style>
