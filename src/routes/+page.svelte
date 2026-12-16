<script lang="ts">
  // The homepage: the send sheet on one full screen, what Tessil does in a
  // grid of squares, then the explanation and the questions in full.

  import SendPanel from "$lib/components/SendPanel.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import SiteFooter from "$lib/components/SiteFooter.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import FeatureGrid from "$lib/components/v3/home/FeatureGrid.svelte";
  import { FORMS_ANNOUNCED, PORTALS_ANNOUNCED } from "$lib/config/launch";
  import { SITE_URL } from "$lib/config/site";
  import { page } from "$app/state";
  import { localeFromPath } from "$lib/i18n/locale";
  import { hrefFor } from "$lib/i18n/paths";
  import { homeMessages } from "$lib/i18n/messages/home";
  import { homeV3Messages } from "$lib/i18n/messages/homeV3";
  import { applicationNode, ORG_ID, organizationNode } from "$lib/seo/schema";

  // English at /, Dutch at /nl; the same page. See src/lib/i18n.
  const locale = $derived(localeFromPath(page.url.pathname));
  const t = $derived(homeMessages[locale]);
  const v = $derived(homeV3Messages[locale]);
  const href = (canonical: string) => hrefFor(canonical, locale);

  const homeSchema = $derived({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: "Tessil",
        publisher: { "@id": ORG_ID },
        url: SITE_URL,
        description: t.pageDescription,
        inLanguage: locale,
      },
      organizationNode(),
      applicationNode(t.schemaFeatures, t.pageDescription),
    ],
  });

  // The question behind "Or ask an AI". Written to invite criticism, not praise.
  const askLinks = $derived([
    { label: "ChatGPT", href: `https://chatgpt.com/?q=${encodeURIComponent(t.ask.prompt)}` },
    { label: "Claude", href: `https://claude.ai/new?q=${encodeURIComponent(t.ask.prompt)}` },
    { label: "Perplexity", href: `https://www.perplexity.ai/search?q=${encodeURIComponent(t.ask.prompt)}` },
  ]);
  // The key in the drawn link is new for every transfer, so it keeps changing.
  const KEY_GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz0123456789";
  let linkKey = $state("Yx2vQ8fLr0aZ");
  let keyHot = $state(false);
  $effect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let burst: ReturnType<typeof setInterval> | undefined;
    const every = setInterval(() => {
      let n = 0;
      keyHot = true;
      burst = setInterval(() => {
        linkKey = Array.from({ length: 12 }, () => KEY_GLYPHS[Math.floor(Math.random() * KEY_GLYPHS.length)]).join("");
        if (++n > 9) {
          clearInterval(burst);
          keyHot = false;
        }
      }, 45);
    }, 4200);
    return () => {
      clearInterval(every);
      clearInterval(burst);
    };
  });

  let askCopied = $state(false);
  async function copyAskPrompt() {
    try {
      await navigator.clipboard.writeText(t.ask.prompt);
      askCopied = true;
      setTimeout(() => (askCopied = false), 2000);
    } catch {
      // Clipboard refused; the text is on the page to select by hand.
    }
  }
</script>

<Seo title={t.pageTitle} description={t.pageDescription} path="/" structured={false} />

<svelte:head>
  {@html `<script type="application/ld+json">${JSON.stringify(homeSchema).replace(/</g, "\\u003c")}</script>`}
</svelte:head>

