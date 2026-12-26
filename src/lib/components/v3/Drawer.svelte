<script lang="ts">
  // Details of one thing from a list. From the side, or from the bottom on a
  // phone. The list behind it stays as it was.

  import type { Snippet } from "svelte";
  import { page } from "$app/state";
  import { uiLocale } from "$lib/i18n/app.svelte";
  import { closeWords } from "$lib/i18n/messages";
  import { outsidePress } from "./outside";

  interface Props {
    open: boolean;
    title: string;
    onClose: () => void;
    /** Under the title, usually a Status. */
    meta?: Snippet;
    children: Snippet;
    /** Fixed at the bottom, the main action first. */
    actions?: Snippet;
  }
  let { open, title, onClose, meta, children, actions }: Props = $props();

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
  <div class="panel">
    <header>
      <div>
        <h2 id="{uid}-title">{title}</h2>
        {#if meta}{@render meta()}{/if}
      </div>
      <button type="button" class="x" aria-label={closeWords[uiLocale(page.url.pathname)]} onclick={onClose}>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7" /></svg>
      </button>
    </header>
    <div class="body">{@render children()}</div>
    {#if actions}<footer>{@render actions()}</footer>{/if}
  </div>
</dialog>

<style>
  dialog {
    width: min(26rem, 100%);
    max-width: none;
    height: 100dvh;
    max-height: none;
    margin: 0 0 0 auto;
    padding: 0;
    border: 0;
    background: none;
    color: var(--t-ink);
  }
  dialog::backdrop {
    background: rgba(10, 11, 13, 0.3);
  }
  .panel {
    height: 100%;
    display: flex;
    flex-direction: column;
    background: var(--t-panel);
    box-shadow: -1px 0 0 var(--t-hair);
  }
  dialog[open] .panel {
    animation: slide 0.2s var(--t-appear);
  }
  dialog[open]::backdrop {
    animation: fade 0.16s;
  }
  @keyframes slide {
    from {
      opacity: 0;
      transform: translateX(28px);
    }
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
  header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 12px 14px 18px;
  }
  header div {
    display: grid;
    gap: 4px;
    min-width: 0;
  }
  h2 {
    margin: 0;
    font-size: 16px;
    font-weight: 560;
    letter-spacing: -0.01em;
    overflow-wrap: anywhere;
  }
  .x {
    position: relative;
    width: 26px;
    height: 26px;
    flex: none;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 7px;
    background: none;
    color: var(--t-ink-2);
    cursor: pointer;
    transition: background-color 0.15s;
  }
  @media (hover: hover) {
    .x:hover {
      background: var(--t-sink);
      color: var(--t-ink);
    }
  }
  .x:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  /* A thumb gets more room than the eye sees. */
  @media (pointer: coarse) {
    .x::after {
      content: "";
      position: absolute;
      inset: -8px;
    }
  }
  .x svg {
    width: 15px;
    height: 15px;
  }
  .body {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 0 18px 18px;
    display: grid;
    gap: 18px;
    align-content: start;
    font-size: 13.5px;
  }
  footer {
    display: flex;
    gap: 8px;
    padding: 12px 18px calc(12px + env(safe-area-inset-bottom, 0px));
    border-top: 1px solid var(--t-hair);
  }
  footer :global(.btn) {
    flex: 1;
  }
  @media (max-width: 560px) {
    dialog {
      width: 100%;
      height: auto;
      max-height: 86dvh;
      margin: auto 0 0;
    }
    .panel {
      max-height: 86dvh;
      border-radius: 16px 16px 0 0;
      box-shadow: none;
    }
    footer :global(.btn) {
      height: 40px;
    }
    @keyframes slide {
      from {
        opacity: 0;
        transform: translateY(28px);
      }
    }
  }
</style>
