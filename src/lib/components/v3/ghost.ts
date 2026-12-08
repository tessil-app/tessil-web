// The ghost: one drawing, rebuilt every frame from a blend of its moments.
// Design notes: docs/design/design-language-v3.md, section 6.

export type GhostState = "idle" | "locking" | "sending" | "sent" | "asleep" | "trouble" | "gone";

const NS = "http://www.w3.org/2000/svg";
const el = (parent: Element, name: string, attrs: Record<string, string | number>) => {
const n = document.createElementNS(NS, name);
for (const k in attrs) n.setAttribute(k, String(attrs[k]));
parent.append(n);
return n;
};
let reduce = false;

// How it floats in each moment. Everything is blended, so it eases from one to the next.
const P: Record<string, Record<string, number | string>> = {
  idle:     { bob: 3,   pace: 1.7, hem: 3,   amp: 1,   lean: 0,  dx: 0, dy: 0,  solid: 1,    dash: 0, echo: 0, alpha: 1,   look: 0,   eyes: "open" },
  locking:  { bob: 1,   pace: 1.7, hem: 1.2, amp: .7,  lean: 0,  dx: 0, dy: 0,  solid: .06,  dash: 1, echo: 0, alpha: 1,   look: 0,   eyes: "shut" },
  sending:  { bob: 2.5, pace: 5,   hem: 9,   amp: 1,   lean: 9,  dx: 5, dy: -4, solid: 1,    dash: 0, echo: 1, alpha: 1,   look: 2.4, eyes: "open" },
  sent:     { bob: 2,   pace: 1.7, hem: 2,   amp: 1,   lean: 0,  dx: 0, dy: 0,  solid: 1,    dash: 0, echo: 0, alpha: 1,   look: 0,   eyes: "glad" },
  asleep:   { bob: 1.6, pace: .9,  hem: .8,  amp: .8,  lean: -6, dx: 0, dy: 3,  solid: 1,    dash: 0, echo: 0, alpha: 1,   look: 0,   eyes: "sleep" },
  trouble:  { bob: .8,  pace: 1.2, hem: .6,  amp: .45, lean: -8, dx: 0, dy: 5,  solid: 1,    dash: 0, echo: 0, alpha: 1,   look: 0,   eyes: "sad" },
  gone:     { bob: 4,   pace: 1,   hem: 1.5, amp: 1,   lean: 3,  dx: 0, dy: -7, solid: 1,    dash: 0, echo: 0, alpha: .22, look: 0,   eyes: "open" },
};
const STATES = Object.keys(P), NUM = ["bob", "pace", "hem", "amp", "lean", "dx", "dy", "solid", "dash", "echo", "alpha", "look"];
const CUT: Record<string, { L: number; R: number; top: number; base: number; r: number; fold: number; line: number; period: number; amp: number; ex: number[]; ey: number; rx: number; ry: number; mark: number }> = {
  regular: { L: 30, R: 90, top: 20, base: 96, r: 8, fold: 22, line: 4.5, period: 20, amp: 4.5, ex: [49, 71], ey: 54, rx: 5, ry: 7, mark: 3.6 },
  small:   { L: 26, R: 94, top: 13, base: 98, r: 9, fold: 27, line: 9,   period: 34, amp: 6,   ex: [46.5, 73.5], ey: 55, rx: 6.5, ry: 9, mark: 6.5 },
};