<div class="v3page">
  <div class="wrap">
    <main class="duo">
      <div class="col">
        <div class="info">
          <ul class="facts rise">{#each v.facts as fact (fact)}<li>{fact}</li>{/each}</ul>
          <h1 class="rise" class:long={locale === "nl"}>{v.headline} <em>{v.headlineRest}</em></h1>
          <p class="lead rise">{v.lead}</p>
          <div class="anat rise" aria-hidden="true">
            <div class="bar"><span class="a1">tessil.app/d/k3Rw9t2m</span><span class="a2" class:hot={keyHot}>#{linkKey}</span></div>
            <div class="caps"><span>{v.whereFiles}</span><span>{v.whereKey}</span></div>
          </div>
        </div>
      </div>
      <div class="col sheetcol rise"><SendPanel layout="sheet" {locale} returnTo={href("/")} stacked /></div>
    </main>

    <FeatureGrid {locale} />

    <section class="read">
      <h2>{t.explained.title}</h2>
      <div class="prose">
        <p>{t.explained.p1}</p>
        <p>{t.explained.p2Before} <a href={href("/verify")}>{t.explained.p2Link}</a> {t.explained.p2After}</p>
        <p>{t.explained.p3Before} <a href={href("/security")}>{t.explained.p3Link}</a>.</p>
        <p>{t.explained.p4Before} <a href={href("/compare")}>{t.explained.p4Link}</a>.</p>
        <p>{PORTALS_ANNOUNCED ? t.explained.p5Paid : t.explained.p5Free}</p>
      </div>
    </section>

    <section class="read">
      <h2>{t.faq.title}</h2>
      <div class="stack">
        <div class="faq">
          <details><summary>{t.faq.e2eQ}</summary><p>{t.faq.e2eA}</p></details>
          <details><summary>{t.faq.accountQ}</summary><p>{t.faq.accountA}</p></details>
          <details>
            <summary>{t.faq.differentQ}</summary>
            <p>{t.faq.differentA} <a href={href("/compare")}>{t.faq.differentLink}</a>.</p>
          </details>
          <details><summary>{t.faq.sizeQ}</summary><p>{t.faq.sizeA}</p></details>
          <details>
            <summary>{t.faq.freeQ}</summary>
            <p>
              {#if PORTALS_ANNOUNCED}
                {t.faq.freeA(FORMS_ANNOUNCED)} <a href={href("/pricing")}>{t.faq.freeLink}</a>.
              {:else}
                {t.faq.freeAFree}
              {/if}
            </p>
          </details>
          <details><summary>{t.faq.lastQ}</summary><p>{t.faq.lastA}</p></details>
        </div>

        <!-- A second opinion. Plain outbound links; the question is shown in full. -->
        <div class="ask">
          <h3>{t.ask.title}</h3>
          <p>{t.ask.body}</p>
          <blockquote>{t.ask.prompt}</blockquote>
          <div class="asklinks">
            {#each askLinks as link (link.label)}
              <a href={link.href} target="_blank" rel="noopener noreferrer">{t.ask.askWith(link.label)}</a>
            {/each}
            <button type="button" onclick={copyAskPrompt}>{askCopied ? t.ask.copied : t.ask.copy}</button>
          </div>
          <small>{t.ask.note}</small>
        </div>
      </div>
    </section>

    <section class="closing">
      <span class="ceyes" aria-hidden="true"><i></i><i></i></span>
      <h2>{v.closing.title} <em>{v.closing.titleRest}</em></h2>
      <Button kind="primary" size="lg" onclick={() => scrollTo({ top: 0, behavior: "smooth" })}>{v.closing.button}</Button>
    </section>

    <div class="footer"><SiteFooter current="home" /></div>
  </div>
</div>

<style>
  .v3page {
    overflow-x: clip;
    background: var(--t-paper);
    color: var(--t-ink);
    font-size: 14px;
    line-height: 1.45;
  }
  .wrap {
    max-width: 76rem;
    margin-inline: auto;
    padding: 0 max(16px, env(safe-area-inset-right, 0px)) 3rem max(16px, env(safe-area-inset-left, 0px));
  }

  /* The first screen. Each side is centred in a column as tall as the screen,
     so the sheet grows up and down around the same line and the words stay
     put. A sheet taller than the screen grows downwards only. */
  .duo {
    display: grid;
    grid-template-columns: minmax(0, 1fr) min(34rem, 100%);
    gap: 2rem 3.5rem;
    align-items: start;
    padding-block: 1.5rem 4rem;
  }
  .col {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: calc(100svh - var(--header-h, 4.25rem) - 5.5rem);
  }
  .info,
  .sheetcol :global(.sheet) {
    margin-block: auto;
  }
  .info {
    display: grid;
    gap: 1.25rem;
    min-width: 0;
  }
  /* The first screen rises in, one piece after another. */
  .rise {
    animation: rise 0.55s var(--t-appear) both;
  }
  h1.rise {
    animation-delay: 0.06s;
  }
  .lead.rise {
    animation-delay: 0.12s;
  }
  .anat.rise,
  .sheetcol.rise {
    animation-delay: 0.18s;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
  /* Three facts in one small bar. */
  .facts {
    justify-self: start;
    display: flex;
    flex-wrap: wrap;
    margin: 0;
    padding: 0;
    list-style: none;
    border-radius: 10px;
    background: var(--t-panel);
    box-shadow:
      inset 0 0 0 1px var(--t-hair),
      0 6px 12px -8px rgba(19, 20, 22, 0.1);
    font-size: 14px;
  }
  .facts li {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 32px;
    padding: 0 13px;
  }
  .facts li + li {
    box-shadow: inset 1px 0 0 var(--t-hair);
  }
  .facts li::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 1.5px;
    background: var(--t-green-mark);
  }
  h1 {
    font-size: clamp(2.3rem, 4.8vw, 4rem);
    font-weight: 520;
    letter-spacing: -0.04em;
    line-height: 1.03;
    text-wrap: balance;
  }
  /* Dutch runs longer. */
  h1.long {
    font-size: clamp(2.1rem, 4vw, 3.3rem);
  }
  h1 em {
    font-style: normal;
    color: color-mix(in srgb, var(--t-ink) 52%, var(--t-paper));
  }
  .lead {
    font-size: clamp(17px, 1.5vw, 19px);
    line-height: 1.5;
    color: color-mix(in srgb, var(--t-ink) 76%, var(--t-paper));
    max-width: 30rem;
    text-wrap: balance;
  }
  /* The link, drawn in its two parts. */
  .anat {
    justify-self: start;
    display: grid;
    gap: 7px;
    max-width: 100%;
    margin-top: 6px;
    font-variant-numeric: tabular-nums;
  }
  .bar {
    display: flex;
    align-items: center;
    min-height: 46px;
    padding: 0 14px;
    border-radius: 12px;
    background: var(--t-panel);
    box-shadow:
      inset 0 0 0 1px var(--t-hair),
      0 8px 16px -8px rgba(19, 20, 22, 0.1);
    font-size: clamp(14px, 1.3vw, 16.5px);
    font-weight: 520;
    letter-spacing: -0.01em;
    white-space: nowrap;
  }
  .a1 {
    color: color-mix(in srgb, var(--t-ink) 60%, var(--t-paper));
  }
  .a2 {
    margin-left: 2px;
    padding: 2px 5px;
    border-radius: 6px;
    background: color-mix(in srgb, var(--t-blue) 10%, transparent);
    transition: background-color 0.3s;
  }
  .a2.hot {
    background: color-mix(in srgb, var(--t-blue) 20%, transparent);
  }
  .caps {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 0 14px;
    font-size: 13.5px;
    color: color-mix(in srgb, var(--t-ink) 76%, var(--t-paper));
  }
  /* A little light behind the sheet. */
  .sheetcol {
    position: relative;
    isolation: isolate;
  }
  .sheetcol::before {
    content: "";
    position: absolute;
    z-index: -1;
    inset: -8% -35%;
    background: radial-gradient(closest-side, rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0));
    pointer-events: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .rise {
      animation: none;
    }
  }

  /* The long read: a heading on the left, the text in a readable column. */
  .read {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: 1.5rem 3rem;
    padding-block: 3.5rem;
    border-top: 1px solid var(--t-hair);
  }
  .read h2 {
    font-size: clamp(1.4rem, 2.6vw, 1.9rem);
    font-weight: 480;
    letter-spacing: -0.03em;
    line-height: 1.1;
    text-wrap: balance;
  }
  .prose,
  .stack {
    max-width: 42rem;
    display: grid;
    gap: 1rem;
  }
  .stack {
    gap: 2.5rem;
  }
  .prose p,
  .faq p,
  .ask p {
    font-size: 16px;
    line-height: 1.6;
    color: color-mix(in srgb, var(--t-ink) 78%, var(--t-paper));
  }
  /* The last word before the footer. */
  .closing {
    display: grid;
    justify-items: center;
    gap: 1.6rem;
    padding-block: clamp(4rem, 9vw, 7rem);
    border-top: 1px solid var(--t-hair);
    text-align: center;
  }
  .closing h2 {
    font-size: clamp(2rem, 5.4vw, 4rem);
    font-weight: 520;
    letter-spacing: -0.045em;
    line-height: 1;
    text-wrap: balance;
  }
  .closing em {
    font-style: normal;
    color: color-mix(in srgb, var(--t-ink) 52%, var(--t-paper));
  }
  .ceyes {
    display: flex;
    gap: 18px;
  }
  .ceyes i {
    width: 22px;
    height: 32px;
    border-radius: 50%;
    background: var(--t-ink);
    animation: cblink 4.3s infinite;
  }
  @keyframes cblink {
    0%,
    96%,
    100% {
      transform: scaleY(1);
    }
    98% {
      transform: scaleY(0.1);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .ceyes i {
      animation: none;
    }
  }
  .read a {
    color: var(--t-ink);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .faq {
    border-top: 1px solid var(--t-hair);
  }
  .faq details {
    border-bottom: 1px solid var(--t-hair);
  }
  .faq summary {
    list-style: none;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    padding: 13px 0;
    font-size: 15.5px;
    font-weight: 520;
    cursor: pointer;
  }
  .faq summary::-webkit-details-marker {
    display: none;
  }
  .faq summary::after {
    content: "";
    width: 7px;
    height: 7px;
    flex: none;
    margin-right: 4px;
    border: solid var(--t-ink-3);
    border-width: 0 1.6px 1.6px 0;
    transform: rotate(45deg) translate(-2px, -2px);
    transition: transform 0.15s;
  }
  .faq details[open] summary::after {
    transform: rotate(225deg) translate(-2px, -2px);
  }
  .faq summary:focus-visible,
  .ask button:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
    border-radius: 4px;
  }
  .faq details p {
    padding-bottom: 15px;
    animation: t-in 0.18s var(--t-appear);
  }
  .ask {
    display: grid;
    gap: 0.75rem;
  }
  .ask h3 {
    font-size: 17px;
    font-weight: 560;
    letter-spacing: -0.01em;
  }
  .ask blockquote {
    padding: 12px 14px;
    border-radius: 11px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair);
    font-size: 14px;
    line-height: 1.55;
  }
  .asklinks {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 18px;
    font-size: 14px;
  }
  .ask button {
    font: inherit;
    color: var(--t-ink-2);
    background: none;
    border: 0;
    padding: 0;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .ask small {
    font-size: 12px;
    color: var(--t-ink-2);
  }
  .footer :global(.foot) {
    margin-top: 0;
  }
  .footer :global(.cols) {
    border-top: 0;
    padding-top: 0;
  }
  .footer {
    padding-top: 3rem;
    border-top: 1px solid var(--t-hair);
  }

  @media (max-width: 900px) {
    .duo {
      grid-template-columns: 1fr;
      padding-block: 1.5rem 2.5rem;
    }
    .col {
      min-height: 0;
    }
    .col:first-child,
    .info {
      display: contents;
    }
    .facts {
      order: -4;
      flex-wrap: nowrap;
      font-size: 12px;
    }
    .facts li {
      gap: 6px;
      padding: 0 9px;
      white-space: nowrap;
    }
    h1 {
      order: -3;
    }
    .lead {
      order: -2;
    }
    .sheetcol {
      order: -1;
      width: 100%;
      max-width: 34rem;
      justify-self: center;
    }
    .read {
      grid-template-columns: 1fr;
      padding-block: 2.5rem;
    }
  }
</style>
