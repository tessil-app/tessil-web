<script lang="ts">
  // One thing in a List: a name with at most one quiet line, then columns.

  import type { Snippet } from "svelte";
  import { unfold } from "./motion";

  interface Props {
    name: string;
    /** The one quiet line under the name. */
    sub?: string;
    /** After the quiet line, in ink with a blue square: something new. */
    mark?: string;
    /** Over or expired: the name greys. */
    gone?: boolean;
    /** Its drawer is open. */
    current?: boolean;
    picked?: boolean;
    /** Label for the tick box. Leave out for a list without selecting. */
    selectLabel?: string;
    onPick?: (picked: boolean) => void;
    onOpen: () => void;
    /** The columns, in the order of the list's `cols`. */
    cells?: Snippet;
    /** Shown on hover or focus, always on touch. */
    actions?: Snippet;
  }
  let {
    name,
    sub,
    mark,
    gone = false,
    current = false,
    picked = false,
    selectLabel,
    onPick,
    onOpen,
    cells,
    actions,
  }: Props = $props();
</script>

<div class="row" class:gone class:current class:picked transition:unfold={{ duration: 200 }}>
  <div class="lrow main">
    {#if selectLabel}
      <label class="sel">
        <input
          type="checkbox"
          aria-label={selectLabel}
          checked={picked}
          onchange={(e) => onPick?.(e.currentTarget.checked)}
        />
      </label>
    {:else}
      <span></span>
    {/if}
    <button type="button" class="name" aria-haspopup="dialog" onclick={onOpen}>
      <b>{name}</b>
      {#if sub || mark}<small>{sub}{#if sub && mark}, {/if}{#if mark}<span class="mark">{mark}</span>{/if}</small>{/if}
    </button>
    {#if cells}{@render cells()}{/if}
    <span class="act">{#if actions}{@render actions()}{/if}</span>
  </div>
</div>

<style>
  .row + :global(.row) {
    border-top: 1px solid var(--t-hair);
  }
  .main {
    min-height: 44px;
    transition: background-color 0.12s;
  }
  @media (hover: hover) {
    .main:hover {
      background: color-mix(in srgb, var(--t-ink) 3%, transparent);
    }
  }
  .current .main {
    background: color-mix(in srgb, var(--t-ink) 5%, transparent);
  }
  .picked .main {
    background: color-mix(in srgb, var(--t-blue) 6%, transparent);
  }
  .sel {
    position: relative;
    display: grid;
    opacity: 0;
    transition: opacity 0.12s;
  }
  .row:hover .sel,
  .picked .sel,
  .sel:focus-within {
    opacity: 1;
  }
  /* A thumb gets more room than the eye sees. */
  @media (pointer: coarse) {
    .sel::after {
      content: "";
      position: absolute;
      inset: -12px;
    }
  }
  .sel input {
    appearance: none;
    width: 16px;
    height: 16px;
    margin: 0;
    border-radius: 4.5px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair-2);
    cursor: pointer;
    display: grid;
    place-items: center;
    transition:
      background-color 0.12s,
      box-shadow 0.12s;
  }
  .sel input:checked {
    background: var(--t-blue);
    box-shadow: none;
  }
  .sel input:checked::after {
    content: "";
    width: 8px;
    height: 4.5px;
    margin-top: -2px;
    border: solid #fff;
    border-width: 0 0 1.6px 1.6px;
    transform: rotate(-45deg);
  }
  .sel input:focus-visible,
  .name:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 1px;
  }
  .name {
    display: grid;
    min-width: 0;
    text-align: left;
    border: 0;
    background: none;
    padding: 5px 0;
    font: inherit;
    color: inherit;
    cursor: pointer;
    border-radius: 5px;
  }
  .name b {
    font-size: 13.5px;
    font-weight: 520;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .name small {
    font-size: 12px;
    color: var(--t-ink-2);
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .mark {
    color: var(--t-ink);
    font-weight: 520;
  }
  .mark::before {
    content: "";
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 1.5px;
    background: var(--t-blue);
    margin: 0 5px 0 2px;
    vertical-align: 1px;
  }
  .gone .name b {
    color: var(--t-ink-2);
    font-weight: 450;
  }
  .act {
    display: flex;
    justify-content: flex-end;
    gap: 2px;
    opacity: 0;
    transition: opacity 0.12s;
  }
  .row:hover .act,
  .act:focus-within {
    opacity: 1;
  }
  @media (pointer: coarse) {
    .sel,
    .act {
      opacity: 1;
    }
  }
</style>
