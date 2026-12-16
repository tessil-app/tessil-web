<script lang="ts">
  // The header's page links. A soft fill glides to the link under the pointer.

  import { cn } from "$lib/utils";

  interface Props {
    links: { href: string; label: string; active: boolean }[];
    label: string;
    class?: string;
  }
  let { links, label, class: className }: Props = $props();

  let x = $state(0);
  let w = $state(0);
  let shown = $state(false);
  // The first move appears in place; later ones glide.
  let warm = $state(false);

  function over(e: PointerEvent) {
    if (e.pointerType !== "mouse") return;
    const el = e.currentTarget as HTMLElement;
    x = el.offsetLeft;
    w = el.offsetWidth;
    warm = shown;
    shown = true;
  }
</script>

<nav class={cn("links", className)} aria-label={label} onpointerleave={() => (shown = false)}>
  <span class="glide" class:shown class:warm style:--x="{x}px" style:--w="{w}px" aria-hidden="true"></span>
  {#each links as link (link.href)}
    <a href={link.href} aria-current={link.active ? "page" : undefined} onpointerenter={over}>{link.label}</a>
  {/each}
</nav>

<style>
  .links {
    position: relative;
    align-items: center;
    gap: 2px;
  }
  a {
    position: relative;
    display: inline-flex;
    align-items: center;
    height: 32px;
    padding: 0 11px;
    border-radius: 9px;
    font-size: 14px;
    color: color-mix(in srgb, var(--foreground) 68%, transparent);
    transition: color 0.15s ease-out;
  }
  a[aria-current="page"] {
    color: var(--foreground);
    font-weight: 520;
  }
  a:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
  }
  a:active {
    color: var(--foreground);
  }
  .glide {
    position: absolute;
    top: 0;
    left: 0;
    width: var(--w);
    height: 32px;
    border-radius: 9px;
    background: color-mix(in srgb, var(--foreground) 7%, transparent);
    opacity: 0;
    transform: translateX(var(--x));
    transition: opacity 0.15s ease-out;
    pointer-events: none;
  }
  .glide.shown {
    opacity: 1;
  }
  .glide.warm {
    transition:
      opacity 0.15s ease-out,
      transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1),
      width 0.2s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  @media (hover: hover) {
    a:hover {
      color: var(--foreground);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .glide.warm {
      transition: opacity 0.15s ease-out;
    }
  }
</style>
