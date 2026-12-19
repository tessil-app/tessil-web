<script lang="ts">
  // Our own player for films and sound: the browser decodes, the controls are ours.
  import "../tokens.css";

  interface Props {
    src: string;
    /** What the film is, for screen readers. */
    label: string;
    /** Sound only: no picture, and the controls stay. */
    sound?: boolean;
    labels?: { play: string; pause: string; mute: string; unmute: string; full: string; seek: string };
  }
  let {
    src,
    label,
    sound = false,
    labels = { play: "Play", pause: "Pause", mute: "Mute", unmute: "Sound on", full: "Full screen", seek: "Position" },
  }: Props = $props();

  let root = $state<HTMLElement | null>(null);
  let video = $state<HTMLVideoElement | null>(null);
  let paused = $state(true);
  let muted = $state(false);
  let time = $state(0);
  let length = $state(0);
  let quiet = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const part = $derived(length ? time / length : 0);

  function toggle() {
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  }
  function seek(to: number) {
    if (video && length) video.currentTime = Math.min(length, Math.max(0, to));
  }
  // Controls step back while a film plays and nothing moves.
  function wake() {
    quiet = false;
    clearTimeout(timer);
    timer = setTimeout(() => (quiet = !paused && !sound), 2200);
  }
  function keys(e: KeyboardEvent) {
    if (e.key === " " || e.key === "k") toggle();
    else if (e.key === "ArrowRight") seek(time + 5);
    else if (e.key === "ArrowLeft") seek(time - 5);
    else if (e.key === "m") muted = !muted;
    else if (e.key === "f" && !sound) full();
    else return;
    e.preventDefault();
    e.stopPropagation();
    wake();
  }
  function full() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void root?.requestFullscreen?.();
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
  class="t3 player"
  class:quiet
  class:sound
  bind:this={root}
  role="group"
  aria-label={label}
  tabindex="0"
  onkeydown={keys}
  onpointermove={wake}
