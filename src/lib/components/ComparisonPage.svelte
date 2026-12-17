<script lang="ts">
  // Shared template for every comparison page in every locale. The English and
  // Dutch routes differ only in the data and the paths they hand in, so the
  // markup lives here once and adding a locale stays a content change.
  import PageLayout from "$lib/components/PageLayout.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import SiteFooter from "$lib/components/SiteFooter.svelte";
  import "$lib/components/v3/tokens.css";
  import Button from "$lib/components/v3/Button.svelte";
  import IconTranslateRegular from "phosphor-icons-svelte/IconTranslateRegular.svelte";
  import type { Cell, Comparison } from "$lib/compare/comparisons";
  import { SITE_URL } from "$lib/config/site";
  import { compareStrings } from "$lib/i18n/messages";
  import { HTML_LANG, type Locale } from "$lib/i18n/locale";
  import { CHOOSE } from "$lib/compare/choose";
  import { LAST_VERIFIED_ISO } from "$lib/compare/comparisons";
  import { RECEIVING_VERIFIED_ISO } from "$lib/compare/receiving";
  import { homeMessages } from "$lib/i18n/messages/home";
  import { APP_ID, applicationNode, ORG_ID, organizationNode } from "$lib/seo/schema";
  import { comparisonMarkdownPath } from "$lib/seo/agentText";

  let {
    comparison,
    locale,
    basePath,
    homePath,
    indexPath,
    others,
    lastVerified,
    ctaPrimaryHref,
    ctaSecondaryHref,
    canonicalPath,
    altPath,
  }: {
    comparison: Comparison;
    locale: Locale;
    /** Path prefix for sibling comparisons, e.g. "/compare". */
    basePath: string;
    /** Home for this locale. */
    homePath: string;
    /** The comparison index for this locale. Omitted while a locale has none. */
    indexPath?: string;
    others: { slug: string; heading: string }[];
    lastVerified: string;
    /** Where "send a file" goes. */
    ctaPrimaryHref: string;
    ctaSecondaryHref: string;
    /** The English address of this comparison; the head tags work out the rest from it. */
    canonicalPath: string;
    /** The same page in the other language, when it exists. */
    altPath?: string;
  } = $props();

  const c = $derived(comparison);
  const t = $derived(compareStrings[locale]);
  const path = $derived(`${basePath}/${c.slug}`);
  const canonical = $derived(`${SITE_URL}${path}`);
  // Keyed by the English slug, which the English address ends in.
  const choose = $derived(CHOOSE[canonicalPath.split("/").pop() ?? ""]?.[locale]);
  const verifiedIso = $derived(
    c.verifiedIso ?? (c.kind && c.kind !== "send" ? RECEIVING_VERIFIED_ISO : LAST_VERIFIED_ISO),
  );

  // Breadcrumb + FAQ structured data, prerendered into the static HTML.
  const jsonLd = $derived(
    JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          "@id": canonical,
          url: canonical,
          name: c.metaTitle,
          description: c.metaDescription,
          inLanguage: HTML_LANG[locale],
          dateModified: verifiedIso,
          isPartOf: { "@id": `${SITE_URL}/#website` },
          publisher: { "@id": ORG_ID },
          about: [{ "@id": APP_ID }, { "@type": "SoftwareApplication", name: c.competitor }],
        },
        organizationNode(),
        applicationNode(homeMessages[locale].schemaFeatures),
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: t.breadcrumbHome,
              item: `${SITE_URL}${homePath}`,
            },
            ...(indexPath
              ? [
                  {
                    "@type": "ListItem",
                    position: 2,
                    name: t.breadcrumbCompare,
                    item: `${SITE_URL}${indexPath}`,
                  },
                ]
              : []),
            {
              "@type": "ListItem",
              position: indexPath ? 3 : 2,
              name: c.heading,
              item: canonical,
            },
          ],
        },
        {
          "@type": "FAQPage",
          inLanguage: HTML_LANG[locale],
          mainEntity: c.faq.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        },
      ],
    }).replace(/</g, "\\u003c"),
  );
</script>

<Seo
  title={c.metaTitle}
  description={c.metaDescription}
  path={canonicalPath}
  structured={false}
/>

