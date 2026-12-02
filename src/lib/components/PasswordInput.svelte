<script lang="ts">
  import { cn } from "$lib/utils";
  import { page } from "$app/state";
  import { uiLocale } from "$lib/i18n/app.svelte";
  import { chromeMessages } from "$lib/i18n/messages/chrome";
  import IconEyeRegular from "phosphor-icons-svelte/IconEyeRegular.svelte";
  import IconEyeSlashRegular from "phosphor-icons-svelte/IconEyeSlashRegular.svelte";
  import type { HTMLInputAttributes } from "svelte/elements";

  const words = $derived(chromeMessages[uiLocale(page.url.pathname)].common);

  interface Props extends Omit<HTMLInputAttributes, "class" | "value" | "type"> {
    value?: string;
    label?: string;
    srOnlyLabel?: boolean;
    required?: boolean;
    error?: string;
    class?: string;
  }

  let {
    value = $bindable(""),
    label,
    srOnlyLabel = false,
    required = false,
    error,
    id,
    class: className,
    ...rest
  }: Props = $props();

  let show = $state(false);
  const errorId = $derived(id ? `${id}-error` : undefined);
</script>

<div class={cn("space-y-1", className)}>
  {#if label}
    <label
      for={id}
      class={cn(
        "block text-sm font-medium text-foreground",
        srOnlyLabel && "sr-only"
      )}
    >
      {label}
      {#if required}
        <span class="text-destructive-foreground">*</span>
      {/if}
    </label>
  {/if}

  <div class="relative">
    <input
      {id}
      {required}
      type={show ? "text" : "password"}
      bind:value
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
      class="w-full py-[5px] px-2.5 text-base sm:text-sm pr-12 bg-card border border-input rounded-md text-foreground placeholder-muted-foreground transition-[border-color,box-shadow] duration-150 focus:outline-none focus-visible:border-primary focus-visible:shadow-[inset_0_0_0_0.5px_var(--primary)] disabled:opacity-50"
      {...rest}
    />
    <button
      type="button"
      onclick={() => (show = !show)}
      aria-label={show ? words.hidePassword : words.showPassword}
      aria-pressed={show}
      class="hover:cursor-pointer absolute right-1 top-1/2 -translate-y-1/2 p-2 text-muted-foreground hover:text-foreground rounded-md focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {#if show}
        <IconEyeSlashRegular class="size-5" />
      {:else}
        <IconEyeRegular class="size-5" />
      {/if}
    </button>
  </div>

  {#if error}
    <p id={errorId} role="alert" class="text-xs text-destructive-foreground">
      {error}
    </p>
  {/if}
</div>
