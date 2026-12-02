<script lang="ts">
  import { cn } from "$lib/utils";
  import IconMagnifyingGlassRegular from "phosphor-icons-svelte/IconMagnifyingGlassRegular.svelte";

  interface Props {
    value: string;
    /** Accessible name; not shown. */
    label: string;
    placeholder?: string;
    class?: string;
  }

  let { value = $bindable(), label, placeholder, class: className }: Props = $props();
</script>

<label
  class={cn(
    "flex items-center gap-2 rounded-md border border-input bg-card px-2.5 transition-[border-color,box-shadow] duration-150 focus-within:border-primary focus-within:shadow-[inset_0_0_0_0.5px_var(--primary)]",
    className,
  )}
>
  <IconMagnifyingGlassRegular class="size-4 shrink-0 text-muted-foreground" />
  <span class="sr-only">{label}</span>
  <input
    type="search"
    bind:value
    {placeholder}
    class="min-w-0 flex-1 bg-transparent py-[5px] text-base sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
  />
</label>
