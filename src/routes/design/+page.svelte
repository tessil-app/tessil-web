<script lang="ts">
  // The design language, shown with the real components. Rules:
  // docs/design/design-language-v3.md.

  import { page } from "$app/state";
  import Seo from "$lib/components/Seo.svelte";
  import SiteFooter from "$lib/components/SiteFooter.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import FileGroup from "$lib/components/v3/FileGroup.svelte";
  import FileRow from "$lib/components/v3/FileRow.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import Segmented from "$lib/components/v3/Segmented.svelte";
  import Sheet from "$lib/components/v3/Sheet.svelte";
  import Status from "$lib/components/v3/Status.svelte";
  import Switch from "$lib/components/v3/Switch.svelte";
  import Tick from "$lib/components/v3/Tick.svelte";
  import { localeFromPath } from "$lib/i18n/locale";
  import { designMessages } from "$lib/i18n/messages/design";

  const locale = $derived(localeFromPath(page.url.pathname));
  const t = $derived(designMessages[locale]);

  const MOODS = ["idle", "drag", "sending", "sent", "shut", "trouble", "gone"] as const;
  type Mood = (typeof MOODS)[number];
  let mood = $state<Mood>("idle");

  const LIGHT = [
    { key: "paper", hex: "#f4f4f0" },
    { key: "panel", hex: "#ffffff" },
    { key: "ink", hex: "#131416" },
    { key: "ink2", hex: "#5c6166" },
    { key: "blue", hex: "#1b4dff" },
    { key: "green", hex: "#17925a" },
    { key: "amber", hex: "#b06a00" },
    { key: "red", hex: "#c4342d" },
  ] as const;
  const DARK = [
    { key: "paper", hex: "#0d0e10" },
    { key: "panel", hex: "#17191c" },
    { key: "ink", hex: "#f1f2f3" },
    { key: "blue", hex: "#1b4dff" },
  ] as const;

  let copied = $state<string | null>(null);
  async function copy(hex: string, id: string) {
    try {
      await navigator.clipboard.writeText(hex);
      copied = id;
      setTimeout(() => (copied = copied === id ? null : copied), 1400);
    } catch {
      // Clipboard refused; the value is on the page to select by hand.
    }
  }

  // A file that keeps sending, for the sheet and the progress example.
  let sent = $state(0.35);
  $effect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => (sent = sent >= 1.15 ? 0.05 : sent + 0.01), 90);
    return () => clearInterval(id);
  });
  const percent = $derived(Math.floor(Math.min(1, sent) * 100));

  let fieldValue = $state("");
  let emailOn = $state(true);
  let ticked = $state(true);
  let lasts = $state("1");
  let working = $state(false);
  function lock() {
    working = true;
    setTimeout(() => (working = false), 1600);
  }
</script>

<Seo title={t.seoTitle} description={t.description} path="/design" />

