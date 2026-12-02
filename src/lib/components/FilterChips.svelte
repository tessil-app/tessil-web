<script lang="ts" generics="T extends string">
  // Pick one of a few views of a list. Counts are optional.

  import { cn } from "$lib/utils";

  interface Option {
    value: T;
    label: string;
    count?: number;
  }

  interface Props {
    /** Accessible name of the group. */
    label: string;
    options: Option[];
    value: T;
    onChange: (value: T) => void;
    class?: string;
  }

  let { label, options, value, onChange, class: className }: Props = $props();
</script>

<div class={cn("inline-flex max-w-full flex-wrap gap-0.5 rounded-[9px] bg-secondary p-0.5", className)} role="group" aria-label={label}>
  {#each options as option (option.value)}
    <button
      type="button"
      aria-pressed={value === option.value}
      onclick={() => onChange(option.value)}
      class={cn(
        "rounded-[7px] px-2.5 py-1 text-[12.5px] font-medium whitespace-nowrap transition-colors duration-150 ease-out hover:cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        value === option.value
          ? "bg-card text-foreground shadow-[inset_0_0_0_1px_var(--input)]"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {option.label}
      {#if option.count !== undefined}
        <span class="opacity-70">{option.count}</span>
      {/if}
    </button>
  {/each}
</div>
