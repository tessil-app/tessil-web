<script lang="ts">
  // A tick box waits for the button below it. Round ones pick one of a few.

  import type { Snippet } from "svelte";

  interface Props {
    checked?: boolean;
    /** Give radios in one set the same name. */
    name?: string;
    value?: string;
    round?: boolean;
    disabled?: boolean;
    onChange?: (checked: boolean) => void;
    children: Snippet;
    /** A quiet second line. */
    help?: string;
  }
  let {
    checked = $bindable(false),
    name,
    value,
    round = false,
    disabled = false,
    onChange,
    children,
    help,
  }: Props = $props();
</script>

<label class="tick" class:disabled>
  {#if round}
    <input
      type="radio"
      {name}
      {value}
      {disabled}
      {checked}
      onchange={(e) => {
        checked = e.currentTarget.checked;
        onChange?.(checked);
      }}
    />
  {:else}
    <input type="checkbox" {name} {value} {disabled} bind:checked onchange={() => onChange?.(checked)} />
  {/if}
  <span>{@render children()}{#if help}<small>{help}</small>{/if}</span>
</label>

<style>
  .tick {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-size: 13.5px;
    cursor: pointer;
  }
  .disabled {
    color: var(--t-ink-3);
    cursor: not-allowed;
  }
  @media (pointer: coarse) {
    .tick {
      padding-block: 6px;
    }
  }
  input {
    appearance: none;
    width: 16px;
    height: 16px;
    margin: 1.5px 0 0;
    flex: none;
    border-radius: 4.5px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair-2);
    cursor: inherit;
    display: grid;
    place-items: center;
    transition:
      background-color 0.12s,
      box-shadow 0.12s;
  }
  input[type="radio"] {
    border-radius: 50%;
  }
  input:checked {
    background: var(--t-blue);
    box-shadow: none;
  }
  input::after {
    content: "";
    transition: transform 0.13s var(--t-move);
  }
  input[type="checkbox"]::after {
    width: 8px;
    height: 4.5px;
    border: solid #fff;
    border-width: 0 0 1.6px 1.6px;
    transform: translateY(-1px) rotate(-45deg) scale(0);
  }
  input[type="checkbox"]:checked::after {
    transform: translateY(-1px) rotate(-45deg) scale(1);
  }
  input[type="radio"]::after {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #fff;
    transform: scale(0);
  }
  input[type="radio"]:checked::after {
    transform: scale(1);
  }
  input:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  input:disabled {
    opacity: 0.45;
  }
  small {
    display: block;
    font-size: 12px;
    color: var(--t-ink-2);
  }
</style>
