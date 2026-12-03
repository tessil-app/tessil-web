<script lang="ts">
  // A column heading that sorts. The arrow turns over for the other direction.
  import type { Snippet } from "svelte";

  interface Props {
    active: boolean;
    /** Largest or latest first. */
    desc?: boolean;
    right?: boolean;
    onclick: () => void;
    children: Snippet;
  }
  let { active, desc = false, right = false, onclick, children }: Props = $props();
</script>

<button
  type="button"
  class:on={active}
  class:desc={active && desc}
  class:r={right}
  aria-pressed={active}
  {onclick}
>
  {@render children()}
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9.5v-7m0 0L3 5.5m3-3 3 3" /></svg>
</button>

<style>
  button {
    display: inline-flex;
    align-items: center;
    justify-self: start;
    gap: 3px;
    height: 22px;
    padding: 0 4px;
    margin: 0 -4px;
    border: 0;
    border-radius: 5px;
    background: none;
    font: inherit;
    color: inherit;
    cursor: pointer;
  }
  button.r {
    justify-self: end;
  }
  button:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 1px;
  }
  svg {
    width: 12px;
    height: 12px;
    opacity: 0;
    transition:
      transform 0.15s,
      opacity 0.15s;
  }
  .on {
    color: var(--t-ink);
    font-weight: 520;
  }
  .on svg {
    opacity: 1;
  }
  .desc svg {
    transform: rotate(180deg);
  }
</style>
