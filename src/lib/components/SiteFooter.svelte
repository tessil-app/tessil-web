<script lang="ts">
  // The foot of every public page: the mark, three short columns of links,
  // and where the source is.

  import { page } from "$app/state";
  import Wordmark from "$lib/components/brand/Wordmark.svelte";
  import { ACCESS_KEYS_ANNOUNCED, FORMS_ANNOUNCED } from "$lib/config/launch";
  import { uiLocale } from "$lib/i18n/app.svelte";
  import { chromeMessages } from "$lib/i18n/messages/chrome";
  import { hrefFor } from "$lib/i18n/paths";
  import { cn } from "$lib/utils";
  import type { Snippet } from "svelte";

  type Current =
    | "home"
    | "compare"
    | "verify"
    | "pricing"
    | "privacy"
    | "terms"
    | "security"
    | "abuse"
    | "download"
    | "dashboard"
    | "data"
    | "design";

  interface Props {
    current?: Current;
    /** Optional content (e.g. a privacy reassurance line) rendered above the links. */
    tagline?: Snippet;
    /** Show the GitHub source link. Defaults to true. */
    github?: boolean;
    class?: string;
  }

  let { current, tagline, github = true, class: className }: Props = $props();

  // In the page's language, and to that language's pages where they exist.
  const locale = $derived(uiLocale(page.url.pathname));
  const w = $derived(chromeMessages[locale].footer);

  type Link = { key?: Current; path: string; label: string };
  const columns: { name: string; links: Link[] }[] = $derived([
    {
      name: w.product,
      links: [
        { key: "home", path: "/", label: w.send },
        ...(FORMS_ANNOUNCED ? [{ path: "/forms", label: w.forms }] : []),
        { key: "pricing", path: "/pricing", label: w.pricing },
        ...(ACCESS_KEYS_ANNOUNCED ? [{ path: "/cli", label: w.cli }] : []),
        { key: "compare", path: "/compare", label: w.compare },
      ],
    },
    {
      name: w.trust,
      links: [
        { key: "security", path: "/security", label: w.security },
        { key: "verify", path: "/verify", label: w.verify },
        { key: "data", path: "/what-we-store", label: w.data },
        { key: "design", path: "/design", label: w.design },
      ],
    },
    {
      name: w.legal,
      links: [
        { key: "privacy", path: "/privacy", label: w.privacy },
        { key: "terms", path: "/terms", label: w.terms },
        { key: "abuse", path: "/abuse", label: w.abuse },
      ],
    },
  ]);
</script>

<footer class={cn("foot", className)}>
  {#if tagline}
    <div class="tag">{@render tagline()}</div>
  {/if}
  <div class="cols">
    <div class="brand">
      <a href={hrefFor("/", locale)} aria-label="Tessil"><Wordmark layout="horizontal" markSize={22} /></a>
      <p>{w.line}</p>
    </div>
    {#each columns as col (col.name)}
      <nav aria-label={col.name}>
        <h2>{col.name}</h2>
        <ul>
          {#each col.links as link (link.path)}
            <li>
              {#if link.key && current === link.key}
                <span aria-current="page">{link.label}</span>
              {:else}
                <a href={hrefFor(link.path, locale)}>{link.label}</a>
              {/if}
            </li>
          {/each}
        </ul>
      </nav>
    {/each}
  </div>
  <p class="base">
    {w.licence}
    {#if github}<a href="https://github.com/tessil-app">{w.source}</a>{/if}
  </p>
</footer>

<style>
  .foot {
    container-type: inline-size;
    margin-top: 4rem;
    display: grid;
    gap: 2rem;
    font-size: 14px;
    text-align: left;
    color: color-mix(in srgb, var(--foreground) 68%, transparent);
  }
  .tag {
    max-width: 36rem;
    text-wrap: balance;
  }
  .cols {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) repeat(3, minmax(0, 1fr));
    gap: 2rem 1.5rem;
    padding-top: 2rem;
    border-top: 1px solid color-mix(in srgb, var(--foreground) 10%, transparent);
  }
  .brand {
    display: grid;
    gap: 10px;
    align-content: start;
    justify-items: start;
  }
  .brand p {
    max-width: 16rem;
  }
  h2 {
    margin-bottom: 10px;
    font-size: 13px;
    font-weight: 560;
    color: var(--foreground);
  }
  ul {
    display: grid;
    gap: 7px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  a {
    transition: color 0.15s ease-out;
  }
  li a:focus-visible,
  .base a:focus-visible,
  .brand a:focus-visible {
    outline: 2px solid var(--ring);
    outline-offset: 2px;
    border-radius: 4px;
  }
  [aria-current="page"] {
    color: var(--foreground);
    font-weight: 520;
  }
  .base {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 6px 16px;
    font-size: 13px;
  }
  .base a {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  @media (hover: hover) {
    li a:hover,
    .base a:hover {
      color: var(--foreground);
    }
  }
  @container (max-width: 620px) {
    .cols {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .brand {
      grid-column: 1 / -1;
    }
  }
  @container (max-width: 380px) {
    .cols {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
