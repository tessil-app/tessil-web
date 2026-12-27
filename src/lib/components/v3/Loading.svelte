<script lang="ts">
  // Grey bars in the shape of what is coming. Only seen when it takes longer
  // than a moment.
  interface Props {
    /** Read out by a screen reader. */
    label: string;
    rows?: number;
  }
  let { label, rows = 3 }: Props = $props();
</script>

<div class="wait" role="status">
  <span class="sr-only">{label}</span>
  {#each { length: rows } as _, i (i)}
    <div aria-hidden="true"><i style:width="{34 - i * 5}%"></i><i style:width="{62 - i * 9}%"></i></div>
  {/each}
</div>

<style>
  .wait {
    animation:
      come 0.2s 0.3s both,
      breathe 1.8s 0.5s ease-in-out infinite alternate;
  }
  .wait div {
    display: grid;
    gap: 7px;
    padding: 15px 16px;
  }
  .wait div + div {
    border-top: 1px solid var(--t-hair);
  }
  i {
    display: block;
    height: 9px;
    border-radius: 3px;
    background: var(--t-hair-2);
  }
  @keyframes come {
    from {
      opacity: 0;
    }
  }
  @keyframes breathe {
    to {
      opacity: 0.55;
    }
  }
</style>