>
  <!-- svelte-ignore a11y_media_has_caption -->
  <video
    bind:this={video}
    {src}
    playsinline
    preload="metadata"
    bind:paused
    bind:muted
    bind:currentTime={time}
    bind:duration={length}
    onclick={toggle}
  ></video>

  {#if paused}
    <button class="big" type="button" aria-label={labels.play} onclick={toggle}><i class="tri"></i></button>
  {:else if sound}
    <span class="waves" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
  {/if}

  <div class="bar">
    <button type="button" class="ctl" aria-label={paused ? labels.play : labels.pause} onclick={toggle}>
      {#if paused}<i class="tri small"></i>{:else}<i class="pause"></i>{/if}
    </button>
    <span class="time">{clock(time)}</span>
    <input
      class="scrub"
      type="range"
      min="0"
      max={length || 0}
      step="0.1"
      value={time}
      aria-label={labels.seek}
      style="--p:{part * 100}%"
      oninput={(e) => seek(Number(e.currentTarget.value))}
    />
    <span class="time">{clock(length || 0)}</span>
    <button type="button" class="ctl" aria-label={muted ? labels.unmute : labels.mute} aria-pressed={muted} onclick={() => (muted = !muted)}>
      <i class="spk" class:off={muted}></i>
    </button>
    {#if !sound}<button type="button" class="ctl" aria-label={labels.full} onclick={full}><i class="exp"></i></button>{/if}
  </div>
</div>

<style>
  .player {
    position: relative;
    display: grid;
    overflow: hidden;
    border-radius: 14px;
    background: #0b0c0e;
    color: #fff;
    outline: none;
    container-type: inline-size;
  }
  .player:focus-visible {
    box-shadow: 0 0 0 2px var(--t-blue);
  }
  video {
    display: block;
    width: 100%;
    max-height: inherit;
    cursor: pointer;
  }
  .big {
    position: absolute;
    inset: 0;
    margin: auto;
    width: 68px;
    height: 68px;
    border-radius: 20px;
    background: var(--t-blue);
    display: grid;
    place-items: center;
    transition: transform 200ms var(--t-move);
  }
  .tri {
    width: 0;
    height: 0;
    margin-left: 5px;
    border-left: 18px solid #fff;
    border-top: 11px solid transparent;
    border-bottom: 11px solid transparent;
  }
  .tri.small {
    margin-left: 2px;
    border-left-width: 11px;
    border-top-width: 7px;
    border-bottom-width: 7px;
  }
  .pause {
    width: 11px;
    height: 13px;
    border: solid #fff;
    border-width: 0 4px;
  }
  .bar {
    position: absolute;
    left: 10px;
    right: 10px;
    bottom: 10px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 8px;
    border-radius: 12px;
    background: rgba(16, 17, 20, 0.72);
    backdrop-filter: blur(14px);
    transition:
      opacity 200ms,
      transform 200ms var(--t-move);
  }
  .quiet .bar {
    opacity: 0;
    transform: translateY(6px);
  }
  .quiet {
    cursor: none;
  }
  .ctl {
    width: 32px;
    height: 32px;
    flex: none;
    display: grid;
    place-items: center;
    border-radius: 8px;
    transition: background-color 150ms;
  }
  .ctl:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 1px;
  }
  .time {
    font-size: 12.5px;
    font-variant-numeric: tabular-nums;
    opacity: 0.85;
  }
  .scrub {
    flex: 1;
    min-width: 40px;
    height: 16px;
    appearance: none;
    background: none;
    cursor: pointer;
  }
  .scrub::-webkit-slider-runnable-track {
    height: 4px;
    border-radius: 2px;
    background: linear-gradient(to right, #fff var(--p), rgba(255, 255, 255, 0.25) var(--p));
  }
  .scrub::-moz-range-track {
    height: 4px;
    border-radius: 2px;
    background: linear-gradient(to right, #fff var(--p), rgba(255, 255, 255, 0.25) var(--p));
  }
  .scrub::-webkit-slider-thumb {
    appearance: none;
    width: 12px;
    height: 12px;
    margin-top: -4px;
    border-radius: 4px;
    background: #fff;
  }
  .scrub::-moz-range-thumb {
    width: 12px;
    height: 12px;
    border: 0;
    border-radius: 4px;
    background: #fff;
  }
  /* A speaker from a box and a cone; a line through it when off. */
  .spk {
    position: relative;
    width: 6px;
    height: 7px;
    margin-right: 7px;
    background: #fff;
    border-radius: 1px;
  }
  .spk::after {
    content: "";
    position: absolute;
    left: 2px;
    top: -4px;
    border-right: 8px solid #fff;
    border-top: 7.5px solid transparent;
    border-bottom: 7.5px solid transparent;
  }
  .spk.off {
    opacity: 0.4;
  }
  .exp {
    width: 13px;
    height: 13px;
    background:
      linear-gradient(#fff, #fff) 0 0 / 5px 2px,
      linear-gradient(#fff, #fff) 0 0 / 2px 5px,
      linear-gradient(#fff, #fff) 100% 100% / 5px 2px,
      linear-gradient(#fff, #fff) 100% 100% / 2px 5px;
    background-repeat: no-repeat;
  }
  /* Sound: a card with the play mark above the bar. */
  .sound {
    min-height: 11.5rem;
    background: #17181c;
  }
  .sound video {
    height: 0;
  }
  .sound .big {
    translate: 0 -20px;
  }
  .waves {
    position: absolute;
    inset: 0 0 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    pointer-events: none;
  }
  .waves i {
    width: 5px;
    height: 34px;
    border-radius: 3px;
    background: var(--t-blue);
    transform-origin: 50% 50%;
    animation: wave 900ms ease-in-out infinite alternate;
  }
  .waves i:nth-child(2) {
    animation-delay: -300ms;
  }
  .waves i:nth-child(3) {
    animation-delay: -650ms;
  }
  .waves i:nth-child(4) {
    animation-delay: -150ms;
  }
  .waves i:nth-child(5) {
    animation-delay: -500ms;
  }
  @keyframes wave {
    from {
      transform: scaleY(0.25);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .waves i {
      animation: none;
    }
  }
  @media (hover: hover) {
    .ctl:hover {
      background: rgba(255, 255, 255, 0.14);
    }
    .big:hover {
      transform: scale(1.06);
    }
  }
  /* A narrow film: a smaller play mark, and the bar keeps to the edge. */
  @container (max-width: 30rem) {
    .big {
      width: 48px;
      height: 48px;
      border-radius: 14px;
      translate: 0 -14px;
    }
    .big .tri {
      margin-left: 3px;
      border-left-width: 13px;
      border-top-width: 8px;
      border-bottom-width: 8px;
    }
    .bar {
      left: 6px;
      right: 6px;
      bottom: 6px;
      gap: 6px;
      padding: 3px 5px;
    }
  }
</style>
