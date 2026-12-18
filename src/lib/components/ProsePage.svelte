<script lang="ts">
  // The long-read pages: security, privacy, terms, verify. A large title,
  // a list of the page's sections on the left, and the text in a column
  // narrow enough to read.

  import SiteFooter from "$lib/components/SiteFooter.svelte";
  import PageTitle from "$lib/components/v3/PageTitle.svelte";
  import { cn } from "$lib/utils";
  import { page } from "$app/state";
  import { uiLocale } from "$lib/i18n/app.svelte";
  import { chromeMessages } from "$lib/i18n/messages/chrome";
  import { onMount, type ComponentProps, type Snippet } from "svelte";

  interface Props {
    title: string;
    tagline?: string;
    /** Shown under the tagline, e.g. "November 13, 2026". */
    updated?: string;
    current?: ComponentProps<typeof SiteFooter>["current"];
    /** Something to try, between the title and the text. */
    lead?: Snippet;
    children: Snippet;
  }

  let { title, tagline, updated, current, lead, children }: Props = $props();

  const c = $derived(chromeMessages[uiLocale(page.url.pathname)]);

  let article = $state<HTMLElement | null>(null);
  let sections = $state<{ id: string; label: string }[]>([]);
  let active = $state<string | null>(null);

  // The list is read from the page's own headings, so it cannot drift.
  onMount(() => {
    if (!article) return;
    const seen = new Set<string>();
    sections = [...article.querySelectorAll("h2")].map((h) => {
      let id =
        h.id ||
        (h.textContent ?? "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
      while (seen.has(id)) id += "-2";
      seen.add(id);
      h.id = id;
      return { id, label: (h.textContent ?? "").trim() };
    });

    // The section being read: the last heading that has passed the top.
    let queued = false;
    const mark = () => {
      queued = false;
      const passed = sections.filter((sec) => {
        const el = document.getElementById(sec.id);
        return el !== null && el.getBoundingClientRect().top <= 140;
      });
      // At the very bottom the last headings can no longer reach the top.
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      active = (atEnd ? sections.at(-1) : (passed.at(-1) ?? sections[0]))?.id ?? null;
    };
    const onScroll = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(mark);
    };
    mark();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  });
</script>

<div class="bg-background text-foreground">
  <div class="mx-auto max-w-[76rem] px-4 pt-14 sm:pt-20 pb-16 sm:pb-20">
    <div class="pb-10 sm:pb-14">
      <PageTitle {title} {tagline} note={updated ? c.lastUpdated(updated) : undefined} />
    </div>

    {#if lead}
      <div class="pb-12 sm:pb-16">{@render lead()}</div>
    {/if}

    <div class="grid gap-x-12 gap-y-8 border-t border-border pt-10 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <nav aria-label={c.onThisPage} class="hidden lg:block">
        <div class="sticky top-24 space-y-3">
          <p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{c.onThisPage}</p>
          <ul class="border-l border-border text-sm">
            {#each sections as section (section.id)}
              <li>
                <a
                  href="#{section.id}"
                  aria-current={active === section.id ? "location" : undefined}
                  class={cn(
                    "-ml-px block border-l-2 py-1 pl-3 transition-colors duration-150 ease-out focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    active === section.id
                      ? "border-primary font-semibold text-foreground"
                      : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {section.label}
                </a>
              </li>
            {/each}
          </ul>
        </div>
      </nav>

      <article bind:this={article} class="prose-page min-w-0 max-w-[46rem]">
        {@render children()}
      </article>
    </div>

    <div class="pt-16">
      <SiteFooter {current} />
    </div>
  </div>
</div>

<style>
  /* One look for every long-read page, whatever classes its markup carries. */
  .prose-page :global(section + section) {
    margin-top: 2.5rem;
    padding-top: 2.5rem;
    border-top: 1px solid var(--border);
  }
  .prose-page :global(h2) {
    font-size: 1.625rem;
    line-height: 1.15;
    font-weight: 600;
    letter-spacing: -0.03em;
    scroll-margin-top: 6rem;
  }
  .prose-page :global(h3) {
    font-size: 1.0625rem;
    font-weight: 600;
    padding-top: 0.75rem;
  }
  /* Darker and larger than the old pages: this is text to read. */
  .prose-page :global(p),
  .prose-page :global(li) {
    font-size: 1.0625rem;
    line-height: 1.65;
    color: color-mix(in srgb, var(--foreground) 82%, transparent);
  }
  .prose-page :global(strong) {
    color: var(--foreground);
  }
</style>
