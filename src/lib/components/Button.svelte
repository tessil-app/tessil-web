<script lang="ts">
  import { cn } from "$lib/utils";
  import type { Snippet } from "svelte";
  import type {
    HTMLAnchorAttributes,
    HTMLButtonAttributes,
  } from "svelte/elements";

  type Variant = "primary" | "secondary" | "ghost" | "destructive";

  interface BaseProps {
    variant?: Variant;
    fullWidth?: boolean;
    iconOnly?: boolean;
    class?: string;
    children: Snippet;
  }

  type ButtonProps = BaseProps &
    Omit<HTMLButtonAttributes, "class"> & { href?: undefined };
  type AnchorProps = BaseProps &
    Omit<HTMLAnchorAttributes, "class" | "type"> & { href: string };

  type Props = ButtonProps | AnchorProps;

  let {
    variant = "primary",
    fullWidth = true,
    iconOnly = false,
    href,
    class: className,
    children,
    ...rest
  }: Props = $props();

  const base =
    "inline-flex items-center justify-center gap-2 text-sm font-medium transition-[background-color,color,border-color,scale] duration-150 ease-out active:scale-[0.98] disabled:active:scale-100 hover:cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

  const radiusFor: Record<Variant, string> = {
    primary: "rounded-md",
    secondary: "rounded-md",
    ghost: "rounded-md",
    destructive: "rounded-md",
  };

  const variants: Record<Variant, string> = {
    primary:
      "bg-primary hover:bg-[color-mix(in_srgb,var(--primary)_90%,black)] active:bg-[color-mix(in_srgb,var(--primary)_80%,black)] disabled:bg-muted disabled:text-muted-foreground text-primary-foreground",
    secondary:
      "bg-card hover:bg-accent disabled:bg-muted text-secondary-foreground shadow-[inset_0_0_0_1px_var(--input)] disabled:shadow-none",
    ghost:
      "bg-transparent hover:bg-accent text-muted-foreground hover:text-foreground",
    destructive:
      "bg-destructive/10 hover:bg-destructive/15 text-destructive-foreground",
  };

  const sizing = $derived(
    // 32px tall with the 20px line of text-sm.
    iconOnly ? "p-1.5" : "py-1.5 px-3",
  );
  const widthClass = $derived(fullWidth && !iconOnly ? "w-full" : "");
</script>

{#if href}
  <a
    {href}
    class={cn(
      base,
      radiusFor[variant],
      sizing,
      variants[variant],
      widthClass,
      className,
    )}
    {...rest as HTMLAnchorAttributes}
  >
    {@render children()}
  </a>
{:else}
  {@const buttonRest = rest as HTMLButtonAttributes}
  <button
    type={buttonRest.type ?? "button"}
    class={cn(
      base,
      radiusFor[variant],
      sizing,
      variants[variant],
      widthClass,
      className,
    )}
    {...buttonRest}
  >
    {@render children()}
  </button>
{/if}
