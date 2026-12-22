<script lang="ts">
  import { page } from "$app/state";
  import PageLayout from "$lib/components/PageLayout.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import Ghost from "$lib/components/v3/Ghost.svelte";
  import { uiLocale } from "$lib/i18n/app.svelte";
  import { chromeMessages } from "$lib/i18n/messages/chrome";
  import { hrefFor } from "$lib/i18n/paths";

  const locale = $derived(uiLocale(page.url.pathname));
  const c = $derived(chromeMessages[locale]);
  const missing = $derived(page.status === 404);
</script>

<Seo title={missing ? c.notFoundTitle : c.brokenTitle} robots="noindex" />

<PageLayout>
  <div class="none">
    <Ghost state="trouble" size={56} />
    <h1>{missing ? c.notFoundTitle : c.brokenTitle}</h1>
    <p>{missing ? c.notFound : c.broken}</p>
    <Button kind="primary" href={hrefFor("/", locale)}>{c.toHome}</Button>
  </div>
</PageLayout>

<style>
  .none {
    display: grid;
    justify-items: center;
    gap: 10px;
    max-width: 25rem;
    margin: 3rem auto;
    text-align: center;
    color: var(--t-ink);
  }
  h1 {
    margin: 6px 0 0;
    font-size: 26px;
    line-height: 1.15;
    font-weight: 520;
    letter-spacing: -0.03em;
  }
  p {
    margin: 0 0 8px;
    font-size: 14.5px;
    line-height: 1.5;
    color: var(--t-ink-2);
  }
</style>
