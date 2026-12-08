<script lang="ts">
  import { cn } from "$lib/utils";
  import type { Snippet } from "svelte";

  type Tone = "muted" | "info" | "success" | "warning" | "destructive";

  interface Props {
    tone?: Tone;
    children: Snippet;
    class?: string;
  }

  let { tone = "muted", children, class: className }: Props = $props();

  const toneClasses: Record<Tone, string> = {
    muted: "before:bg-muted-foreground/60",
    info: "before:bg-primary",
    success: "before:bg-success",
    warning: "before:bg-warning",
    destructive: "before:bg-destructive",
  };
</script>

<span
  class={cn(
    "inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground before:size-1.5 before:shrink-0 before:rounded-[1.5px] before:content-['']",
    toneClasses[tone],
    className
  )}
>
  {@render children()}
</span>
