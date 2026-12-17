<script lang="ts">
  // The grid of feature squares under the send sheet. Each tile shows its
  // feature working, in a small picture built from the real components.

  import { FORMS_ANNOUNCED, PORTALS_ANNOUNCED } from "$lib/config/launch";
  import { PLANS } from "$lib/config/plans";
  import type { Locale } from "$lib/i18n/locale";
  import { homeV3Messages } from "$lib/i18n/messages/homeV3";
  import { hrefFor } from "$lib/i18n/paths";
  import Button from "../Button.svelte";
  import FileGroup from "../FileGroup.svelte";
  import FileRow from "../FileRow.svelte";
  import ProBadge from "../ProBadge.svelte";
  import Segmented from "../Segmented.svelte";
  import Status from "../Status.svelte";

  let { locale = "en" }: { locale?: Locale } = $props();
  const t = $derived(homeV3Messages[locale]);
  const fromPrice = PLANS.find((p) => p.id === "pro")?.price?.monthly ?? 9;

  const GLYPH = "x9Kq2ZfL0aRw8tYv4mPd7sJc3hNb6eUg5ABCDEFHJ";
  const junk = (k: number) => Array.from({ length: 24 }, (_, i) => GLYPH[(i * 7 + k * 13) % GLYPH.length]).join("");

  let seen = $state(false);
  // The loops only run while the grid is on screen.
  let inView = false;
  // What the servers hold of the three files: names that keep scrambling.
  let held3 = $state([junk(1), junk(5), junk(9)]);
  // One clock for the loops in the tiles, in tenths of a second.
  // Starts on a frame that reads well when nothing moves.
  let n = $state(45);

  // Gone: a countdown that follows the chosen number of days.
  const DAYS = [1, 3, 7];
  let lasts = $state("0");
  const pad = (v: number) => String(v).padStart(2, "0");
  const left = $derived(DAYS[Number(lasts)] * 86400 - 9974 - Math.floor(n / 10));
  const daysLeft = $derived(Math.floor(left / 86400));
  const clock = $derived(`${pad(Math.floor((left % 86400) / 3600))}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`);

  // Password: typed, then the eyes open. 6 s.
  const pw = $derived(n % 60);
  const typed = $derived(Math.min(8, Math.max(0, Math.floor((pw - 6) / 3))));
  const opened = $derived(pw > 36);

  // Large files: an upload that drops and picks up. 14 s.
  const up = $derived(n % 140);
  const dropped = $derived(up > 52 && up < 82);
  const done = $derived(up > 126);
  const sent = $derived(up <= 52 ? up / 100 : dropped ? 0.52 : Math.min(1, 0.52 + (up - 82) / 90));

  // Check it yourself: ticks land one by one. 7 s.
  const chk = $derived(n % 70);
  // Stored in the EU: one tile of the ring lifts in turn.
  const lifted = $derived(Math.floor(n / 12) % 12);

  function watch(node: HTMLElement) {
    if (typeof IntersectionObserver === "undefined") {
      seen = true;
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView) seen = true;
      },
      { threshold: [0, 0.12] },
    );
    io.observe(node);
    return () => io.disconnect();
  }

  $effect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      seen = true;
      return;
    }
    const timers = [
      setInterval(() => {
        if (!inView || document.hidden) return;
        held3 = held3.map((name) => {
          const chars = [...name];
          for (let i = 0; i < 3; i++) {
            chars[Math.floor(Math.random() * chars.length)] = GLYPH[Math.floor(Math.random() * GLYPH.length)];
          }
          return chars.join("");
        });
      }, 130),
      setInterval(() => {
        if (inView && !document.hidden) n++;
      }, 100),
    ];
    return () => timers.forEach(clearInterval);
  });
</script>

