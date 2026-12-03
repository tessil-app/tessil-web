<script lang="ts">
  // Settings sidebar shell. The sidebar collapses to a horizontal tab row on
  // narrow screens - anchor tags keep server-rendered links / browser
  // back-forward sane (each tab is its own route).

  import { page } from "$app/state";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import PageLayout from "$lib/components/PageLayout.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import Spinner from "$lib/components/Spinner.svelte";
  import { ACCESS_KEYS_ANNOUNCED } from "$lib/config/launch";
  import { auth } from "$lib/stores/auth.svelte";
  import { cn } from "$lib/utils";

  import { appLocale } from "$lib/i18n/app.svelte";
  import { settingsMessages } from "$lib/i18n/messages/settings";
  let { children } = $props();

  const locale = $derived(appLocale());
  const t = $derived(settingsMessages[locale]);
  const navItems = $derived([
    { href: "/dashboard/settings/account", label: t.nav.account },
    { href: "/dashboard/settings/security", label: t.nav.security },
    { href: "/dashboard/settings/vault", label: t.nav.vault },
    ...(ACCESS_KEYS_ANNOUNCED ? [{ href: "/dashboard/settings/access", label: t.nav.access }] : []),
    { href: "/dashboard/settings/usage", label: t.nav.usage },
  ]);

  const currentPath = $derived(page.url.pathname);
</script>

<Seo title={t.seoTitle} robots="noindex" />

<PageLayout width="5xl">
  {#if !auth.loaded}
    <div
      role="status"
      aria-live="polite"
      class="flex flex-col items-center gap-4 py-16 text-info"
    >
      <Spinner class="size-8" aria-hidden="true" />
      <p class="text-muted-foreground">{t.loading}</p>
    </div>
  {:else if auth.user}
    <PageHeader title={t.title} align="left" />

    <div class="grid grid-cols-1 md:grid-cols-[11rem_minmax(0,38rem)] gap-5 md:gap-10">
      <nav aria-label={t.sections}>
        <ul
          class="flex md:flex-col gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:overflow-visible -mx-4 px-4 md:mx-0 md:px-0"
        >
          {#each navItems as item (item.href)}
            {@const active = currentPath === item.href || currentPath.startsWith(item.href + "/")}
            <li class="shrink-0">
              <a
                href={item.href}
                class={cn(
                  "block px-2.5 py-1.5 rounded-[7px] text-[13.5px] transition-colors duration-150 ease-out whitespace-nowrap focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "bg-secondary text-foreground font-medium"
                    : "text-muted-foreground hover:text-foreground",
                )}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </a>
            </li>
          {/each}
        </ul>
      </nav>

      <div class="min-w-0 space-y-4">
        {@render children()}
      </div>
    </div>
  {/if}
</PageLayout>
