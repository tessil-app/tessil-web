<script lang="ts">
  // The homepage: the send sheet on one full screen, what Tessil does in a
  // grid of squares, then the explanation and the questions in full.

  import SendPanel from "$lib/components/SendPanel.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import SiteFooter from "$lib/components/SiteFooter.svelte";
  import FeatureGrid from "$lib/components/v3/home/FeatureGrid.svelte";
  import Status from "$lib/components/v3/Status.svelte";
  import { FORMS_ANNOUNCED, PORTALS_ANNOUNCED } from "$lib/config/launch";
  import { euro, PRO_PRICE } from "$lib/config/plans";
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
          {#if PORTALS_ANNOUNCED && FORMS_ANNOUNCED}
            <a class="news" href={href("/pricing")}>
              <b>{v.newsTag}</b>
              {v.news(euro(PRO_PRICE.monthly, locale))}
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
            </a>
          {/if}
          <h1>{v.headline} <em>{v.headlineRest}</em></h1>
          <p class="lead">{v.lead}</p>
          <div class="facts">{#each v.facts as fact (fact)}<Status>{fact}</Status>{/each}</div>
          <div class="anat" aria-hidden="true">
            <span class="a1">tessil.app/d/k3Rw9t2m<small>{v.whereFiles}</small></span>
            <span class="a2">#Yx2vQ8fLr0aZ<small>{v.whereKey}</small></span>
          </div>
        </div>
      </div>
      <div class="col sheetcol"><SendPanel layout="sheet" {locale} returnTo={href("/")} /></div>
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

    <div class="footer"><SiteFooter current="home" /></div>
  </div>
</div>

<style>
  .v3page {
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
  .news {
    justify-self: start;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 28px;
    padding: 3px 8px 3px 4px;
    border-radius: 9px;
    background: var(--t-panel);
    box-shadow: 0 0 0 1px var(--t-hair-2);
    font-size: 13px;
    color: var(--t-ink);
    text-decoration: none;
    transition: box-shadow 0.15s;
  }
  .news b {
    padding: 2px 7px;
    border-radius: 6px;
    background: var(--t-blue);
    color: #fff;
    font-size: 11.5px;
    font-weight: 600;
  }
  .news svg {
    width: 12px;
    height: 12px;
    color: var(--t-ink-3);
    transition: transform 0.15s;
  }
  @media (hover: hover) {
    .news:hover {
      box-shadow: 0 0 0 1px var(--t-ink-3);
    }
    .news:hover svg {
      transform: translateX(2px);
    }
  }
  .news:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  h1 {
    font-size: clamp(2rem, 4.2vw, 3.3rem);
    font-weight: 480;
    letter-spacing: -0.04em;
    line-height: 1.02;
    text-wrap: balance;
  }
  h1 em {
    font-style: normal;
    color: var(--t-ink-3);
  }
  .lead {
    font-size: 16px;
    color: var(--t-ink-2);
    max-width: 28rem;
    margin-top: -4px;
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 18px;
  }
  .anat {
    display: flex;
    flex-wrap: wrap;
    gap: 2px;
    font-size: 14.5px;
    font-variant-numeric: tabular-nums;
  }
  .anat span {
    display: grid;
    gap: 5px;
  }
  .a1 {
    color: var(--t-ink-3);
  }
  .a2 {
    font-weight: 560;
  }
  .anat small {
    font-size: 11.5px;
    font-weight: 400;
    padding-top: 4px;
    border-top: 1px solid var(--t-hair-2);
    color: var(--t-ink-2);
  }
  .a2 small {
    border-color: var(--t-blue);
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
    font-size: 15.5px;
    line-height: 1.6;
    color: var(--t-ink-2);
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
  .footer {
    padding-top: 2rem;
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
    .news {
      order: -4;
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
