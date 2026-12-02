// How parts of a sheet come and go: they grow open and fade in, so nothing pops.

import { cubicOut } from "svelte/easing";
import type { TransitionConfig } from "svelte/transition";

/** Height, margin and padding open up while the content fades in. */
export function unfold(node: Element, { duration = 240 }: { duration?: number } = {}): TransitionConfig {
  const style = getComputedStyle(node);
  const height = parseFloat(style.height);
  const props = ["paddingTop", "paddingBottom", "marginTop", "marginBottom", "borderTopWidth", "borderBottomWidth"] as const;
  const from = props.map((p) => parseFloat(style[p]));
  const names = ["padding-top", "padding-bottom", "margin-top", "margin-bottom", "border-top-width", "border-bottom-width"];
  return {
    duration,
    easing: cubicOut,
    css: (t) =>
      `overflow: hidden; height: ${t * height}px; opacity: ${Math.min(1, t * 1.6)};` +
      names.map((n, i) => `${n}: ${t * from[i]}px;`).join(""),
  };
}
