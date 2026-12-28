<script lang="ts">
  // The sheet of paper that holds a transfer or a form. It is the ghost:
  // eyes at the top, a folded corner, a bottom edge that keeps moving.

  import type { Snippet } from "svelte";

  interface Props {
    /** idle blinks, drag widens, sending looks aside, sent is glad,
        trouble is sad, shut closes the eyes, gone fades the whole sheet. */
    mood?: "idle" | "drag" | "sending" | "sent" | "trouble" | "shut" | "gone";
    /** The larger sizes, for a form people fill in. */
    roomy?: boolean;
    /** Beside the eyes: a title and a line under it. */
    title?: string;
    sub?: string;
    /** Far right of the top row: the percentage, or a word. */
    big?: Snippet;
    children: Snippet;
    /** A second sheet peeks out behind this one. For the homepage. */
    stacked?: boolean;
    class?: string;
  }
  let { mood = "idle", roomy = false, title, sub, big, children, stacked = false, class: className = "" }: Props = $props();

  // The eyes follow the pointer a little while the sheet is at rest.
  let eyes = $state<HTMLElement | null>(null);
  $effect(() => {
    if (!eyes) return;
    if (!matchMedia("(hover: hover)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = eyes;
    let raf = 0;
    const move = (e: PointerEvent) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 260);
        el.style.setProperty("--ex", `${((dx / d) * 5 * k).toFixed(1)}px`);
        el.style.setProperty("--ey", `${((dy / d) * 3.5 * k).toFixed(1)}px`);
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  });

  let hem = $state<SVGSVGElement | null>(null);
  let path = $state<SVGPathElement | null>(null);

  $effect(() => {
    if (!hem || !path) return;
    const svg = hem;
    const line = path;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let phase = 0;
    let amp = 5.5;
    let last = performance.now();
    let raf = 0;
    const draw = (now: number) => {
      const dt = calm ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      const want = mood === "sending" ? 8 : mood === "gone" ? 3 : 5.5;
      const speed = mood === "sending" ? 9 : mood === "gone" ? 1 : 2.6;
      amp += (want - amp) * Math.min(1, dt * 5 || 1);
      phase += dt * speed;
      const w = svg.clientWidth || 1;
      const h = svg.clientHeight || 22;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      let d = `M0 0H${w}`;
      for (let x = w; x >= 0; x -= 4) {
        d += `L${x} ${(h - amp - 2 + amp * Math.sin((x / w) * Math.PI * 11 + phase)).toFixed(2)}`;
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

<div class="sheet {mood} {className}" class:roomy class:stacked>
  <div class="body">
    <div class="face">
      <span class="eyes" bind:this={eyes} aria-hidden="true"><i></i><i></i></span>
      {#if title}
        <div class="txt">
          {#key title}<span class="title t-in">{title}</span>{/key}
          {#if sub}<span class="sub">{sub}</span>{/if}
        </div>
      {/if}
      {#if big}<span class="big">{@render big()}</span>{/if}
    </div>
    {@render children()}
    <span class="fold-shade" aria-hidden="true"><i></i></span>
    <span class="fold" aria-hidden="true"></span>
  </div>
  <svg class="hem" bind:this={hem} preserveAspectRatio="none" aria-hidden="true"><path bind:this={path} /></svg>
</div>

<style>
  .sheet {
    --fold: 44px;
    position: relative;
    width: 100%;
    color: var(--t-ink);
    font-size: 14px;
    line-height: 1.45;
    isolation: isolate;
    transition: opacity 0.3s;
  }
  /* A tight contact shadow and a wide soft one, on a still box behind the
     sheet. A filter on the sheet itself flickers when a part of it moves.
     The box ends above the lowest point of the wave. */
  .sheet::after {
    content: "";
    position: absolute;
    z-index: -2;
    inset: 0 0 14px;
    border-radius: 14px var(--fold) 8px 8px;
    box-shadow:
      0 1px 2px rgba(19, 20, 22, 0.06),
      0 30px 68px rgba(19, 20, 22, 0.1);
    pointer-events: none;
  }
  .stacked::before {
    content: "";
    position: absolute;
    z-index: -1;
    inset: 18px -16px 10px 20px;
    border-radius: 16px;
    background: var(--t-panel);
    opacity: 0.8;
    box-shadow:
      0 1px 2px rgba(19, 20, 22, 0.08),
      0 20px 60px -12px rgba(19, 20, 22, 0.05);
    transform: rotate(3deg);
    transition: transform 0.3s var(--t-move);
    /* Its own layer all the time, not only while it moves. */
    will-change: transform;
  }
  @media (hover: hover) {
    .stacked:hover::before {
      transform: rotate(4.4deg) translate(4px, 2px);
    }
  }
  .gone {
    opacity: 0.62;
  }
  .body {
    position: relative;
    --gap: 14px;
    display: flex;
    flex-direction: column;
    padding: 20px 22px 8px;
    background: var(--t-panel);
    border-radius: 14px 0 0 0;
    clip-path: polygon(0 0, calc(100% - var(--fold)) 0, 100% var(--fold), 100% 100%, 0 100%);
  }
  /* Margins, not a grid gap, so a part that folds away takes its space with it. */
  .body > :global(* + *) {
    margin-top: var(--gap);
  }
  /* The folded corner: light falls from the crease to the tip, and the
     flap casts a soft shadow on the sheet. */
  .body > .fold,
  .body > .fold-shade {
    position: absolute;
    margin: 0;
    width: var(--fold);
    height: var(--fold);
    transform-origin: 100% 0;
    transition: transform 0.25s var(--t-move);
    will-change: transform;
  }
  .fold {
    top: 0;
    right: 0;
    border-radius: 0 0 0 calc(var(--fold) * 0.24);
    background: linear-gradient(225deg, #a9bbff 50%, #5b7fff 58%, #1b4dff 76%, #163fe2 100%);
    clip-path: polygon(0 0, 100% 100%, 0 100%);
  }
  .fold-shade {
    top: 3px;
    right: 5px;
    filter: blur(5px);
  }
  .fold-shade i {
    display: block;
    width: 100%;
    height: 100%;
    background: rgba(13, 22, 70, 0.28);
    clip-path: polygon(0 0, 100% 100%, 0 100%);
  }
  @media (hover: hover) {
    .sheet:hover .fold,
    .sheet:hover .fold-shade {
      transform: scale(1.14);
    }
  }
  /* It opens further while a file is held over the page. */
  .sheet.drag .fold,
  .sheet.drag .fold-shade {
    transform: scale(1.42);
  }
  .hem {
    display: block;
    width: 100%;
    height: 22px;
    margin-top: -1px;
    /* The contact shadow follows the wave, and stays off the sheet above it. */
    filter: drop-shadow(0 1px 1px rgba(19, 20, 22, 0.06));
    clip-path: inset(0 -4px -6px);
  }
  .hem path {
    fill: var(--t-panel);
  }
  .face {
    display: flex;
    align-items: center;
    gap: 14px;
    min-height: 44px;
    padding-right: calc(var(--fold) + 6px);
  }
  .eyes {
    display: flex;
    gap: 12px;
    flex: none;
    padding: 0 4px;
    transform: translate(var(--ex, 0px), var(--ey, 0px));
    transition: transform 0.25s var(--t-move);
  }
  .shut .eyes,
  .sent .eyes,
  .trouble .eyes,
  .gone .eyes {
    transform: none;
  }
  .eyes i {
    width: 13px;
    height: 19px;
    border-radius: 50%;
    background: var(--t-ink);
    animation: blink 4.3s infinite;
    transition:
      height 0.15s,
      width 0.15s,
      border-radius 0.15s,
      background-color 0.15s,
      transform 0.15s;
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
  .drag .eyes i {
    height: 23px;
  }
  .sending .eyes {
    transform: translateX(4px);
  }
  .sent .eyes i {
    width: 15px;
    height: 9px;
    background: none;
    border: solid var(--t-ink);
    border-width: 3px 0 0;
    border-radius: 50% 50% 0 0 / 100% 100% 0 0;
    animation: none;
  }
  .shut .eyes i {
    width: 15px;
    height: 3px;
    border-radius: 2px;
    animation: none;
  }
  .trouble .eyes i {
    height: 14px;
    animation: none;
  }
  .trouble .eyes i:first-child {
    transform: rotate(-22deg);
  }
  .trouble .eyes i:last-child {
    transform: rotate(22deg);
  }
  .txt {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  .title {
    font-size: 19px;
    font-weight: 520;
    letter-spacing: -0.02em;
    line-height: 1.15;
  }
  .sub {
    font-size: 13px;
    color: var(--t-ink-2);
    font-variant-numeric: tabular-nums;
  }
  .big {
    margin-left: auto;
    font-size: 30px;
    font-weight: 480;
    letter-spacing: -0.04em;
    line-height: 0.9;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .big :global(small) {
    font-size: 15px;
    color: var(--t-ink-3);
    letter-spacing: 0;
    margin-left: 2px;
  }
  .roomy {
    --fold: 52px;
  }
  .roomy .body {
    --gap: 22px;
    padding: 30px 36px 12px;
  }
  .roomy .face {
    gap: 18px;
    min-height: 58px;
  }
  .roomy .eyes {
    gap: 15px;
  }
  .roomy .eyes i {
    width: 16px;
    height: 24px;
  }
  .roomy.shut .eyes i {
    width: 18px;
    height: 4px;
  }
  .roomy .title {
    font-size: 26px;
    letter-spacing: -0.03em;
  }
  .roomy .sub {
    font-size: 14.5px;
  }
  .roomy .big {
    font-size: 36px;
  }
  .roomy .hem {
    height: 26px;
  }
  @media (max-width: 560px) {
    .roomy {
      --fold: 44px;
    }
    .roomy .body {
      padding: 22px 18px 10px;
    }
    .roomy .title {
      font-size: 22px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .fold,
    .fold-shade,
    .stacked::before {
      transition: none;
    }
    .eyes i {
      animation: none;
    }
  }
</style>