<div class="dz">
  <div class="wrap">
    <header class="top">
      <h1>{t.title} <em>{t.titleRest}</em></h1>
      <p class="lead">{t.lead}</p>
    </header>

    <section class="sec duo">
      <div class="say">
        <h2>{t.sheet.title}</h2>
        <p>{t.sheet.body}</p>
        <div class="moods" role="group" aria-label={t.sheet.pick}>
          {#each MOODS as m (m)}
            <button type="button" aria-pressed={mood === m} onclick={() => (mood = m)}>{t.sheet.moods[m].name}</button>
          {/each}
        </div>
        {#key mood}<p class="moodline t-in">{t.sheet.moods[mood].line}</p>{/key}
        <h3>{t.sheet.foldTitle}</h3>
        <p>{t.sheet.fold}</p>
      </div>
      <div class="stage">
        <Sheet {mood} title={t.sheet.moods[mood].name} stacked>
          <FileGroup>
            <FileRow
              name={t.sheet.sample}
              meta="212 MB"
              state={mood === "sending" ? "sending" : mood === "sent" ? "sent" : mood === "trouble" ? "stopped" : "ready"}
              progress={mood === "sent" ? 1 : Math.min(1, sent)}
              mark={mood === "sending" ? `${percent}%` : mood === "sent" ? t.pieces.sentWord : ""}
            />
          </FileGroup>
        </Sheet>
      </div>
    </section>

    <section class="sec">
      <div class="say wide">
        <h2>{t.colour.title}</h2>
        <p>{t.colour.body}</p>
      </div>
      <h3 class="rowname">{t.colour.light}</h3>
      <div class="swatches">
        {#each LIGHT as c (c.key)}
          <button type="button" class="sw" onclick={() => copy(c.hex, `l-${c.key}`)}>
            <i style:background={c.hex} class:edge={c.key === "paper" || c.key === "panel"}></i>
            <b>{t.colour.names[c.key].name}</b>
            <span>{t.colour.names[c.key].role}</span>
            {#key copied === `l-${c.key}`}<code class="t-in">{copied === `l-${c.key}` ? t.colour.copied : c.hex}</code>{/key}
          </button>
        {/each}
      </div>
      <h3 class="rowname">{t.colour.dark}</h3>
      <div class="swatches night">
        {#each DARK as c (c.key)}
          <button type="button" class="sw" onclick={() => copy(c.hex, `d-${c.key}`)}>
            <i style:background={c.hex}></i>
            <b>{t.colour.names[c.key].name}</b>
            <span>{t.colour.names[c.key].role}</span>
            {#key copied === `d-${c.key}`}<code class="t-in">{copied === `d-${c.key}` ? t.colour.copied : c.hex}</code>{/key}
          </button>
        {/each}
      </div>
      <p class="note">{t.colour.darkNote}</p>
    </section>

    <section class="sec duo">
      <div class="say">
        <h2>{t.type.title}</h2>
        <p>{t.type.body}</p>
        <dl class="specs">
          {#each t.type.rows as row (row.name)}<div><dt>{row.name}</dt><dd>{row.spec}</dd></div>{/each}
        </dl>
      </div>
      <div class="specimen">
        <span class="aa" aria-hidden="true">Aa</span>
        <p class="big">{t.type.sample}</p>
        <p class="nums"><span>{t.type.numbers}</span> 0123456789 · 136 / 212 MB · {percent}%</p>
      </div>
    </section>

    <section class="sec">
      <div class="say wide">
        <h2>{t.pieces.title}</h2>
        <p>{t.pieces.body}</p>
      </div>
      <div class="cards">
        <article class="card span">
          <h3>{t.pieces.buttons}</h3>
          <p>{t.pieces.buttonsNote}</p>
          <div class="row">
            <Button kind="primary" {working} ghost="locking" onclick={lock}>{working ? t.pieces.working : t.pieces.kinds.primary}</Button>
            <Button kind="strong">{t.pieces.kinds.strong}</Button>
            <Button kind="secondary">{t.pieces.kinds.secondary}</Button>
            <Button kind="soft">{t.pieces.kinds.soft}</Button>
            <Button kind="plain">{t.pieces.kinds.plain}</Button>
            <Button kind="careful">{t.pieces.kinds.careful}</Button>
            <Button kind="final">{t.pieces.kinds.final}</Button>
          </div>
        </article>
        <article class="card">
          <h3>{t.pieces.inputs}</h3>
          <p>{t.pieces.inputsNote}</p>
          <div class="stack">
            <Field label={t.pieces.fieldLabel} hint={t.pieces.fieldHint} placeholder={t.pieces.fieldValue} bind:value={fieldValue} />
            <div class="line">
              <span id="dz-lasts">{t.pieces.lasts}</span>
              <Segmented
                size="sm"
                label={t.pieces.lasts}
                bind:value={lasts}
                options={t.pieces.lastsOptions.map((label, i) => ({ value: String(i), label }))}
              />
            </div>
            <div class="line">
              <span id="dz-mail">{t.pieces.switchLabel}</span>
              <Switch bind:checked={emailOn} labelledby="dz-mail" />
            </div>
            <Tick bind:checked={ticked}>{t.pieces.tick}</Tick>
          </div>
        </article>
        <article class="card">
          <h3>{t.pieces.status}</h3>
          <p>{t.pieces.statusNote}</p>
          <div class="stack">
            <div class="row">
              <Status kind="ok" boxed>{t.pieces.statuses.ok}</Status>
              <Status kind="warn" boxed>{t.pieces.statuses.warn}</Status>
              <Status kind="bad" boxed>{t.pieces.statuses.bad}</Status>
              <Status kind="new" boxed>{t.pieces.statuses.fresh}</Status>
              <Status kind="off" boxed>{t.pieces.statuses.off}</Status>
            </div>
            <Notice kind="warn" title={t.pieces.noticeTitle}>{t.pieces.notice}</Notice>
          </div>
        </article>
        <article class="card span">
          <h3>{t.pieces.progress}</h3>
          <p>{t.pieces.progressNote}</p>
          <FileGroup>
            <FileRow name={t.pieces.files[0].name} meta={t.pieces.files[0].size} state="sent" progress={1} mark={t.pieces.sentWord} />
            <FileRow
              name={t.pieces.files[1].name}
              meta={t.pieces.files[1].size}
              state={sent >= 1 ? "sent" : "sending"}
              progress={Math.min(1, sent)}
              rate="38 MB/s"
              mark={sent >= 1 ? t.pieces.sentWord : `${percent}%`}
            />
          </FileGroup>
        </article>
      </div>
    </section>

    <section class="sec">
      <div class="say wide"><h2>{t.rules.title}</h2></div>
      <ol class="rules">
        {#each t.rules.items as rule, i (rule.name)}
          <li><span>{i + 1}</span><b>{rule.name}</b><p>{rule.body}</p></li>
        {/each}
      </ol>
    </section>

    <section class="sec duo">
      <div class="say">
        <h2>{t.words.title}</h2>
        <p>{t.words.body}</p>
      </div>
      <table class="pairs">
        <thead><tr><th>{t.words.us}</th><th>{t.words.not}</th></tr></thead>
        <tbody>
          {#each t.words.pairs as pair (pair.us)}<tr><td>{pair.us}</td><td>{pair.not}</td></tr>{/each}
        </tbody>
      </table>
    </section>

    <p class="src">{t.source} <a href="https://github.com/tessil-app/tessil-web/tree/main/src/lib/components/v3">{t.sourceLink}</a></p>

    <div class="footer"><SiteFooter current="design" /></div>
  </div>
</div>

<style>
  .dz {
    overflow-x: clip;
    background: var(--t-paper);
    color: var(--t-ink);
    font-size: 16px;
    line-height: 1.5;
  }
  .wrap {
    max-width: 68rem;
    margin-inline: auto;
    padding: 0 max(16px, env(safe-area-inset-right, 0px)) 3rem max(16px, env(safe-area-inset-left, 0px));
  }
  .top {
    display: grid;
    gap: 1.1rem;
    padding-block: clamp(3rem, 9vw, 6.5rem) clamp(2rem, 5vw, 3.5rem);
    animation: rise 0.55s var(--t-appear) both;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
  h1 {
    font-size: clamp(2.3rem, 5.4vw, 4.25rem);
    font-weight: 520;
    letter-spacing: -0.04em;
    line-height: 1.02;
    text-wrap: balance;
  }
  h1 em {
    font-style: normal;
    color: color-mix(in srgb, var(--t-ink) 52%, var(--t-paper));
  }
  .lead {
    max-width: 38rem;
    font-size: clamp(17px, 1.6vw, 19px);
    color: color-mix(in srgb, var(--t-ink) 76%, var(--t-paper));
    text-wrap: pretty;
  }
  .sec {
    display: grid;
    gap: 1.5rem;
    padding-block: clamp(2.5rem, 6vw, 4.5rem);
    border-top: 1px solid var(--t-hair);
  }
  .duo {
    grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
    gap: 2rem 4rem;
    align-items: center;
  }
  .say {
    display: grid;
    gap: 0.85rem;
    align-content: start;
    max-width: 30rem;
  }
  .say.wide {
    max-width: 40rem;
  }
  h2 {
    font-size: clamp(1.6rem, 3vw, 2.25rem);
    font-weight: 520;
    letter-spacing: -0.035em;
    line-height: 1.1;
  }
  h3 {
    margin-top: 0.6rem;
    font-size: 17px;
    font-weight: 560;
    letter-spacing: -0.015em;
  }
  .say p,
  .card p,
  .note {
    color: color-mix(in srgb, var(--t-ink) 76%, var(--t-paper));
    text-wrap: pretty;
  }

  /* The sheet and its moods. */
  .moods {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 0.4rem;
  }
  .moods button {
    height: 32px;
    padding: 0 12px;
    border: 0;
    border-radius: 9px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair-2);
    font: inherit;
    font-size: 14px;
    font-weight: 520;
    color: var(--t-ink);
    cursor: pointer;
    transition:
      background-color 0.15s,
      color 0.15s,
      transform 0.12s var(--t-move);
  }
  .moods button[aria-pressed="true"] {
    background: var(--t-strong);
    color: var(--t-on-strong);
    box-shadow: none;
  }
  .moods button:active {
    transform: scale(0.98);
  }
  .moods button:focus-visible,
  .sw:focus-visible,
  .src a:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .moodline {
    min-height: 3em;
    font-size: 15px;
  }
  .stage {
    position: relative;
    isolation: isolate;
    justify-self: center;
    width: min(30rem, 100%);
    padding-block: 1rem;
  }
  .stage::before {
    content: "";
    position: absolute;
    z-index: -1;
    inset: -30% -40%;
    background: radial-gradient(closest-side, rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0));
    pointer-events: none;
  }

  /* Colour. */
  .rowname {
    margin: 0;
    font-size: 14px;
    font-weight: 520;
    color: color-mix(in srgb, var(--t-ink) 76%, var(--t-paper));
  }
  .swatches {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 12px;
  }
  .sw {
    display: grid;
    gap: 2px;
    padding: 8px 8px 12px;
    border: 0;
    border-radius: 16px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair);
    font: inherit;
    text-align: left;
    color: var(--t-ink);
    cursor: pointer;
    transition: transform 0.2s var(--t-move);
  }
  .sw i {
    display: block;
    height: 5.5rem;
    margin-bottom: 8px;
    border-radius: 10px;
  }
  .sw i.edge {
    box-shadow: inset 0 0 0 1px var(--t-hair);
  }
  .sw b,
  .sw span,
  .sw code {
    padding-inline: 6px;
  }
  .sw b {
    font-size: 15px;
    font-weight: 560;
  }
  .sw span {
    font-size: 13.5px;
    color: color-mix(in srgb, var(--t-ink) 76%, var(--t-paper));
  }
  .sw code {
    margin-top: 4px;
    font: inherit;
    font-size: 13.5px;
    font-variant-numeric: tabular-nums;
  }
  @media (hover: hover) {
    .sw:hover {
      transform: translateY(-3px);
    }
  }
  .night .sw {
    background: #17191c;
    box-shadow: none;
    color: #f1f2f3;
  }
  .night .sw span {
    color: #a3a8ad;
  }
  .night .sw i {
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
  }
  .note {
    font-size: 14px;
  }

  /* Type. */
  .specs {
    margin: 0.4rem 0 0;
    display: grid;
  }
  .specs div {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 9px 0;
    border-top: 1px solid var(--t-hair);
    font-size: 14.5px;
  }
  .specs dt {
    font-weight: 520;
  }
  .specs dd {
    margin: 0;
    color: color-mix(in srgb, var(--t-ink) 76%, var(--t-paper));
    font-variant-numeric: tabular-nums;
  }
  .specimen {
    position: relative;
    overflow: hidden;
    display: grid;
    gap: 1rem;
    align-content: end;
    min-height: 22rem;
    padding: 1.75rem;
    border-radius: 22px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair);
  }
  .aa {
    position: absolute;
    top: -2.2rem;
    right: 1rem;
    font-size: 13rem;
    font-weight: 520;
    letter-spacing: -0.06em;
    line-height: 1;
    color: color-mix(in srgb, var(--t-ink) 7%, transparent);
  }
  .big {
    position: relative;
    max-width: 16ch;
    font-size: clamp(1.7rem, 3.2vw, 2.4rem);
    font-weight: 520;
    letter-spacing: -0.035em;
    line-height: 1.06;
  }
  .nums {
    position: relative;
    font-size: 15px;
    font-variant-numeric: tabular-nums;
  }
  .nums span {
    margin-right: 8px;
    color: color-mix(in srgb, var(--t-ink) 76%, var(--t-paper));
  }

  /* The pieces. */
  .cards {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .card {
    display: grid;
    gap: 6px;
    align-content: start;
    min-width: 0;
    padding: 1.4rem;
    border-radius: 22px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair);
  }
  .card.span {
    grid-column: 1 / -1;
  }
  .card h3 {
    margin: 0;
  }
  .card p {
    margin-bottom: 0.8rem;
    font-size: 14.5px;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .stack {
    display: grid;
    gap: 14px;
  }
  .line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    font-size: 13.5px;
    font-weight: 520;
  }

  /* Rules. */
  .rules {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 1.75rem 2.5rem;
  }
  .rules li {
    display: grid;
    gap: 4px;
    align-content: start;
    padding-top: 14px;
    border-top: 1px solid var(--t-hair-2);
  }
  .rules span {
    font-size: 13.5px;
    font-variant-numeric: tabular-nums;
    color: color-mix(in srgb, var(--t-ink) 60%, var(--t-paper));
  }
  .rules b {
    font-size: 17px;
    font-weight: 560;
    letter-spacing: -0.015em;
    line-height: 1.25;
  }
  .rules p {
    font-size: 15px;
    color: color-mix(in srgb, var(--t-ink) 76%, var(--t-paper));
  }

  /* Words. */
  .pairs {
    width: 100%;
    border-collapse: collapse;
    font-size: 15px;
  }
  .pairs th {
    padding: 0 0 8px;
    text-align: left;
    font-size: 13.5px;
    font-weight: 520;
    color: color-mix(in srgb, var(--t-ink) 76%, var(--t-paper));
  }
  .pairs td {
    padding: 11px 12px 11px 0;
    border-top: 1px solid var(--t-hair);
    vertical-align: top;
  }
  .pairs td:first-child {
    font-weight: 520;
  }
  .pairs td:last-child {
    width: 34%;
    color: color-mix(in srgb, var(--t-ink) 60%, var(--t-paper));
    text-decoration: line-through;
    text-decoration-color: color-mix(in srgb, var(--t-red) 60%, transparent);
  }
  .src {
    padding-block: 2rem;
    border-top: 1px solid var(--t-hair);
    font-size: 15px;
    color: color-mix(in srgb, var(--t-ink) 76%, var(--t-paper));
  }
  .src a {
    color: var(--t-ink);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .footer {
    padding-top: 2rem;
    border-top: 1px solid var(--t-hair);
  }

  @media (max-width: 860px) {
    .duo {
      grid-template-columns: 1fr;
    }
    .swatches {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .cards {
      grid-template-columns: 1fr;
    }
    .rules {
      grid-template-columns: 1fr;
      gap: 1.25rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .top {
      animation: none;
    }
    .sw {
      transition: none;
    }
  }
</style>
