<script lang="ts">
  // Every comparison, by what is compared. In Dutch at /nl/vergelijken, with
  // the comparisons that have a Dutch version.
  import { page } from "$app/state";
  import PageLayout from "$lib/components/PageLayout.svelte";
  import PageTitle from "$lib/components/v3/PageTitle.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import SiteFooter from "$lib/components/SiteFooter.svelte";
  import { comparisons, type Comparison } from "$lib/compare/comparisons";
  import { comparisonsNl } from "$lib/compare/comparisons.nl";
  import { localeFromPath } from "$lib/i18n/locale";
  import { compareIndexMessages } from "$lib/i18n/messages/compareIndex";
  import { hrefFor } from "$lib/i18n/paths";
  import { SITE_URL } from "$lib/config/site";
  import { roundupPath, roundupText } from "$lib/compare/roundup";
  import { HTML_LANG } from "$lib/i18n/locale";

  const locale = $derived(localeFromPath(page.url.pathname));
  const t = $derived(compareIndexMessages[locale]);
  const list = $derived<Comparison[]>(locale === "nl" ? comparisonsNl : comparisons);
  const base = $derived(locale === "nl" ? "/nl/vergelijken" : "/compare");
  const groups = $derived(
    (["send", "portal", "form"] as const)
      .map((kind) => ({ kind, items: list.filter((c) => (c.kind ?? "send") === kind) }))
      .filter((g) => g.items.length > 0),
  );

  // The list itself as structured data, so answer engines see every comparison.
  const jsonLd = $derived(
    JSON.stringify({
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${SITE_URL}${hrefFor("/compare", locale)}`,
      name: t.title,
      description: t.description,
      inLanguage: HTML_LANG[locale],
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: [
          { name: roundupText[locale].heading, url: `${SITE_URL}${roundupPath(locale)}` },
          ...groups.flatMap((g) => g.items).map((c) => ({ name: c.heading, url: `${SITE_URL}${base}/${c.slug}` })),
        ].map((item, i) => ({ "@type": "ListItem", position: i + 1, ...item })),
      },
    }).replace(/</g, "\\u003c"),
  );
</script>

<Seo title={t.seoTitle} description={t.description} path="/compare" structured={false} />

<svelte:head>
  {@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<PageLayout width="site">
  <div class="t3 idx">
    <PageTitle title={t.title} tagline={t.tagline} />

    <a class="card wide" href={roundupPath(locale)}>
      <span class="kind">{roundupText[locale].group}</span>
      <h2>{roundupText[locale].heading}</h2>
      <p>{roundupText[locale].indexCard}</p>
      <i class="arrow" aria-hidden="true"></i>
    </a>

    {#each groups as group (group.kind)}
      <section>
        <h2 class="group">{t.groups[group.kind]}</h2>
        <ul>
          {#each group.items as c (c.slug)}
            <li>
              <a class="card" href="{base}/{c.slug}" aria-label="{c.heading}. {t.read}">
                <span class="kind">Tessil vs</span>
                <h3>{c.shortName}</h3>
                <p>{c.summary}</p>
                <i class="arrow" aria-hidden="true"></i>
              </a>
            </li>
          {/each}
        </ul>
      </section>
    {/each}

    <p class="new">
      {t.newBefore}
      <a href={hrefFor("/", locale)}>{t.send}</a>{t.newMiddle}
      <a href={hrefFor("/security", locale)}>{t.security}</a>.
    </p>
  </div>

  <SiteFooter />
</PageLayout>

<style>
  .idx {
    color: var(--t-ink);
  }
  section {
    display: grid;
    gap: 1rem 3rem;
    margin-top: 1rem;
    padding-top: 1.75rem;
    border-top: 1px solid var(--t-hair-2);
  }
  section + section {
    margin-top: 3rem;
  }
  .group {
    font-size: 26px;
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1.15;
  }
  ul {
    display: grid;
    gap: 1rem;
  }
  .card {
    position: relative;
    display: block;
    height: 100%;
    border-radius: 20px;
    background: var(--t-panel);
    box-shadow: var(--t-shadow);
    padding: 1.5rem 3.5rem 1.6rem 1.6rem;
    transition: transform 200ms var(--t-move);
  }
  .card:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .card.wide {
    margin: 3rem 0 3rem;
    padding: 2rem 4rem 2rem 2rem;
  }
  .kind {
    font-size: 13px;
    font-weight: 500;
    color: var(--t-ink-3);
  }
  .card h2,
  .card h3 {
    margin-top: 0.15rem;
    font-size: 24px;
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1.15;
  }
  .card.wide h2 {
    font-size: 30px;
    max-width: 40rem;
  }
  .card p {
    margin-top: 0.6rem;
    max-width: 34rem;
    font-size: 15.5px;
    line-height: 1.5;
    color: var(--t-ink-2);
  }
  /* An arrow drawn from two strokes. */
  .arrow {
    position: absolute;
    top: 1.7rem;
    right: 1.6rem;
    width: 9px;
    height: 9px;
    border: solid var(--t-ink-3);
    border-width: 2px 2px 0 0;
    transform: rotate(45deg);
    transition:
      transform 200ms var(--t-move),
      border-color 200ms;
  }
  .new {
    margin-top: 3.5rem;
    font-size: 16px;
    color: var(--t-ink-2);
  }
  .new a {
    color: var(--t-blue);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  @media (min-width: 640px) {
    ul {
      grid-template-columns: 1fr 1fr;
    }
  }
  @media (min-width: 900px) {
    section {
      grid-template-columns: 18rem 1fr;
    }
  }
  @media (hover: hover) {
    .card:hover {
      transform: translateY(-2px);
    }
    .card:hover .arrow {
      transform: translateX(4px) rotate(45deg);
      border-color: var(--t-blue);
    }
  }
</style>
