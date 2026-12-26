<script lang="ts">
  // On or off, taking effect at once. Square, like the rest.

  interface Props {
    checked?: boolean;
    label?: string;
    labelledby?: string;
    disabled?: boolean;
    onChange?: (checked: boolean) => void;
  }
  let { checked = $bindable(false), label, labelledby, disabled = false, onChange }: Props = $props();

  function toggle() {
    checked = !checked;
    onChange?.(checked);
  }
</script>

<button
  type="button"
  role="switch"
  class="sw"
  aria-checked={checked}
  aria-label={label}
  aria-labelledby={labelledby}
  {disabled}
  onclick={toggle}
></button>

<style>
  .sw {
    position: relative;
    width: 30px;
    height: 18px;
    padding: 2px;
    border: 0;
    border-radius: 5px;
    background: color-mix(in srgb, var(--t-ink) 22%, transparent);
    cursor: pointer;
    flex: none;
    transition: background-color 0.15s;
  }
  /* A thumb gets more room than the eye sees. */
  @media (pointer: coarse) {
    .sw::before {
      content: "";
      position: absolute;
      inset: -11px -7px;
    }
  }
  .sw::after {
    content: "";
    display: block;
    width: 14px;
    height: 14px;
    border-radius: 3px;
    background: #fff;
    transition:
      transform 0.16s var(--t-move),
      width 0.16s var(--t-move);
  }
  .sw[aria-checked="true"] {
    background: var(--t-blue);
  }
  .sw[aria-checked="true"]::after {
    transform: translateX(12px);
  }
  .sw:active:not(:disabled)::after {
    width: 18px;
  }
  .sw[aria-checked="true"]:active:not(:disabled)::after {
    transform: translateX(8px);
  }
  .sw:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .sw:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
</style>