function ghost(svg: SVGSVGElement) {
  svg.setAttribute("viewBox", "0 0 120 120");
  const c = CUT[svg.dataset.cut || "regular"], e = c.rx + 1.2, bare = "bare" in svg.dataset;
  const shadow = bare ? null : el(svg, "ellipse", { cx: 60, cy: 114, ry: 3.2, fill: "var(--t-sink)" });
  const root = el(svg, "g", {});
  const echo = [0, 1].map(() => el(root, "path", { fill: "var(--t-g-line)" }));
  const body = el(root, "path", { fill: "var(--t-g-fill)", stroke: "var(--t-g-line)", "stroke-width": c.line, "stroke-linejoin": "round" });
  const dash = el(root, "path", { fill: "none", stroke: "var(--t-g-line)", "stroke-width": c.line, "stroke-linejoin": "round", "stroke-linecap": "round", "stroke-dasharray": `${c.line * 1.2} ${c.line * 1.7}` });
  const fold = el(root, "path", { d: `M${c.R - c.fold} ${c.top}V${c.top + c.fold}H${c.R}Z`, fill: "var(--t-g-fold)", stroke: "var(--t-g-crease)", "stroke-width": c.line, "stroke-linejoin": "round" });
  const open = c.ex.map((cx) => el(root, "ellipse", { cy: c.ey, rx: c.rx, fill: "var(--t-g-eye)" }));
  const mark = (d: string, stroke: string) => el(root, "path", { d, fill: "none", stroke, "stroke-width": c.mark, "stroke-linecap": "round", "stroke-linejoin": "round" });
  const [a, b] = c.ex, y = c.ey;
  const faces: Record<string, Element> = {
    shut: mark(`M${a - e} ${y + 1}h${2 * e}M${b - e} ${y + 1}h${2 * e}`, "var(--t-g-line)"),
    glad: mark(`M${a - e} ${y + 3}q${e} ${-e * 1.7} ${2 * e} 0M${b - e} ${y + 3}q${e} ${-e * 1.7} ${2 * e} 0`, "var(--t-g-eye)"),
    sleep: mark(`M${a - e} ${y}q${e} ${e * 1.3} ${2 * e} 0M${b - e} ${y}q${e} ${e * 1.3} ${2 * e} 0`, "var(--t-g-eye)"),
    sad: mark(`M${a - e} ${y + 2.5}l${2 * e} -5M${b - e} ${y - 2.5}l${2 * e} 5`, "var(--t-g-eye)"),
  };
  const w = Object.fromEntries(STATES.map((s) => [s, s === svg.dataset.state ? 1 : 0]));
  let phase = Math.random() * 6, last = 0;
  return (t: number, dt: number) => {
    const k = reduce ? 1 : 1 - Math.exp(-dt * 6);
    for (const s of STATES) w[s] += ((s === svg.dataset.state ? 1 : 0) - w[s]) * k;
    const v: Record<string, number> = {}; for (const n of NUM) { v[n] = 0; for (const s of STATES) v[n] += w[s] * (P[s][n] as number); }
    const face: Record<string, number> = {}; for (const s of STATES) face[P[s].eyes as string] = (face[P[s].eyes as string] || 0) + w[s];
    phase += dt * v.hem;
    const hem = (x: number) => c.base + c.amp * v.amp * Math.sin(((x - c.L) / c.period) * Math.PI * 2 + phase);
    let d = `M${c.L} ${hem(c.L).toFixed(2)}L${c.L} ${c.top + c.r}Q${c.L} ${c.top} ${c.L + c.r} ${c.top}L${c.R - c.fold} ${c.top}L${c.R} ${c.top + c.fold}`;
    for (let x = c.R; x >= c.L; x -= 2) d += `L${x} ${hem(x).toFixed(2)}`;
    d += "Z";
    const bob = v.bob * Math.sin(t * v.pace) + v.dy;
    root.setAttribute("transform", `translate(${v.dx.toFixed(2)} ${bob.toFixed(2)}) rotate(${v.lean.toFixed(2)} 60 60)`);
    root.setAttribute("opacity", v.alpha.toFixed(3));
    body.setAttribute("d", d); dash.setAttribute("d", d);
    body.setAttribute("fill-opacity", v.solid.toFixed(3)); body.setAttribute("stroke-opacity", (1 - v.dash).toFixed(3));
    dash.setAttribute("opacity", v.dash.toFixed(3)); dash.setAttribute("stroke-dashoffset", (-t * 14).toFixed(2));
    fold.setAttribute("opacity", (1 - 0.75 * v.dash).toFixed(3));
    echo.forEach((n, i) => { n.setAttribute("d", d); n.setAttribute("transform", `translate(${(-(i + 1) * 13 * v.echo).toFixed(2)} ${((i + 1) * 1.5 * Math.sin(t * 5 - i - 1) * v.echo).toFixed(2)})`); n.setAttribute("opacity", (v.echo * (i ? 0.08 : 0.17)).toFixed(3)); });
    const blink = w.idle > 0.6 && (t + phase * 0) % 4.1 < 0.13 ? 0.7 : c.ry;
    const look = v.look + w.idle * 2 * Math.sin(t * 0.8) * (Math.sin(t * 0.31) > 0 ? 1 : 0);
    open.forEach((n, i) => { n.setAttribute("cx", (c.ex[i] + look).toFixed(2)); n.setAttribute("ry", String(blink)); n.setAttribute("opacity", Math.max(0, 2 * (face.open || 0) - 1).toFixed(3)); });
    for (const f in faces) faces[f].setAttribute("opacity", Math.max(0, 2 * (face[f] || 0) - 1).toFixed(3));
    if (shadow) { shadow.setAttribute("rx", Math.max(8, 24 - bob * 0.8).toFixed(2)); shadow.setAttribute("opacity", (v.alpha * (1 - 0.7 * v.dash)).toFixed(3)); shadow.setAttribute("cx", (60 + v.dx).toFixed(2)); }
  };
}


type Tick = (t: number, dt: number) => void;
const live = new Map<SVGSVGElement, Tick>();
let raf = 0;
let last = 0;

function frame(now: number) {
const dt = Math.min(0.05, (now - last) / 1000);
last = now;
for (const tick of live.values()) tick(reduce ? 1 : now / 1000, reduce ? 0 : dt);
raf = live.size && !reduce ? requestAnimationFrame(frame) : 0;
}

/** Draw a ghost into an svg that carries data-state, data-cut and data-bare. */
export function mountGhost(svg: SVGSVGElement): () => void {
reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
svg.replaceChildren();
live.set(svg, ghost(svg) as Tick);
if (!raf) {
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
return () => {
  live.delete(svg);
};
}

/** Redraw once, for when a state changes under reduced motion. */
export function nudgeGhosts() {
if (reduce && !raf) raf = requestAnimationFrame(frame);
}
