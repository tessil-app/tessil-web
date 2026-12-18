<script lang="ts">
  // One file. Its bottom edge is its progress line.

  import type { Snippet } from "svelte";
  import { unfold } from "./motion";
  import ProgressLine from "./ProgressLine.svelte";

  type State = "ready" | "waiting" | "locking" | "sending" | "held" | "stopped" | "sent";

  interface Props {
    name: string;
    /** Under the name: a size, "136 of 212 MB", or a sentence when stopped. */
    meta: string;
    state?: State;
    /** 0 to 1. */
    progress?: number;
    /** Shown only while bytes move, e.g. "38.2 MB/s". */
    rate?: string;
    /** Right column: a percentage or a word such as "Sent". */
    mark?: string;
    /** One quiet button at the end. */
    action?: Snippet;
    /** Set when the file can be looked at: the type mark and name open it. */
    onview?: () => void;
    viewLabel?: string;
    /** Finds the type mark again, for movement to and from it. */
    viewId?: string;
    /** A small picture of the file, shown in place of the type mark. */
    thumb?: string;
  }
  let { name, meta, state = "ready", progress = 0, rate, mark, action, onview, viewLabel, viewId, thumb }: Props = $props();

  const ext = $derived(name.includes(".") ? name.split(".").pop()!.slice(0, 4) : "");
  const line = $derived(
    state === "locking"
      ? "locking"
      : state === "held"
        ? "held"
        : state === "stopped"
          ? "stopped"
          : state === "sent"
            ? "done"
            : "moving",
  );
</script>

<div class="frow {state}" transition:unfold|global={{ duration: 220 }}>
  <!-- A slot for a real file-type icon. -->
  {#if onview}
    <button type="button" class="doc see" data-view={viewId} aria-label={viewLabel} onclick={onview}>
      {#if thumb}<img src={thumb} alt="" />{:else}{ext}{/if}
    </button>
  {:else}
    <span class="doc" data-view={viewId} aria-hidden="true">{#if thumb}<img src={thumb} alt="" />{:else}{ext}{/if}</span>
  {/if}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="who" class:tap={!!onview} onclick={onview}>
    <span class="name">{name}</span>
    <span class="meta">{meta}</span>
  </div>
  <span class="rate">{state === "sending" ? (rate ?? "") : ""}</span>
  {#key state}<span class="mark t-in">{mark ?? ""}</span>{/key}
  <span class="act">{#if action}{@render action()}{/if}</span>
  {#if state !== "ready"}
    <span class="line"><ProgressLine value={state === "waiting" ? 0 : progress} state={line} label={name} /></span>
  {/if}
</div>

<style>
  .frow {
    position: relative;
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr) auto auto 26px;
    align-items: center;
    gap: 10px;
    padding: 7px 0 9px;
  }
  .doc {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    background: var(--t-sink);
    color: var(--t-ink-2);
    display: grid;
    place-items: center;
    font-size: 7.5px;
    font-weight: 600;
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }
  .doc {
    overflow: hidden;
  }
  .doc img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .see {
    background: color-mix(in srgb, var(--t-blue) 12%, var(--t-sink));
    color: var(--t-blue);
    transition: transform 200ms var(--t-move);
  }
  .see:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .tap {
    cursor: pointer;
  }
  @media (hover: hover) {
    .see:hover,
    .frow:has(.tap:hover) .see {
      transform: scale(1.12);
    }
  }
  .who {
    min-width: 0;
    display: flex;
    flex-direction: column;
  }
  .name {
    font-size: 13.5px;
    font-weight: 520;
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .meta {
    font-size: 12px;
    line-height: 1.3;
    color: var(--t-ink-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-variant-numeric: tabular-nums;
  }
  .stopped .meta {
    color: var(--t-red);
  }
  .rate {
    font-size: 12.5px;
    color: var(--t-ink-2);
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .mark {
    font-size: 13px;
    font-weight: 520;
    text-align: right;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .waiting .mark,
  .held .mark,
  .locking .mark {
    color: var(--t-ink-3);
    font-weight: 450;
  }
  .sent .mark {
    color: var(--t-green);
  }
  .act {
    justify-self: end;
    display: grid;
  }
  .line {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
  }
  .line :global(.line) {
    background: none;
  }
  @media (max-width: 520px) {
    .rate {
      display: none;
    }
  }
</style>
