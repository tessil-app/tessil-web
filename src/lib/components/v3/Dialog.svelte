<script lang="ts">
  // Only before something that cannot be undone, or when one answer is
  // needed. The safe button comes first. On a phone it rises from the bottom.

  import type { Snippet } from "svelte";
  import { outsidePress } from "./outside";

  interface Props {
    open: boolean;
    title: string;
    onClose: () => void;
    children?: Snippet;
    /** The buttons: the safe one first. */
    actions: Snippet;
  }
  let { open, title, onClose, children, actions }: Props = $props();

  const uid = $props.id();
  const outside = outsidePress(() => onClose());
  let dialog = $state<HTMLDialogElement | null>(null);

  $effect(() => {
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });
</script>

<dialog
  bind:this={dialog}
  oncancel={(e) => {
    e.preventDefault();
    onClose();
  }}
  {...outside}
  aria-labelledby="{uid}-title"
>
  <div class="sheet">
    <h2 id="{uid}-title">{title}</h2>
    {#if children}<div class="body">{@render children()}</div>{/if}
    <div class="acts">{@render actions()}</div>
  </div>
</dialog>

<style>
  dialog {
    width: 22rem;
    max-width: calc(100vw - 2rem);
    margin: auto;
    padding: 0;
    border: 0;
    background: none;
    color: var(--t-ink);
    overflow: visible;
  }
  dialog::backdrop {
    background: var(--t-veil);
  }
  .sheet {
    display: grid;
    gap: 4px;
    padding: 16px;
    border-radius: 14px;
    background: var(--t-panel);
    box-shadow:
      0 0 0 1px var(--t-hair),
      var(--t-shadow);
  }
  dialog[open] .sheet {
    animation: rise 0.16s var(--t-appear);
  }
  dialog[open]::backdrop {
    animation: fade 0.14s;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(4px) scale(0.97);
    }
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  h2 {
    margin: 0;
    font-size: 15px;
    font-weight: 560;
    letter-spacing: -0.01em;
  }
  .body {
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .acts {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 12px;
  }
  @media (max-width: 480px) {
    dialog {
      width: auto;
      max-width: none;
      margin: auto 8px calc(8px + env(safe-area-inset-bottom, 0px));
    }
    .acts {
      flex-direction: column-reverse;
    }
    .acts :global(.btn) {
      width: 100%;
      height: 40px;
    }
    @keyframes rise {
      from {
        opacity: 0;
        transform: translateY(24px);
      }
    }
  }
</style>
