<script lang="ts">
  // Two pixels, square ends, one colour. Only the colour changes with state.

  interface Props {
    /** 0 to 1. */
    value: number;
    state?: "moving" | "locking" | "held" | "near" | "stopped" | "done";
    /** The 4 px line for a total. */
    thick?: boolean;
    label?: string;
  }
  let { value, state = "moving", thick = false, label }: Props = $props();
  const shown = $derived(Math.max(0, Math.min(1, value)));
</script>

<span
  class="line {state}"
  class:thick
  role="progressbar"
  aria-label={label}
  aria-valuemin="0"
  aria-valuemax="100"
  aria-valuenow={state === "locking" ? undefined : Math.round(shown * 100)}
>
  <i style:width={state === "locking" ? undefined : `${shown * 100}%`}></i>
</span>

<style>
  .line {
    display: block;
    height: 2px;
    background: var(--t-hair);
    overflow: hidden;
  }
  i {
    display: block;
    height: 100%;
    background: var(--t-blue);
    transition:
      background-color 0.2s,
      opacity 0.4s;
  }
  .held i {
    background: var(--t-ink-3);
  }
  .near i {
    background: var(--t-amber-mark);
  }
  .stopped i {
    background: var(--t-red-mark);
  }
  .done i {
    opacity: 0;
  }
  .locking i {
    width: calc(100% + 12px);
    margin-left: -12px;
    background: repeating-linear-gradient(90deg, var(--t-blue) 0 6px, transparent 6px 12px);
    animation: march 1.2s linear infinite;
  }
  @keyframes march {
    to {
      transform: translateX(12px);
    }
  }
  .thick {
    height: 4px;
    border-radius: 2px;
    background: var(--t-sink);
  }
  .thick i {
    border-radius: 2px;
  }
</style>
