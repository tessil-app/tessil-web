<script lang="ts">
  import { cn } from "$lib/utils";
  import IconXRegular from "phosphor-icons-svelte/IconXRegular.svelte";
  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import { uiLocale } from "$lib/i18n/app.svelte";
  import { closeWords } from "$lib/i18n/messages";
  import { outsidePress } from "./v3/outside";

  interface Props {
    open: boolean;
    title: string;
    description?: string;
    /** When false the X button is hidden and Escape is intercepted. */
    dismissible?: boolean;
    onClose?: () => void;
    children?: Snippet;
    footer?: Snippet;
    class?: string;
  }

  let {
    open,
    title,
    description,
    dismissible = true,
    onClose,
    children,
    footer,
    class: className,
  }: Props = $props();

  const uid = $props.id();
  let dialog = $state<HTMLDialogElement | null>(null);

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  });

  function handleCancel(e: Event) {
    // Native <dialog> fires 'cancel' on Escape; suppress for non-dismissible.
    if (!dismissible) {
      e.preventDefault();
      return;
    }
    onClose?.();
  }

  const outside = outsidePress(() => {
    if (dismissible) onClose?.();
  });
</script>

<dialog
  bind:this={dialog}
  oncancel={handleCancel}
  {...outside}
  aria-labelledby="{uid}-title"
  class={cn(
    "fixed inset-0 m-auto max-w-lg w-[calc(100vw-2rem)] max-h-[calc(100dvh-2rem)] p-0 bg-transparent backdrop:bg-[rgb(10_11_13/0.4)]",
    "open:animate-in open:fade-in",
  )}
>
  <div
    class={cn(
      "flex flex-col max-h-[calc(100dvh-2rem)] rounded-[14px] bg-card text-card-foreground overflow-hidden shadow-[0_0_0_1px_var(--border),0_10px_28px_-14px_rgb(19_20_22/0.3)]",
      className,
    )}
  >
    <div class="shrink-0 flex items-start justify-between gap-3 px-6 py-4 border-b border-border">
      <div class="space-y-1 min-w-0">
        <h2 id="{uid}-title" class="font-semibold text-base leading-snug text-foreground">{title}</h2>
        {#if description}
          <p class="text-sm text-muted-foreground leading-relaxed">{description}</p>
        {/if}
      </div>
      {#if dismissible && onClose}
        <button
          type="button"
          onclick={onClose}
          aria-label={closeWords[uiLocale(page.url.pathname)]}
          class="shrink-0 p-1 rounded transition-colors duration-200 ease-out hover:bg-accent hover:cursor-pointer text-muted-foreground hover:text-foreground focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <IconXRegular class="size-4" />
        </button>
      {/if}
    </div>

    {#if children}
      <div class="min-h-0 overflow-y-auto px-6 py-4 space-y-4 text-sm leading-relaxed text-foreground">
        {@render children()}
      </div>
    {/if}

    {#if footer}
      <div class="shrink-0 flex items-center justify-end gap-2 px-6 py-4 border-t border-border">
        {@render footer()}
      </div>
    {/if}
  </div>
</dialog>
