<script lang="ts">
  // The mascot. Its state is the only thing that changes how it looks.

  import { mountGhost, nudgeGhosts, type GhostState } from "./ghost";

  interface Props {
    state?: GhostState;
    /** Pixels. Under 28 the heavier cut is used unless `cut` says otherwise. */
    size?: number;
    cut?: "regular" | "small";
    /** Without the shadow on the ground. */
    bare?: boolean;
    /** "onblue" for a blue surface, "current" to take the text colour. */
    tone?: "default" | "onblue" | "current";
    class?: string;
  }

  let {
    state = "idle",
    size = 48,
    cut,
    bare = false,
    tone = "default",
    class: className = "",
  }: Props = $props();

  const useCut = $derived(cut ?? (size < 28 ? "small" : "regular"));

  function draw(svg: SVGSVGElement) {
    return mountGhost(svg);
  }

  $effect(() => {
    void state;
    nudgeGhosts();
  });
</script>

{#key `${useCut}${bare}`}
  <svg
    {@attach draw}
    class="ghost {tone} {className}"
    style:width="{size}px"
    style:height="{size}px"
    data-state={state}
    data-cut={useCut}
    data-bare={bare ? "" : undefined}
    aria-hidden="true"
  ></svg>
{/key}

<style>
  .ghost {
    display: block;
    flex: none;
    overflow: visible;
  }
  .onblue {
    --t-g-fill: #fff;
    --t-g-line: #fff;
    --t-g-eye: #1b4dff;
    --t-g-crease: #fff;
    --t-g-fold: #1b4dff;
  }
  .current {
    --t-g-fill: currentColor;
    --t-g-line: currentColor;
    --t-g-eye: var(--t-panel);
    --t-g-crease: var(--t-panel);
  }
</style>
