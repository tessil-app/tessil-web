<script lang="ts">
  // One shape, seven kinds. A screen has at most one primary.

  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes, HTMLButtonAttributes } from "svelte/elements";
  import Ghost from "./Ghost.svelte";
  import type { GhostState } from "./ghost";

  type Kind = "primary" | "strong" | "secondary" | "soft" | "plain" | "careful" | "final";

  interface Base {
    kind?: Kind;
    size?: "sm" | "md" | "lg";
    wide?: boolean;
    /** Square, for a single icon. Give it an aria-label. */
    icon?: boolean;
    /** Shows the ghost in place of the icon and ignores presses. */
    working?: boolean;
    ghost?: GhostState;
    /** The id of a file input. The button is then a label for it, so the
        browser opens the file chooser itself. */
    picks?: string;
    class?: string;
    children: Snippet;
  }
  type Props =
    | (Base & Omit<HTMLButtonAttributes, "class"> & { href?: undefined })
    | (Base & Omit<HTMLAnchorAttributes, "class" | "type"> & { href: string });

  let {
    kind = "secondary",
    size = "md",
    wide = false,
    icon = false,
    working = false,
    ghost = "sending",
    picks,
    href,
    class: className = "",
    children,
    ...rest
  }: Props = $props();

  const cls = $derived(
    `btn ${kind} ${size} ${wide ? "wide" : ""} ${icon ? "icon" : ""} ${working ? "working" : ""} ${className}`,
  );
  const ghostSize = $derived(size === "sm" ? 16 : size === "lg" ? 22 : 18);
  const tone = $derived(kind === "primary" || kind === "final" ? "onblue" : "current");
</script>

{#snippet inner()}
  {#if working}<Ghost state={ghost} size={ghostSize} cut="small" bare {tone} />{/if}
  {@render children()}
{/snippet}

{#if picks}
  <!-- A label, so the click is the browser's own; it still has to act as a button for the keyboard. -->
  <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
  <label
    for={picks}
    class={cls}
    role="button"
    tabindex="0"
    onkeydown={(e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      document.getElementById(picks)?.click();
    }}
  >
    {@render inner()}
  </label>
{:else if href}
  <a {href} class={cls} {...rest as HTMLAnchorAttributes}>{@render inner()}</a>
{:else}
  {@const r = rest as HTMLButtonAttributes}
  <button type={r.type ?? "button"} class={cls} aria-busy={working || undefined} {...r}>
    {@render inner()}
  </button>
{/if}

<style>
  .btn {
    position: relative;
    --bg: var(--t-panel);
    --bg-h: var(--bg);
    --bg-p: var(--bg);
    --fg: var(--t-ink);
    --edge: transparent;
    height: 32px;
    padding: 0 12px;
    border: 0;
    border-radius: 9px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    flex: none;
    font: inherit;
    font-size: 13.5px;
    font-weight: 520;
    letter-spacing: -0.005em;
    white-space: nowrap;
    text-decoration: none;
    cursor: pointer;
    background: var(--bg);
    color: var(--fg);
    box-shadow: inset 0 0 0 1px var(--edge);
    transition:
      background-color 0.15s,
      color 0.15s,
      transform 0.12s var(--t-move);
  }
  .btn :global(svg:not(.ghost)) {
    width: 16px;
    height: 16px;
    flex: none;
  }
  @media (hover: hover) {
    .btn:hover {
      background: var(--bg-h);
      color: var(--fg-h, var(--fg));
    }
  }
  .btn:active {
    background: var(--bg-p);
    transform: scale(0.98);
  }
  .btn:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .btn:disabled {
    background: var(--t-sink);
    color: var(--t-ink-3);
    box-shadow: none;
    cursor: not-allowed;
    transform: none;
  }
  .working {
    pointer-events: none;
  }
  .primary {
    --bg: var(--t-blue);
    --bg-h: color-mix(in srgb, var(--t-blue) 90%, #000);
    --bg-p: color-mix(in srgb, var(--t-blue) 80%, #000);
    --fg: var(--t-on-blue);
  }
  .strong {
    --bg: var(--t-strong);
    --bg-h: color-mix(in srgb, var(--t-strong) 86%, var(--t-paper));
    --bg-p: color-mix(in srgb, var(--t-strong) 92%, #000);
    --fg: var(--t-on-strong);
  }
  .secondary {
    --bg-h: color-mix(in srgb, var(--t-ink) 4%, var(--t-panel));
    --bg-p: color-mix(in srgb, var(--t-ink) 8%, var(--t-panel));
    --edge: var(--t-hair-2);
  }
  .soft {
    --bg: color-mix(in srgb, var(--t-ink) 6%, transparent);
    --bg-h: color-mix(in srgb, var(--t-ink) 10%, transparent);
    --bg-p: color-mix(in srgb, var(--t-ink) 14%, transparent);
  }
  .plain {
    --bg: transparent;
    --bg-h: color-mix(in srgb, var(--t-ink) 6%, transparent);
    --bg-p: color-mix(in srgb, var(--t-ink) 10%, transparent);
    --fg: var(--t-ink-2);
    --fg-h: var(--t-ink);
  }
  .careful {
    --bg: color-mix(in srgb, var(--t-red) 10%, transparent);
    --bg-h: color-mix(in srgb, var(--t-red) 16%, transparent);
    --bg-p: color-mix(in srgb, var(--t-red) 22%, transparent);
    --fg: var(--t-red);
  }
  .final {
    --bg: var(--t-red-fill);
    --bg-h: color-mix(in srgb, var(--t-red-fill) 90%, #000);
    --bg-p: color-mix(in srgb, var(--t-red-fill) 80%, #000);
    --fg: #fff;
  }
  .sm {
    height: 26px;
    padding: 0 9px;
    border-radius: 7px;
    font-size: 12.5px;
    gap: 5px;
  }
  .lg {
    height: 40px;
    padding: 0 16px;
    border-radius: 11px;
    font-size: 14.5px;
    gap: 8px;
  }
  /* A thumb gets more room than the eye sees: at least 40 px high. */
  @media (pointer: coarse) {
    .btn::after {
      content: "";
      position: absolute;
      inset: -4px 0;
    }
    .btn.sm::after {
      inset: -7px 0;
    }
    .btn.icon.sm::after {
      inset: -7px;
    }
  }
  .icon {
    width: 32px;
    padding: 0;
  }
  .icon.sm {
    width: 26px;
  }
  .icon.lg {
    width: 40px;
  }
  .wide {
    width: 100%;
  }
</style>
