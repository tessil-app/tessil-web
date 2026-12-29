<script lang="ts">
  // English or Dutch. On a public page it is a link to the same page in the
  // other language, shown only when that page exists. Elsewhere it sets the
  // account's language, or this device's when signed out.

  import { page } from "$app/state";
  import { chooseLocale, isAppPath, rememberLocale, uiLocale } from "$lib/i18n/app.svelte";
  import { HTML_LANG, LANGUAGE_NAME, LOCALES, type Locale } from "$lib/i18n/locale";
import { canonicalPath, localizedPath } from "$lib/i18n/paths";
  import { cn } from "$lib/utils";
  import IconGlobeSimpleRegular from "phosphor-icons-svelte/IconGlobeSimpleRegular.svelte";

  interface Props {
    class?: string;
    /** A row of the account menu, with the names written out. */
    inMenu?: boolean;
    /** After a language was picked. */
    onPick?: () => void;
  }

  let { class: className, inMenu = false, onPick }: Props = $props();

  const pathname = $derived(page.url.pathname);
  const current = $derived(uiLocale(pathname));
  const app = $derived(isAppPath(pathname));
  // On a public page: the other languages this page exists in.
  const targets = $derived(
    LOCALES.map((locale) => ({ locale, path: localizedPath(canonicalPath(pathname), locale) })),
  );
  const visible = $derived(app || targets.filter((t) => t.path).length > 1);

  // In the header two flat squares, the size of the account button. The
  // language being read is the filled one.
  const itemClass = $derived(
    cn(
      "inline-flex items-center justify-center font-medium transition-[background-color,color] duration-150 ease-out focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
      inMenu
        ? "h-7 rounded-[7px] px-2 text-[13px] pointer-coarse:h-9"
        : "h-7 min-w-7 rounded-[8px] px-1.5 text-[12px] uppercase tracking-[0.02em]",
    ),
  );
  const onClass = "bg-foreground/[0.07] text-foreground";
  const offClass = "text-muted-foreground hover:bg-accent hover:text-foreground";

  async function pick(locale: Locale) {
    onPick?.();
    if (locale !== current) await chooseLocale(locale).catch(() => {});
  }
</script>

{#if visible}
  <div
    class={cn("inline-flex items-center gap-0.5", className)}
    role="group"
    aria-label="Language / Taal"
  >
    <span class={cn("inline-flex pr-1 text-muted-foreground", !inMenu && "max-[359px]:hidden")} aria-hidden="true">
      <IconGlobeSimpleRegular class="size-4" />
    </span>
    {#each LOCALES as locale (locale)}
      {@const on = locale === current}
      {#if app}
        <button
          type="button"
          lang={HTML_LANG[locale]}
          role={inMenu ? "menuitemradio" : undefined}
          aria-checked={inMenu ? on : undefined}
          aria-pressed={inMenu ? undefined : on}
          aria-label={inMenu ? undefined : LANGUAGE_NAME[locale]}
          title={inMenu ? undefined : LANGUAGE_NAME[locale]}
          onclick={() => pick(locale)}
          class={cn(itemClass, "hover:cursor-pointer", on ? onClass : offClass)}
        >
          {inMenu ? LANGUAGE_NAME[locale] : locale}
        </button>
      {:else}
        {@const target = targets.find((t) => t.locale === locale)?.path}
        {#if on || !target}
          {#if inMenu}
            <span class={cn(itemClass, onClass)} role="menuitemradio" aria-checked="true" tabindex="-1">{LANGUAGE_NAME[locale]}</span>
          {:else}
            <span class={cn(itemClass, onClass)} aria-current="true" title={LANGUAGE_NAME[locale]}>{locale}</span>
          {/if}
        {:else}
          <a
            href={target}
            hreflang={HTML_LANG[locale]}
            lang={HTML_LANG[locale]}
            role={inMenu ? "menuitemradio" : undefined}
            aria-checked={inMenu ? false : undefined}
            aria-label={inMenu ? undefined : LANGUAGE_NAME[locale]}
            title={inMenu ? undefined : LANGUAGE_NAME[locale]}
            onclick={() => {
              rememberLocale(locale);
              onPick?.();
            }}
            class={cn(itemClass, offClass)}
          >
            {inMenu ? LANGUAGE_NAME[locale] : locale}
          </a>
        {/if}
      {/if}
    {/each}
  </div>
{/if}
