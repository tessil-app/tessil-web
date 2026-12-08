<script lang="ts">
  import { cn } from "$lib/utils";
  import type { HTMLTextareaAttributes } from "svelte/elements";

  interface Props extends Omit<HTMLTextareaAttributes, "class" | "value"> {
    value?: string;
    label?: string;
    required?: boolean;
    error?: string;
    class?: string;
  }

  let {
    value = $bindable(""),
    label,
    required = false,
    error,
    id,
    rows = 4,
    class: className,
    ...rest
  }: Props = $props();

  const errorId = $derived(id ? `${id}-error` : undefined);
</script>

<div class={cn("space-y-1", className)}>
  {#if label}
    <label
      for={id}
      class="block text-sm font-medium text-foreground"
    >
      {label}
      {#if required}
        <span class="text-destructive-foreground">*</span>
      {/if}
    </label>
  {/if}

  <textarea
    {id}
    {rows}
    {required}
    bind:value
    aria-invalid={error ? true : undefined}
    aria-describedby={error ? errorId : undefined}
    class="w-full py-[5px] px-2.5 text-base sm:text-sm bg-card border border-input rounded-md text-foreground placeholder-muted-foreground transition-[border-color,box-shadow] duration-150 focus:outline-none focus-visible:border-primary focus-visible:shadow-[inset_0_0_0_0.5px_var(--primary)] disabled:opacity-50 resize-vertical"
    {...rest}
  ></textarea>

  {#if error}
    <p id={errorId} role="alert" class="text-xs text-destructive-foreground">
      {error}
    </p>
  {/if}
</div>
