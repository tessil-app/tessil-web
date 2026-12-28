<script lang="ts">
  // The settings shell: sections in a column on the left, a row of tabs on a
  // phone. Each section is its own address, so back and forward work.

  import { page } from "$app/state";
  import PageLayout from "$lib/components/PageLayout.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import Loading from "$lib/components/v3/Loading.svelte";
  import { ACCESS_KEYS_ANNOUNCED } from "$lib/config/launch";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { settingsMessages } from "$lib/i18n/messages/settings";
  import { auth } from "$lib/stores/auth.svelte";

  let { children } = $props();

  const t = $derived(settingsMessages[appLocale()]);
  const sections = $derived([
    { href: "/dashboard/settings/account", label: t.nav.account },
    { href: "/dashboard/settings/security", label: t.nav.security },
    { href: "/dashboard/settings/vault", label: t.nav.vault },
    ...(ACCESS_KEYS_ANNOUNCED ? [{ href: "/dashboard/settings/access", label: t.nav.access }] : []),
    { href: "/dashboard/settings/usage", label: t.nav.usage },
  ]);
  const current = $derived(page.url.pathname.replace(/\/$/, ""));

  // On a phone the row scrolls: keep the open section in sight.
  let row = $state<HTMLElement | null>(null);
  $effect(() => {
    void current;
    const on = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (row && on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  });
</script>

<Seo title={t.seoTitle} robots="noindex" />

<PageLayout width="5xl">
  {#if !auth.loaded}
    <Loading label={t.loading} />
  {:else if auth.user}
    <h1>{t.title}</h1>
    <div class="cols">
      <nav aria-label={t.sections}>
        <ul bind:this={row}>
          {#each sections as section (section.href)}
            <li><a href={section.href} aria-current={current === section.href ? "page" : undefined}>{section.label}</a></li>
          {/each}
        </ul>
      </nav>
      {#key current}
        <div class="page t-in">{@render children()}</div>
      {/key}
    </div>
  {/if}
</PageLayout>

<style>
  h1 {
    margin: 0 0 22px;
    font-size: 26px;
    line-height: 1.15;
    font-weight: 520;
    letter-spacing: -0.03em;
    color: var(--t-ink);
  }
  .cols {
    display: grid;
    grid-template-columns: 11rem minmax(0, 42rem);
    gap: 40px;
    align-items: start;
  }
  nav {
    position: sticky;
    top: calc(var(--header-h, 4.25rem) + 16px);
    min-width: 0;
  }
  ul {
    position: relative;
    display: grid;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  a {
    display: flex;
    align-items: center;
    height: 32px;
    padding: 0 10px;
    border-radius: 9px;
    font-size: 13.5px;
    color: var(--t-ink-2);
    white-space: nowrap;
    transition:
      background-color 0.15s,
      color 0.15s;
  }
  @media (hover: hover) {
    a:hover {
      color: var(--t-ink);
    }
  }
  a[aria-current] {
    background: color-mix(in srgb, var(--t-ink) 7%, transparent);
    color: var(--t-ink);
    font-weight: 520;
  }
  a:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: -2px;
  }
  .page {
    display: grid;
    gap: 28px;
    min-width: 0;
  }
  @media (max-width: 767px) {
    .cols {
      grid-template-columns: minmax(0, 1fr);
      gap: 18px;
    }
    nav {
      position: static;
      margin-inline: -16px;
    }
    ul {
      display: flex;
      overflow-x: auto;
      padding-inline: 16px;
      scrollbar-width: none;
    }
    a {
      height: 36px;
    }
  }
  @media (pointer: coarse) {
    a {
      height: 40px;
    }
  }
</style>
