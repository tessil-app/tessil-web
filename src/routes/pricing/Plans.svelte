<script lang="ts">
  // The pricing page once Pro is on sale: three ways in, the limits drawn
  // to scale, then every detail.

  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { onMount } from "svelte";
  import Seo from "$lib/components/Seo.svelte";
  import SiteFooter from "$lib/components/SiteFooter.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import ProBadge from "$lib/components/v3/ProBadge.svelte";
  import Segmented from "$lib/components/v3/Segmented.svelte";
  import { api, ApiError } from "$lib/api/client";
  import { FORMS_ANNOUNCED } from "$lib/config/launch";
  import { comparisonFor, metersFor, PLAN_IDS, planOf, plansFor, PRO_PRICE, euro, type Cycle } from "$lib/config/plans";
  import { SUPPORT_EMAIL } from "$lib/config/support";
  import { localeFromPath } from "$lib/i18n/locale";
  import { pricingMessages } from "$lib/i18n/messages/pricing";
  import { hrefFor } from "$lib/i18n/paths";
  import { auth } from "$lib/stores/auth.svelte";

  const locale = $derived(localeFromPath(page.url.pathname));
  const t = $derived(pricingMessages[locale]);
  const href = (canonical: string) => hrefFor(canonical, locale);

  const plans = $derived(plansFor(locale));
  const meters = $derived(metersFor(locale));
  const groups = $derived(comparisonFor(locale));
  const names = $derived(Object.fromEntries(plans.map((p) => [p.id, p.name])));

  let cycle = $state<Cycle>("annual");
  const yearly = $derived(cycle === "annual");
  const fullYear = Math.round(PRO_PRICE.monthly * 1200) / 100;
  const saved = Math.round((fullYear - PRO_PRICE.annual) * 100) / 100;
  const perMonthYearly = Math.round((PRO_PRICE.annual / 12) * 100) / 100;

  // Arriving from the try-out editor with a form to publish. Read in the
  // browser only: this page is prerendered, where an address has no query.
  let keptForm = $state(false);
  let bars = $state<HTMLElement | null>(null);
  let seen = $state(false);
  onMount(() => {
    keptForm = FORMS_ANNOUNCED && new URLSearchParams(window.location.search).get("kept") === "form";
    if (!bars || !("IntersectionObserver" in window)) {
      seen = true;
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          seen = true;
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(bars);
    return () => io.disconnect();
  });

  let busy = $state(false);
  let message = $state<string | null>(null);

  const mine = $derived(auth.user ? planOf(auth.user.tier) : null);
  // Whether the account's plan comes from a subscription that can be managed.
  let billed = $state<boolean | null>(null);
  $effect(() => {
    if (mine !== "pro") return;
    api
      .getBillingStatus()
      .then(({ subscription }) => (billed = subscription !== null && subscription.canceledAt === null))
      .catch(() => (billed = true));
  });

  async function getPro() {
    if (busy) return;
    if (!auth.user) {
      goto("/login");
      return;
    }
    busy = true;
    message = null;
    try {
      const { url } = await api.createBillingCheckout(cycle, "pro");
      window.location.href = url;
    } catch (err) {
      message = err instanceof ApiError && err.code === "checkout_unavailable" ? t.notYet : t.checkoutFailed;
      busy = false;
    }
  }

  async function manage() {
    if (busy) return;
    busy = true;
    message = null;
    try {
      const { url } = await api.openBillingPortal();
      window.location.href = url;
    } catch {
      message = t.portalFailed;
      busy = false;
    }
  }

  const questions: { q: string; a: string; link?: { href: string; label: string } }[] = $derived([
    { ...t.account, link: { href: href("/what-we-store"), label: t.account.link } },
    t.senders,
    t.cancel,
    { q: t.refund.q, a: t.refund.a(SUPPORT_EMAIL) },
    t.ends,
    t.expiry,
    t.payee,
  ]);
</script>

<Seo title={t.title} description={t.description} path="/pricing" product />

<div class="v3page">
  <div class="wrap">
    <section class="lede">
      <div>
        <h1>{t.heading} <em>{t.headingRest}</em></h1>
        <p>{t.intro}</p>
      </div>
      <div class="billing">
        <span class="pick">
          <Segmented
            label={t.period}
            bind:value={cycle}
            options={[
              { value: "monthly", label: t.monthly },
              { value: "annual", label: t.yearly },
            ]}
          />
          <span class="save">{t.twoFree}</span>
        </span>
        {#key cycle}
          <small class="t-in">{yearly ? t.noteYearly(euro(PRO_PRICE.annual, locale), euro(fullYear, locale)) : t.noteMonthly(euro(PRO_PRICE.annual, locale))}</small>
        {/key}
      </div>
    </section>

    {#if message}
      <div class="say"><Notice kind="warn" title={message}>{t.tryAgain}</Notice></div>
    {/if}
    {#if keptForm}
      <div class="say"><Notice title={t.keptFormTitle}>{t.keptForm}</Notice></div>
    {/if}

    <section class="plans">
      {#each plans as plan (plan.id)}
        <article class="plan" class:paid={plan.id === "pro"}>
          <h2>
            {#if plan.id === "pro"}<ProBadge size="lg" />{:else}{plan.name}{/if}
            {#if mine === plan.id}<span class="yours">{t.yours}</span>{/if}
          </h2>
          <div class="price">
            {#if plan.id === "pro"}
              {#key cycle}
                <span class="eur t-in">
                  {#if yearly}<s>€{euro(PRO_PRICE.monthly, locale)}</s>{/if}€{euro(yearly ? perMonthYearly : PRO_PRICE.monthly, locale)}
                  <small>{t.perMonth}</small>
                </span>
                <small class="t-in">
                  {#if yearly}
                    {t.billedYearly(euro(PRO_PRICE.annual, locale))}
                    <span class="save">{t.youSave(euro(saved, locale))}</span>
                  {:else}
                    {t.billedMonthly}
                  {/if}
                </small>
              {/key}
            {:else}
              <span class="eur">€0</span>
              <small>{plan.priceNote}</small>
            {/if}
          </div>
          <p>{plan.pitch}</p>
          <ul>
            {#each plan.features as feature (feature)}<li><span>{feature}</span></li>{/each}
          </ul>
          <div class="act">
            {#if plan.id === "none"}
              <Button size="lg" wide href={href("/")}>{t.sendFiles}</Button>
            {:else if plan.id === "free"}
              {#if auth.user}
                <Button size="lg" wide href="/dashboard">{t.openTransfers}</Button>
              {:else}
                <Button kind="strong" size="lg" wide href="/login">{t.createAccount}</Button>
              {/if}
            {:else if mine === "pro" && billed === false}
              <p class="granted">{t.granted}</p>
            {:else if mine === "pro"}
              <Button kind="primary" size="lg" wide onclick={manage} disabled={busy || billed === null}>{t.manage}</Button>
            {:else}
              <Button kind="primary" size="lg" wide onclick={getPro} working={busy}>
                {busy ? t.wait : yearly ? t.getProYear : t.getPro}
              </Button>
            {/if}
          </div>
        </article>
      {/each}
    </section>
    <p class="more">
      <span>{t.more} <a href={`mailto:${SUPPORT_EMAIL}`}>{t.talk}</a></span>
      <span class="tax">{t.tax}</span>
    </p>

    <section class="sec">
      <h2>{t.scale} <em>{t.scaleRest}</em></h2>
      <div class="scale" class:seen bind:this={bars}>
        {#each meters as meter (meter.title)}
          <div class="meter">
            <h3>{meter.title}<small>{meter.note}</small></h3>
            {#each PLAN_IDS as id, i (id)}
              <div class="mrow" class:p={id === "pro"}>
                <span>{names[id]}</span>
                <span class="mbar"><i style="--v:{meter.rows[id].share.toFixed(4)};--i:{i}"></i></span>
                <b>{meter.rows[id].value}</b>
              </div>
            {/each}
          </div>
        {/each}
      </div>
    </section>

    <section class="sec" id="compare">
      <h2>{t.detail} <em>{t.detailRest}</em></h2>
      <div class="cmp" role="table" aria-label={t.table.caption}>
        <div class="cr head" role="row">
          <span role="columnheader"></span>
          <b role="columnheader">{names.none}</b>
          <b role="columnheader">{names.free}</b>
          <b role="columnheader"><ProBadge /></b>
        </div>
        {#each groups as group (group.title)}
          <div class="cr group" role="row"><span role="columnheader">{group.title}</span></div>
          {#each group.rows as row (row.label)}
            <div class="cr" role="row">
              <span role="rowheader">{row.label}{#if row.note}<small>{row.note}</small>{/if}</span>
              {#each PLAN_IDS as id (id)}
                {@const value = row.values[id]}
                <span role="cell">
                  {#if value === true}<span class="yes">{t.table.yes}</span>
                  {:else if value === false}<span class="no">{t.table.no}</span>
                  {:else}{value}{/if}
                </span>
              {/each}
            </div>
          {/each}
        {/each}
      </div>
    </section>

    <section class="sec">
      <h2>{t.same} <em>{t.sameRest}</em></h2>
      <div class="same">
        {#each t.sameItems as item (item.title)}
          <div><b>{item.title}</b><span>{item.body}</span></div>
        {/each}
      </div>
    </section>

    <section class="sec" id="cancel">
      <h2>{t.questions} <em>{t.questionsRest}</em></h2>
      <div class="faq">
        {#each questions as item (item.q)}
          <details>
            <summary>{item.q}</summary>
            <p>
              {item.a}
              {#if item.link}<a href={item.link.href}>{item.link.label}</a>{/if}
            </p>
          </details>
        {/each}
      </div>
      <p class="fine">{t.fullWording} <a href="{href('/terms')}#billing">{t.terms}</a>.</p>
    </section>

    <div class="footer"><SiteFooter current="pricing" /></div>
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
  h1,
  h2,
  h3,
  p {
    margin: 0;
  }
  em {
    font-style: normal;
    color: var(--t-ink-3);
  }
  b,
  .eur,
  .mrow b,
  .cr {
    font-variant-numeric: tabular-nums;
  }

  .lede {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 1.25rem 2rem;
    padding: clamp(2rem, 7vh, 4rem) 0 1.75rem;
  }
  .lede h1 {
    font-size: clamp(2rem, 4.6vw, 3.4rem);
    font-weight: 480;
    letter-spacing: -0.04em;
    line-height: 1.02;
    text-wrap: balance;
  }
  .lede p {
    font-size: 16px;
    color: var(--t-ink-2);
    max-width: 30rem;
    margin-top: 12px;
  }
  .billing {
    display: grid;
    gap: 6px;
    justify-items: end;
  }
  .pick {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .billing small {
    font-size: 12.5px;
    color: var(--t-ink-2);
    min-height: 1.3em;
  }
  .save {
    display: inline-grid;
    place-items: center;
    height: 19px;
    padding: 0 6px;
    border-radius: 5px;
    /* Deeper than the mark, so white words on it can be read. */
    background: #137f4e;
    color: #fff;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
  }
  .say {
    margin-bottom: 12px;
    max-width: 40rem;
  }

  .plans {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }
  .plan {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 22px;
    border-radius: 22px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair);
    min-width: 0;
  }
  .plan.paid {
    background: var(--t-strong);
    color: var(--t-on-strong);
    box-shadow: none;
  }
  .plan h2 {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 26px;
    font-size: 17px;
    font-weight: 560;
    letter-spacing: -0.01em;
  }
  .yours {
    font-size: 12px;
    font-weight: 520;
    letter-spacing: 0;
    opacity: 0.7;
  }
  .price {
    display: grid;
    gap: 4px;
    min-height: 5.2rem;
    align-content: start;
  }
  .eur {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 8px;
    font-size: clamp(38px, 4.6vw, 54px);
    font-weight: 480;
    letter-spacing: -0.04em;
    line-height: 0.95;
  }
  .eur small {
    font-size: 13px;
    font-weight: 400;
    letter-spacing: 0;
    opacity: 0.72;
  }
  .eur s {
    font-size: 20px;
    letter-spacing: -0.02em;
    opacity: 0.5;
    text-decoration-thickness: 1.5px;
  }
  .price > small {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 7px;
    min-height: 19px;
    font-size: 12.5px;
    color: color-mix(in srgb, currentColor 78%, transparent);
  }
  .plan > p {
    font-size: 14px;
    color: var(--t-ink-2);
  }
  .plan.paid > p {
    color: color-mix(in srgb, var(--t-on-strong) 72%, transparent);
  }
  .plan ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 7px;
    font-size: 14px;
  }
  .plan li {
    display: flex;
    align-items: baseline;
    gap: 9px;
  }
  .plan li::before {
    content: "";
    width: 6px;
    height: 6px;
    flex: none;
    border-radius: 1.5px;
    background: var(--t-ink-3);
    transform: translateY(-2px);
  }
  .plan.paid li::before {
    background: var(--t-blue);
  }
  .act {
    margin-top: auto;
    padding-top: 4px;
  }
  .granted {
    min-height: 40px;
    display: flex;
    align-items: center;
    font-size: 13px;
    opacity: 0.78;
  }
  /* The Pro tile is ink in light mode and paper in dark mode: an outlined
     button on it follows the tile, not the page. */
  .plan.paid :global(.btn.secondary) {
    color: var(--t-on-strong);
  }
  .more {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 4px 16px;
    padding-top: 12px;
    font-size: 13.5px;
    color: var(--t-ink-2);
  }
  .more a,
  .faq a,
  .fine a {
    color: var(--t-ink);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
  .more .tax {
    color: var(--t-ink-3);
  }

  .sec {
    display: grid;
    gap: 1.1rem;
    padding-top: 3.5rem;
    scroll-margin-top: 4rem;
  }
  .sec h2 {
    font-size: clamp(1.4rem, 2.6vw, 1.9rem);
    font-weight: 480;
    letter-spacing: -0.03em;
    line-height: 1.1;
  }
  .scale {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }
  .meter {
    display: grid;
    gap: 12px;
    padding: 18px;
    border-radius: 16px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair);
  }
  .meter h3 {
    font-size: 14.5px;
    font-weight: 560;
  }
  .meter h3 small {
    display: block;
    font-size: 12.5px;
    font-weight: 400;
    color: var(--t-ink-2);
  }
  .mrow {
    display: grid;
    grid-template-columns: 6.5rem minmax(0, 1fr) auto;
    gap: 10px;
    align-items: center;
    font-size: 12.5px;
    color: var(--t-ink-2);
  }
  .mrow b {
    min-width: 3.6rem;
    font-size: 13px;
    font-weight: 560;
    color: var(--t-ink);
    text-align: right;
  }
  .mbar {
    height: 6px;
    border-radius: 2px;
    background: var(--t-sink);
    overflow: hidden;
  }
  .mbar i {
    display: block;
    height: 100%;
    width: calc(var(--v) * 100%);
    min-width: 3px;
    border-radius: 2px;
    background: var(--t-ink-3);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 0.7s var(--t-appear);
    transition-delay: calc(var(--i) * 90ms);
  }
  .mrow.p .mbar i {
    background: var(--t-blue);
  }
  .seen .mbar i {
    transform: none;
  }
  @media (prefers-reduced-motion: reduce) {
    .mbar i {
      transform: none;
      transition: none;
    }
  }

  .cmp {
    border: 1px solid var(--t-hair);
    border-radius: 11px;
    background: var(--t-panel);
    /* Not "hidden", which would keep the head from sticking. */
    overflow: clip;
  }
  .cr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 8.5rem 8.5rem 8.5rem;
    gap: 12px;
    align-items: center;
    min-height: 40px;
    padding: 6px 14px;
    font-size: 13.5px;
  }
  .cr + .cr {
    border-top: 1px solid var(--t-hair);
  }
  /* The plan names stay in view under the site's bar. */
  .cr.head {
    position: sticky;
    top: var(--header-h, 4.25rem);
    z-index: 1;
    background: var(--t-panel);
    box-shadow: 0 1px 0 var(--t-hair);
    min-height: 38px;
  }
  .cr.head b {
    font-weight: 560;
  }
  .cr.group {
    grid-template-columns: 1fr;
    min-height: 30px;
    background: var(--t-sink);
    font-size: 12.5px;
    font-weight: 520;
    color: var(--t-ink-2);
  }
  .cr small {
    display: block;
    font-size: 12px;
    color: var(--t-ink-2);
  }
  .cr > :nth-child(4) {
    font-weight: 520;
  }
  .yes,
  .no {
    display: inline-flex;
    align-items: center;
    gap: 7px;
  }
  .yes::before,
  .no::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 1.5px;
    background: var(--t-blue);
  }
  .no {
    color: var(--t-ink-3);
  }
  .no::before {
    background: none;
    box-shadow: inset 0 0 0 1px var(--t-ink-3);
  }

  .same {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
  }
  .same div {
    position: relative;
    display: grid;
    gap: 6px;
    align-content: start;
    padding: 22px 22px 24px 50px;
    border-radius: 20px;
    background: var(--t-panel);
    box-shadow: var(--t-shadow);
  }
  /* A ticked square, as on the homepage. */
  .same div::before {
    content: "";
    position: absolute;
    left: 22px;
    top: 24px;
    width: 18px;
    height: 18px;
    border-radius: 5px;
    background: var(--t-green-mark);
  }
  .same div::after {
    content: "";
    position: absolute;
    left: 28.5px;
    top: 27px;
    width: 5px;
    height: 9px;
    border: solid #fff;
    border-width: 0 2px 2px 0;
    transform: rotate(40deg);
  }
  .same b {
    font-size: 18px;
    font-weight: 600;
    letter-spacing: -0.02em;
  }
  .same span {
    font-size: 15px;
    line-height: 1.45;
    color: var(--t-ink-2);
  }

  .faq {
    max-width: 44rem;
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
    padding: 12px 0;
    font-size: 14.5px;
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
  .faq summary:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
    border-radius: 4px;
  }
  .faq p {
    max-width: 38rem;
    padding: 0 0 14px;
    font-size: 14px;
    color: var(--t-ink-2);
    animation: t-in 0.18s var(--t-appear);
  }
  .fine {
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .footer {
    padding-top: 3.5rem;
  }

  @media (max-width: 860px) {
    .plans,
    .scale {
      grid-template-columns: 1fr;
    }
    .price {
      min-height: 0;
    }
    .billing {
      justify-items: start;
    }
  }
  @media (max-width: 720px) {
    .same {
      grid-template-columns: 1fr;
    }
  }
  @media (max-width: 700px) {
    .cr {
      grid-template-columns: minmax(0, 1fr) 4.4rem 4.4rem 4.4rem;
      gap: 6px;
      padding: 6px 10px;
      font-size: 12.5px;
    }
    .cr small {
      display: none;
    }
    .cr.head {
      font-size: 12px;
    }
  }
</style>