<svelte:head>
  <link rel="alternate" type="text/markdown" href={`${SITE_URL}${comparisonMarkdownPath(c.slug)}`} />
  {@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

{#snippet cell(v: Cell)}
  {#if typeof v === "boolean"}
    <span class="mark" class:yes={v} aria-hidden="true"></span><span class="sr-only">{v ? t.yes : t.no}</span>
  {:else}{v}{/if}
{/snippet}

<PageLayout width="site">
  <div class="mb-8 flex items-center justify-between gap-4">
    <nav class="text-sm text-muted-foreground" aria-label="Breadcrumb">
      <a
        href={homePath}
        class="hover:text-foreground transition-colors duration-200 ease-out"
        >{t.breadcrumbHome}</a
      >
      <span class="mx-2" aria-hidden="true">/</span>
      {#if indexPath}
        <a
          href={indexPath}
          class="hover:text-foreground transition-colors duration-200 ease-out"
          >{t.breadcrumbCompare}</a
        >
        <span class="mx-2" aria-hidden="true">/</span>
      {/if}
      <span class="text-foreground">{c.shortName}</span>
    </nav>

    {#if altPath}
      <a
        href={altPath}
        hreflang={locale === "en" ? "nl" : "en"}
        class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card/60 px-3 py-1.5 text-xs text-muted-foreground transition-colors duration-200 ease-out hover:bg-card hover:text-foreground focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span class="inline-flex" aria-hidden="true">
          <IconTranslateRegular class="size-4" />
        </span>
        {t.otherLanguage}
      </a>
    {/if}
  </div>

  <div class="t3 cmp">
    <header class="head">
      <h1>{c.heading}</h1>
      <p>{c.summary}</p>
    </header>

    <div class="panel">
      <table>
        <caption class="sr-only">{t.tableCaption(c.competitor)}</caption>
        <thead>
          <tr>
            <th scope="col"><span class="sr-only">{t.feature}</span></th>
            <th scope="col"><i class="sq" aria-hidden="true"></i>Tessil</th>
            <th scope="col">{c.competitor}</th>
          </tr>
        </thead>
        <tbody>
          {#each c.rows as row (row.label)}
            <tr>
              <th scope="row">{row.label}</th>
              <td>{@render cell(row.tessil)}</td>
              <td>{@render cell(row.competitor)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="fine">{t.lastVerified(c.competitor, lastVerified)}</p>

    {#if choose}
      <section class="choose" aria-label={t.chooseHeading}>
        <div class="card">
          <h2>{t.chooseThem(c.competitor)}</h2>
          <ul>
            {#each choose.them as item (item)}<li>{item}</li>{/each}
          </ul>
        </div>
        <div class="card">
          <h2>{t.chooseTessil}</h2>
          <ul>
            {#each choose.tessil as item (item)}<li>{item}</li>{/each}
          </ul>
          <div class="go">
            <Button kind="primary" href={ctaPrimaryHref}>{c.cta?.label ?? t.ctaPrimary}</Button>
            <Button kind="secondary" href={ctaSecondaryHref}>{t.ctaSecondary}</Button>
          </div>
        </div>
      </section>
    {/if}

    <section class="read">
      <h2>{t.backgroundHeading}</h2>
      <div class="text">
        {#each c.intro as paragraph (paragraph)}<p>{paragraph}</p>{/each}
      </div>
      <h2>{t.verdictHeading}</h2>
      <div class="text">
        {#each c.verdict as paragraph (paragraph)}<p>{paragraph}</p>{/each}
        {#if !choose}
          <div class="go">
            <Button kind="primary" href={ctaPrimaryHref}>{c.cta?.label ?? t.ctaPrimary}</Button>
            <Button kind="secondary" href={ctaSecondaryHref}>{t.ctaSecondary}</Button>
          </div>
        {/if}
      </div>
      <h2>{t.faqHeading}</h2>
      <div class="faq">
        {#each c.faq as item (item.q)}
          <details>
            <summary>{item.q}<span aria-hidden="true">+</span></summary>
            <p>{item.a}</p>
          </details>
        {/each}
      </div>
    </section>
  </div>

  <!-- Other comparisons -->
  {#if others.length > 0}
    <section class="mt-14">
      <h2 class="text-sm font-medium text-muted-foreground">{t.moreHeading}</h2>
      <ul class="mt-3 flex flex-wrap gap-2">
        {#each others as o (o.slug)}
          <li>
            <a
              href="{basePath}/{o.slug}"
              class="inline-block rounded-full border border-border bg-card/60 px-3.5 py-1.5 text-sm text-foreground transition-colors duration-200 ease-out hover:bg-card focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {o.heading}
            </a>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <SiteFooter />
</PageLayout>

<style>
  .cmp {
    color: var(--t-ink);
  }
  .head {
    display: grid;
    gap: 1.25rem 3rem;
    align-items: end;
  }
  h1 {
    font-size: clamp(2.4rem, 5.6vw, 4.25rem);
    font-weight: 600;
    letter-spacing: -0.04em;
    line-height: 1;
  }
  .head p {
    font-size: 19px;
    line-height: 1.45;
    color: var(--t-ink-2);
    max-width: 30rem;
  }
  .panel {
    margin-top: 3rem;
    border-radius: 20px;
    background: var(--t-panel);
    box-shadow: var(--t-shadow);
    padding: 0.5rem 0;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
    font-size: 15.5px;
  }
  th,
  td {
    padding: 1.05rem 1.5rem;
    vertical-align: middle;
    width: 35%;
  }
  tr > :first-child {
    width: 30%;
    padding-left: 1.75rem;
  }
  tbody tr {
    border-top: 1px solid var(--t-hair);
    transition: background-color 150ms;
  }
  thead th {
    font-size: 17px;
    font-weight: 600;
  }
  tbody th {
    font-weight: 550;
  }
  .sq {
    display: inline-block;
    width: 11px;
    height: 11px;
    margin-right: 0.5rem;
    border-radius: 3px;
    background: var(--t-blue);
  }
  .mark {
    display: inline-block;
    position: relative;
    width: 18px;
    height: 18px;
    border-radius: 5px;
    background: var(--t-sink);
    vertical-align: middle;
  }
  .mark:not(.yes)::after {
    content: "";
    position: absolute;
    left: 5px;
    right: 5px;
    top: 8px;
    height: 2px;
    border-radius: 1px;
    background: var(--t-ink-3);
  }
  .mark.yes {
    background: var(--t-ink);
  }
  .mark.yes::after {
    content: "";
    position: absolute;
    left: 6px;
    top: 3px;
    width: 5px;
    height: 9px;
    border: solid var(--t-panel);
    border-width: 0 2px 2px 0;
    transform: rotate(40deg);
  }
  .fine {
    margin-top: 0.9rem;
    font-size: 13px;
    color: var(--t-ink-3);
  }
  .choose {
    margin-top: 4rem;
    display: grid;
    gap: 1rem;
  }
  .card {
    display: flex;
    flex-direction: column;
    border-radius: 20px;
    background: var(--t-panel);
    box-shadow: var(--t-shadow);
    padding: 2rem;
  }
  .card h2,
  .read h2 {
    font-size: 26px;
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1.15;
  }
  .card ul {
    margin-top: 1.25rem;
    display: grid;
    gap: 0.75rem;
    max-width: 30rem;
    font-size: 17px;
    line-height: 1.4;
    color: color-mix(in srgb, var(--t-ink) 82%, transparent);
  }
  .card li {
    position: relative;
    padding-left: 1.4rem;
  }
  .card li::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0.5em;
    width: 7px;
    height: 7px;
    border-radius: 2px;
    background: var(--t-ink-3);
  }
  .go {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
    margin-top: auto;
    padding-top: 1.75rem;
  }
  .read {
    margin-top: 4.5rem;
    display: grid;
    gap: 0 3rem;
  }
  .read h2 {
    padding-top: 1.75rem;
    border-top: 1px solid var(--t-hair-2);
  }
  .read > div {
    padding: 1.75rem 0 3rem;
    max-width: 46rem;
  }
  .text p {
    font-size: 17px;
    line-height: 1.6;
    color: color-mix(in srgb, var(--t-ink) 82%, transparent);
  }
  .text p + p {
    margin-top: 1rem;
  }
  .faq details {
    border-bottom: 1px solid var(--t-hair);
    padding: 1rem 0;
  }
  .faq details:first-child {
    padding-top: 0;
  }
  .faq summary {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    cursor: pointer;
    list-style: none;
    font-size: 17px;
    font-weight: 550;
  }
  .faq summary::-webkit-details-marker {
    display: none;
  }
  .faq summary span {
    color: var(--t-ink-3);
    transition: transform 200ms var(--t-move);
  }
  .faq details[open] summary span {
    transform: rotate(45deg);
  }
  .faq p {
    margin-top: 0.5rem;
    font-size: 16px;
    line-height: 1.6;
    color: var(--t-ink-2);
  }
  @media (min-width: 900px) {
    .head {
      grid-template-columns: 1fr auto;
    }
    .choose {
      grid-template-columns: 1fr 1fr;
    }
    .read {
      grid-template-columns: 18rem 1fr;
    }
    .read > div {
      border-top: 1px solid var(--t-hair-2);
      max-width: none;
    }
    .read > div > * {
      max-width: 46rem;
    }
  }
  @media (hover: hover) {
    tbody tr:hover {
      background: var(--t-sink);
    }
  }
  /* On a phone: the point on its own line, the two answers under it. */
  @media (max-width: 720px) {
    table {
      font-size: 14.5px;
    }
    tr {
      display: grid;
      grid-template-columns: 1fr 1fr;
    }
    th,
    td,
    tr > :first-child {
      width: auto;
      padding: 0.25rem 1rem 0.9rem;
    }
    tbody th {
      grid-column: 1 / -1;
      padding: 0.9rem 1rem 0;
      font-size: 13px;
      font-weight: 500;
      color: var(--t-ink-3);
    }
    thead th:first-child {
      display: none;
    }
    thead th {
      padding: 0.75rem 1rem;
      font-size: 15.5px;
    }
    .card {
      padding: 1.5rem;
    }
  }
</style>
