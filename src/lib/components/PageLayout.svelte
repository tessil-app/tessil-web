<script lang="ts">
  import { cn } from "$lib/utils";
  import type { Snippet } from "svelte";

  interface Props {
    width?: "2xl" | "3xl" | "5xl" | "site";
    class?: string;
    children: Snippet;
  }

  let { width = "2xl", class: className, children }: Props = $props();

  // "site" is the width of every public page, the homepage included. "5xl" is
  // the dashboard's. Both match the header there, so pages line up with the
  // logo. 2xl/3xl are for text and form pages.
  const widthClass = $derived(
    width === "site"
      ? "max-w-[76rem]"
      : width === "5xl"
        ? "max-w-6xl sm:px-6"
        : width === "3xl"
          ? "max-w-3xl"
          : "max-w-2xl",
  );
</script>

<div class="bg-background text-foreground">
  <div class={cn(widthClass, "mx-auto px-4 py-16", className)}>
    {@render children()}
  </div>
</div>