<section class="feat">
  <h2>{t.gridTitle} <em>{t.gridTitleRest}</em></h2>
  <div class="bento" class:seen {@attach watch}>
    <article class="tile blue xl" style="--i:0">
      <div class="viz pair" aria-hidden="true">
        <div class="card back">
          <span class="cap">{t.onServers}</span>
          {#each held3 as name, i (i)}<div class="hrow"><i></i><span><b>{name}</b><em></em></span></div>{/each}
        </div>
        <div class="card front" inert>
          <span class="cap">{t.onScreen}</span>
          <FileGroup>
            {#each t.demo.files as f (f.name)}<FileRow name={f.name} meta={f.size} />{/each}
          </FileGroup>
        </div>
      </div>
      <h3>{t.tiles.locked.title}</h3>
      <p>{t.tiles.locked.body}</p>
    </article>
    <article class="tile" style="--i:1">
      <div class="viz col">
        <span class="runs">{t.tiles.gone.runsOut}</span>
        <span class="clock" aria-hidden="true">{#if daysLeft > 0}<small>{daysLeft} d</small>{/if}{clock}</span>
        <Segmented size="sm" label={t.tiles.gone.lasts} bind:value={lasts} options={t.tiles.gone.days.map((label, i) => ({ value: String(i), label }))} />
      </div>
      <h3>{t.tiles.gone.title}</h3>
      <p>{t.tiles.gone.body}</p>
    </article>
    <article class="tile" style="--i:2">
      <div class="viz col" aria-hidden="true">
        <span class="eyes" class:open={opened}><i></i><i></i></span>
        <span class="pw" class:ok={opened}>{#each Array(8) as _, i (i)}<i class:on={i < typed}></i>{/each}</span>
      </div>
      <h3>{t.tiles.password.title}</h3>
      <p>{t.tiles.password.body}</p>
    </article>
    <article class="tile wide" style="--i:3">
      <div class="viz big" aria-hidden="true" inert>
        <span class="huge">{done ? t.sent : `${Math.floor(sent * 100)}%`}</span>
        <div class="grow">
          <FileGroup>
            <FileRow
              name={t.tiles.large.file}
              meta={dropped ? t.dropped : t.tiles.large.of((sent * 4.2).toFixed(1), "4.2 GB")}
              state={done ? "sent" : dropped ? "held" : "sending"}
              progress={sent}
              rate={dropped || done ? undefined : "38 MB/s"}
            />
          </FileGroup>
        </div>
      </div>
      <h3>{t.tiles.large.title}</h3>
      <p>{t.tiles.large.body}</p>
    </article>
    {#if PORTALS_ANNOUNCED}
      <article class="tile wide two" style="--i:4">
        <div class="both" aria-hidden="true" inert>
          <div class="card front">
            <span class="cap"><strong>{t.demo.both.title}</strong><span class="st">{t.demo.both.open}</span></span>
            <FileGroup>
              {#each t.demo.both.mine as f (f.name)}<FileRow name={f.name} meta={f.size} />{/each}
              <div class="added"><FileRow name={t.demo.both.added.name} meta={t.demo.both.added.meta} /></div>
            </FileGroup>
          </div>
        </div>
        <h3>{t.tiles.twoWay.title}</h3>
        <p>{t.tiles.twoWay.body}</p>
      </article>
    {/if}
    {#if FORMS_ANNOUNCED}
      <article class="tile wide" style="--i:5">
        <span class="badge"><ProBadge /></span>
        <div class="viz forms" aria-hidden="true">
          <div class="pane ask">
            <span class="q">{t.tiles.forms.ask}</span>
            <ol>
              {#each t.tiles.forms.questions as q (q)}<li>{q}</li>{/each}
              <li>{t.tiles.forms.fileQuestion} <em>{t.tiles.forms.fileWord}</em></li>
            </ol>
          </div>
          <div class="pane got">
            <span class="q">{t.tiles.forms.answer}<Status kind="new" boxed>{t.tiles.forms.fresh}</Status></span>
            <ul>
              {#each t.tiles.forms.rows as row, i (row.name)}<li class:new={i < 2}><b>{row.name}</b><span>{row.meta}</span></li>{/each}
            </ul>
          </div>
        </div>
        <h3>{t.tiles.forms.title}</h3>
        <p>{t.tiles.forms.body}</p>
      </article>
    {/if}
    <article class="tile wide eu" style="--i:6">
      <div class="viz euring" aria-hidden="true">
        <div class="stars">
          {#each Array(12) as _, i (i)}<i style="--a:{i * 30}deg" class:lift={i === lifted}></i>{/each}
          <b>EU</b>
        </div>
      </div>
      <h3>{t.tiles.eu.title}</h3>
      <p>{t.tiles.eu.body}</p>
    </article>
    <article class="tile wide chk" style="--i:7">
      <div class="viz checks" aria-hidden="true">
        <div class="pane">
          {#each t.tiles.check.claims as claim, i (claim)}<span class:on={chk > 6 + i * 10}><i></i>{claim}</span>{/each}
        </div>
      </div>
      <h3>{t.tiles.check.title}</h3>
      <p>{t.tiles.check.body} <a href={hrefFor("/verify", locale)}>{t.tiles.check.link}</a></p>
    </article>
    {#if PORTALS_ANNOUNCED}
      <article class="tile ink full" style="--i:8">
        <div class="price"><ProBadge size="lg" /><span class="eur"><small>{t.tiles.plan.from}</small>€{fromPrice}<small>{t.tiles.plan.perMonth}</small></span></div>
        <h3>{t.tiles.plan.title}</h3>
        <p>{t.tiles.plan.body}</p>
        <Button kind="primary" href={hrefFor("/pricing", locale)}>{t.tiles.plan.cta}</Button>
      </article>
    {/if}
  </div>
</section>

<style>
  .feat {
    display: grid;
    gap: 1.75rem;
    padding-block: 4.5rem 3rem;
    color: var(--t-ink);
  }
  h2 {
    font-size: clamp(1.7rem, 3.6vw, 2.9rem);
    font-weight: 480;
    letter-spacing: -0.04em;
    line-height: 1.04;
    text-wrap: balance;
  }
  h2 em {
    font-style: normal;
    color: var(--t-ink-3);
  }
  .bento {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }
  .tile {
    position: relative;
    aspect-ratio: 1;
    min-width: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 3px;
    padding: 18px;
    border-radius: 22px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair);
    opacity: 0;
    transform: translateY(16px) scale(0.985);
    transition:
      opacity 0.45s,
      transform 0.55s var(--t-appear);
    transition-delay: calc(var(--i) * 50ms);
  }
  .seen .tile {
    opacity: 1;
    transform: none;
  }
  .wide {
    grid-column: span 2;
    aspect-ratio: 2.042 / 1;
  }
  .xl {
    grid-column: span 2;
    grid-row: span 2;
  }
  .tile h3 {
    font-size: 17px;
    font-weight: 560;
    letter-spacing: -0.02em;
    line-height: 1.15;
  }
  .xl h3 {
    font-size: 24px;
  }
  .tile p {
    font-size: 13px;
    color: var(--t-ink-2);
    max-width: 32ch;
  }
  .blue {
    background: radial-gradient(120% 90% at 15% 0%, #3f6aff 0%, #1b4dff 52%, #153ee0 100%);
    color: #fff;
    box-shadow: none;
  }
  .blue p {
    color: rgba(255, 255, 255, 0.8);
  }
  .ink {
    background: var(--t-strong);
    color: var(--t-on-strong);
    box-shadow: none;
    align-items: flex-start;
  }
  .ink p {
    color: color-mix(in srgb, var(--t-on-strong) 70%, transparent);
    margin-bottom: 10px;
  }
  .viz {
    position: absolute;
    inset: 18px 18px 84px;
    display: grid;
    place-items: center;
    transition: transform 0.25s var(--t-move);
  }
  .xl .viz {
    inset: 26px 26px 150px;
    place-items: center start;
  }
  @media (hover: hover) {
    .tile:hover .viz {
      transform: scale(1.04);
    }
  }
  .badge {
    position: absolute;
    top: 14px;
    right: 14px;
    z-index: 1;
  }
  /* Cards built from the real file rows, layered and running off the tile. */
  .card {
    position: absolute;
    border-radius: 14px;
    color: var(--t-ink);
    transition: transform 0.35s var(--t-move);
  }
  .card .cap {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 34px;
    padding: 0 12px;
    font-size: 12.5px;
    font-weight: 520;
    white-space: nowrap;
  }
  .front {
    padding: 0 6px 6px;
    background: var(--t-panel);
  }
  .front .cap {
    padding: 0 6px;
    color: var(--t-ink-2);
  }
  .pair {
    display: block;
  }
  @media (min-width: 1100px) {
    .pair {
      zoom: 1.22;
    }
  }
  .pair .front {
    left: 0;
    top: 0;
    width: min(21rem, 70%);
    box-shadow:
      0 1px 1px rgba(8, 20, 90, 0.2),
      0 14px 22px -8px rgba(8, 20, 90, 0.35),
      0 36px 56px -20px rgba(8, 20, 90, 0.5);
  }
  .pair .back {
    left: 40%;
    top: 21%;
    width: 80%;
    background: rgba(255, 255, 255, 0.1);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22);
    color: #fff;
  }
  .back .cap {
    justify-content: flex-end;
    padding-right: 28%;
    color: rgba(255, 255, 255, 0.92);
  }
  .hrow {
    display: flex;
    align-items: center;
    gap: 11px;
    height: 46px;
    padding: 0 12px;
    border-top: 1px solid rgba(255, 255, 255, 0.16);
  }
  .hrow i {
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 7px;
    background: rgba(255, 255, 255, 0.16);
  }
  .hrow span {
    display: grid;
    gap: 5px;
    min-width: 0;
  }
  .hrow b {
    font-size: 13.5px;
    font-weight: 520;
    letter-spacing: 0.01em;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .hrow em {
    width: 48px;
    height: 5px;
    border-radius: 3px;
    background: rgba(255, 255, 255, 0.3);
  }
  .both {
    position: absolute;
    inset: 0;
  }
  .both .front {
    left: 47%;
    top: 20px;
    width: 30rem;
    box-shadow:
      inset 0 0 0 1px var(--t-hair),
      0 1px 1px rgba(19, 20, 22, 0.05),
      0 10px 18px -6px rgba(19, 20, 22, 0.1),
      0 30px 48px -18px rgba(19, 20, 22, 0.22);
  }
  .both .cap strong {
    font-size: 13.5px;
    font-weight: 560;
    color: var(--t-ink);
  }
  .st {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .st::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 1.5px;
    background: var(--t-green-mark);
  }
  /* A file someone else adds slides into the list, again and again. */
  .added {
    overflow: hidden;
    background: color-mix(in srgb, var(--t-blue) 5%, transparent);
    animation: added 7s var(--t-move) infinite;
  }
  .added :global(.frow) {
    border-radius: 0 0 9px 9px;
  }
  @keyframes added {
    0%,
    10% {
      max-height: 0;
      opacity: 0;
    }
    18%,
    90% {
      max-height: 60px;
      opacity: 1;
    }
    100% {
      max-height: 0;
      opacity: 0;
    }
  }
  @media (hover: hover) {
    .tile:hover .pair,
    .tile:hover .both {
      transform: none;
    }
    .tile:hover .front {
      transform: translate(-3px, -5px);
    }
    .tile:hover .back {
      transform: translate(7px, 5px);
    }
    .tile:hover .forms,
    .tile:hover .euring {
      transform: none;
    }
    .tile:hover .got {
      transform: translate(3px, -4px);
    }
    .tile:hover .checks {
      transform: none;
    }
    .tile:hover .checks .pane {
      transform: rotate(0deg) translateY(-3px);
    }
  }
  .col {
    align-content: center;
    gap: 12px;
  }
  /* Gone. */
  .runs {
    margin-bottom: -8px;
    font-size: 12.5px;
    color: var(--t-ink-2);
  }
  .clock {
    display: flex;
    align-items: baseline;
    gap: 8px;
    font-size: clamp(1.7rem, 3vw, 2.5rem);
    font-weight: 520;
    letter-spacing: -0.04em;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }
  .clock small {
    font-size: 0.5em;
    letter-spacing: 0;
    color: var(--t-ink-2);
  }
  /* Password. */
  .eyes {
    display: flex;
    gap: 16px;
    height: 30px;
    align-items: center;
  }
  .eyes i {
    width: 26px;
    height: 5px;
    border-radius: 99px;
    background: var(--t-ink);
    transition:
      height 0.2s var(--t-move),
      width 0.2s var(--t-move);
  }
  .eyes.open i {
    width: 20px;
    height: 30px;
    border-radius: 50%;
  }
  .pw {
    display: flex;
    gap: 7px;
    padding: 13px 16px;
    border-radius: 11px;
    box-shadow: inset 0 0 0 1px var(--t-hair-2);
    transition: box-shadow 0.2s;
  }
  .pw.ok {
    box-shadow: inset 0 0 0 1.5px var(--t-green-mark);
  }
  .pw i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--t-sink);
    transition: background-color 0.1s;
  }
  .pw i.on {
    background: var(--t-ink);
  }
  /* Large files. */
  .big {
    grid-template-columns: auto minmax(0, 1fr);
    gap: 20px;
  }
  .grow {
    width: 100%;
  }
  .huge {
    min-width: 3.1ch;
    font-size: clamp(2.6rem, 5.6vw, 4.6rem);
    font-weight: 520;
    letter-spacing: -0.06em;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  /* Forms. */
  .wide .forms {
    grid-template-columns: 1fr 1.3fr;
    gap: 10px;
    align-items: start;
    inset: 18px 18px 78px;
    padding-right: 44px;
  }
  .pane {
    display: grid;
    gap: 8px;
    width: 100%;
    padding: 12px 14px;
    border-radius: 14px;
    background: var(--t-panel);
    box-shadow:
      inset 0 0 0 1px var(--t-hair),
      0 1px 1px rgba(19, 20, 22, 0.05),
      0 16px 28px -12px rgba(19, 20, 22, 0.16);
    font-size: 12.5px;
    transition: transform 0.35s var(--t-move);
  }
  .pane .q {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 13.5px;
    font-weight: 560;
  }
  .pane ol,
  .pane ul {
    display: grid;
    gap: 5px;
    margin: 0;
    padding: 0;
    list-style: none;
    counter-reset: q;
  }
  .pane li {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ask li {
    counter-increment: q;
  }
  .ask li::before {
    content: counter(q);
    margin-right: 7px;
    color: var(--t-ink-3);
  }
  .ask em {
    font-style: normal;
    color: var(--t-ink-3);
  }
  .got li {
    display: flex;
    justify-content: space-between;
    gap: 8px;
  }
  .got li b {
    font-size: inherit;
    font-weight: 520;
    letter-spacing: 0;
  }
  .got li span {
    color: var(--t-ink-2);
  }
  .got li.new b::before {
    content: "";
    display: inline-block;
    width: 6px;
    height: 6px;
    margin-right: 7px;
    border-radius: 1.5px;
    background: var(--t-blue);
    vertical-align: 2px;
  }
  /* Stored in the EU. */
  .wide .euring {
    inset: 0 0 0 54%;
  }
  .eu h3,
  .eu p {
    max-width: 52%;
  }
  .stars {
    position: relative;
    display: grid;
    place-items: center;
    width: 180px;
    height: 180px;
  }
  .stars b {
    font-size: 32px;
    font-weight: 560;
    letter-spacing: -0.04em;
  }
  .stars i {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 19px;
    height: 19px;
    margin: -9.5px;
    border-radius: 5px;
    background: var(--t-ink);
    transform: rotate(var(--a)) translateY(-76px) rotate(calc(var(--a) * -1 + 4deg));
    transition:
      transform 0.5s var(--t-move),
      background-color 0.3s;
  }
  .stars i.lift {
    background: var(--t-blue);
    transform: rotate(var(--a)) translateY(-90px) rotate(calc(var(--a) * -1 + 10deg));
  }
  /* Check it yourself. */
  /* The claims on a card in the right half, the words on the left. */
  .wide .checks {
    inset: 0 22px 0 46%;
  }
  .checks .pane {
    gap: 11px;
    padding: 18px 20px;
    transform: rotate(-1.5deg);
  }
  .chk h3,
  .chk p {
    max-width: 44%;
  }
  .checks span {
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 14.5px;
    font-weight: 520;
    color: var(--t-ink-3);
    transition: color 0.2s;
  }
  .checks i {
    width: 18px;
    height: 18px;
    border-radius: 5px;
    box-shadow: inset 0 0 0 1.5px var(--t-hair-2);
    transition:
      background-color 0.2s,
      transform 0.25s var(--t-move);
  }
  .checks .on {
    color: var(--t-ink);
  }
  .checks .on i {
    background: var(--t-green-mark)
      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 18' fill='none' stroke='%23fff' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4.5 9.5 7.5 12.5 13.5 6'/%3E%3C/svg%3E")
      center / 100%;
    box-shadow: none;
    transform: scale(1.08);
  }
  .tile p a {
    color: var(--t-ink);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  /* The plan, across the whole grid. */
  .full {
    grid-column: 1 / -1;
    aspect-ratio: auto;
    min-height: 13rem;
  }
  .price {
    position: absolute;
    top: 18px;
    left: 18px;
    right: 18px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }
  .eur {
    display: flex;
    align-items: baseline;
    gap: 6px;
    font-size: clamp(34px, 4.4vw, 54px);
    font-weight: 480;
    letter-spacing: -0.04em;
    line-height: 0.9;
    font-variant-numeric: tabular-nums;
  }
  .eur small {
    font-size: 13px;
    font-weight: 400;
    letter-spacing: 0;
    opacity: 0.7;
  }
  @media (max-width: 760px) {
    .bento {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .wide {
      aspect-ratio: 2 / 1.15;
    }
    .xl {
      aspect-ratio: 1 / 1.05;
    }
    /* Every tile takes the full width, so its sentence stays readable. */
    .tile:not(.xl, .full) {
      grid-column: span 2;
      aspect-ratio: auto;
      min-height: 15.5rem;
    }
    .tile:has(.checks),
    .tile:has(.forms) {
      min-height: 18.5rem;
    }
    .tile.chk .checks {
      inset: 14px 14px 112px;
    }
    .chk h3,
    .chk p {
      max-width: none;
    }
    .tile.eu .euring {
      inset: 0 10px 0 56%;
    }
    .eu h3,
    .eu p {
      max-width: 57%;
    }
    .wide .forms {
      grid-template-columns: 1fr;
      padding-right: 40px;
    }
    .ask {
      display: none;
    }
    .stars {
      scale: 0.56;
    }
    .huge {
      min-width: 0;
    }
    .two h3,
    .two p {
      max-width: 46%;
    }
    .both .front {
      left: 51%;
      top: 14px;
    }
    .viz,
    .wide .viz {
      inset: 14px 14px 100px;
    }
    .wide .forms {
      inset: 14px 14px 112px;
    }
    .xl .viz {
      inset: 20px 20px 150px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .tile {
      opacity: 1;
      transform: none;
    }
    .added {
      animation: none;
    }
    .card,
    .pane,
    .stars i {
      transition: none;
    }
  }
</style>
