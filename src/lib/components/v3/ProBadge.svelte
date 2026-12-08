<script lang="ts">
  // Marks something as part of the paid plan.
  let { size = "sm" }: { size?: "sm" | "lg" } = $props();
</script>

<span class="pro {size}">Pro</span>

<style>
  .pro {
    display: inline-grid;
    place-items: center;
    height: 19px;
    padding: 0 6px;
    border-radius: 5px;
    background: var(--t-blue);
    color: #fff;
    font-size: 11px;
    font-weight: 600;
    vertical-align: 1px;
  }
  .lg {
    height: 26px;
    padding: 0 9px;
    border-radius: 7px;
    font-size: 14px;
  }
</style>
