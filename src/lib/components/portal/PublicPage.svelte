<script lang="ts">
  // The page someone sees when they open a portal or form link. No account.
  // Files and answers are encrypted here, to the portal's public key,
  // before anything is uploaded. What the bundle holds decides which view
  // is shown; the route only picks the words used while it opens.

  import TextLink from "$lib/components/TextLink.svelte";
  import { page } from "$app/stores";
  import Button from "$lib/components/Button.svelte";
  import EmptyState from "$lib/components/EmptyState.svelte";
  import PasswordInput from "$lib/components/PasswordInput.svelte";
  import PageLayout from "$lib/components/PageLayout.svelte";
  import DepositView from "$lib/components/portal/DepositView.svelte";
  import FormView from "$lib/components/form/FormView.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import V3Button from "$lib/components/v3/Button.svelte";
  import V3Field from "$lib/components/v3/Field.svelte";
  import Sheet from "$lib/components/v3/Sheet.svelte";
  import Spinner from "$lib/components/Spinner.svelte";
  import { openPortalFromLink, type OpenedPortal } from "$lib/portal/deposit";
  import { DEFAULT_LOCALE, HTML_LANG, LOCALES, type Locale } from "$lib/i18n/locale";
  import { depositStrings, formStrings } from "$lib/i18n/messages";
  import { onDestroy, onMount } from "svelte";

  interface Props {
    kind: "portal" | "form";
  }

  let { kind }: Props = $props();

  type Phase = "loading" | "invalid" | "locked" | "ready";

  let phase = $state<Phase>("loading");
  let portal = $state<OpenedPortal | null>(null);
  let invalidReason = $state<"bad_link" | "not_found" | "untrusted" | "offline">("bad_link");

  // The visitor did not choose this site, so its language follows, in
  // order: what they pick here, what the portal's owner chose, and what
  // their browser asks for.
  let chosenLocale = $state<Locale | null>(null);
  let browserLocale = $state<Locale>(DEFAULT_LOCALE);
  const locale = $derived<Locale>(chosenLocale ?? portal?.lang ?? browserLocale);
  const shown = $derived(portal?.kind ?? kind);
  const f = $derived(formStrings[locale]);
  const portalWords = $derived(depositStrings[locale]);
  // A form's words where they differ; a portal's everywhere else.
  const t = $derived(
    shown === "form"
      ? {
          ...portalWords,
          pageTitle: f.pageTitle,
          opening: f.opening,
          password: { ...portalWords.password, title: f.passwordTitle },
          invalid: { ...portalWords.invalid, not_found: f.notFound, offline: f.offline },
        }
      : portalWords,
  );

  let previousLang: string | null = null;
  $effect(() => {
    if (typeof document === "undefined") return;
    previousLang ??= document.documentElement.lang;
    document.documentElement.lang = HTML_LANG[locale];
  });
  onDestroy(() => {
    if (typeof document !== "undefined" && previousLang !== null) {
      document.documentElement.lang = previousLang;
    }
  });

  let password = $state("");
  let passwordError = $state<"wrong" | "wait" | null>(null);
  let unlocking = $state(false);
  let passwordShown = $state(false);
  let retrying = $state(false);

  async function retry() {
    if (retrying) return;
    retrying = true;
    await open();
    retrying = false;
  }

  async function open(withPassword?: string) {
    try {
      const result = await openPortalFromLink($page.params.id ?? "", window.location.hash, withPassword);
      if (result.ok) {
        portal = result.portal;
        password = "";
        phase = "ready";
        return;
      }
      if (result.reason === "password_required") {
        phase = "locked";
        return;
      }
      if (result.reason === "password_wrong" || result.reason === "password_wait") {
        passwordError = result.reason === "password_wrong" ? "wrong" : "wait";
        phase = "locked";
        return;
      }
      // "untrusted": do not offer an upload. The key we were given cannot be trusted.
      invalidReason = result.reason;
      phase = "invalid";
    } catch {
      invalidReason = "offline";
      phase = "invalid";
    }
  }

  async function unlock(e: Event) {
    e.preventDefault();
    if (unlocking || password.length === 0) return;
    unlocking = true;
    passwordError = null;
    await open(password);
    unlocking = false;
  }

  onMount(() => {
    const wanted = (navigator.languages ?? [navigator.language]).map((l) => l.toLowerCase().slice(0, 2));
    browserLocale = LOCALES.find((l) => wanted.includes(l)) ?? DEFAULT_LOCALE;
    void open();
  });
</script>

<Seo title={t.pageTitle} robots="noindex" />

<PageLayout width="2xl">
  {#if shown === "form" && phase !== "ready"}
    <!-- A form's link before the form shows: the same sheet the form is on. -->
    <div class="gate">
      {#if phase === "loading"}
        <Sheet roomy mood="shut" title={t.opening}>
          <div class="bars" role="status" aria-label={t.opening}><i></i><i></i><i></i></div>
        </Sheet>
      {:else if phase === "locked"}
        <Sheet roomy mood="shut" title={t.password.title}>
          <p class="words">{t.password.body}</p>
          <form onsubmit={unlock}>
            <V3Field
              roomy
              id="portal-password"
              label={t.password.label}
              type={passwordShown ? "text" : "password"}
              autocomplete="off"
              autocapitalize="off"
              spellcheck={false}
              bind:value={password}
              disabled={unlocking}
              error={passwordError ? t.password[passwordError] : undefined}
            >
              {#snippet trail()}
                <V3Button kind="plain" size="sm" onclick={() => (passwordShown = !passwordShown)}>
                  {passwordShown ? t.password.hide : t.password.show}
                </V3Button>
              {/snippet}
            </V3Field>
            <V3Button kind="primary" size="lg" wide type="submit" working={unlocking} disabled={password.length === 0}>
              {unlocking ? t.password.opening : t.password.open}
            </V3Button>
          </form>
        </Sheet>
      {:else}
        <Sheet roomy mood={invalidReason === "not_found" ? "gone" : "trouble"} title={t.invalid[invalidReason].title}>
          <p class="words">{t.invalid[invalidReason].body}</p>
          {#if invalidReason === "offline"}
            <div><V3Button kind="secondary" size="lg" working={retrying} onclick={retry}>{t.tryAgain}</V3Button></div>
          {/if}
        </Sheet>
      {/if}
    </div>
  {:else if phase === "loading"}
    <div role="status" aria-live="polite" class="flex flex-col items-center gap-4 py-16 text-info">
      <Spinner class="size-8" aria-hidden="true" />
      <p class="text-muted-foreground">{t.opening}</p>
    </div>
  {:else if phase === "invalid"}
    <EmptyState title={t.invalid[invalidReason].title} level={1}>
      <p>{t.invalid[invalidReason].body}</p>
    </EmptyState>
  {:else if phase === "locked"}
    <EmptyState title={t.password.title} level={1}>
      <p>{t.password.body}</p>
      <form onsubmit={unlock} class="mx-auto mt-2 w-full max-w-xs space-y-3 text-left">
        <PasswordInput
          id="portal-password"
          label={t.password.label}
          autocomplete="off"
          bind:value={password}
          disabled={unlocking}
          error={passwordError ? t.password[passwordError] : undefined}
        />
        <Button type="submit" disabled={unlocking || password.length === 0}>
          {unlocking ? t.password.opening : t.password.open}
        </Button>
      </form>
    </EmptyState>
  {:else if portal?.kind === "form"}
    <FormView form={portal} {locale} />
  {:else if portal}
    <DepositView {portal} {locale} />
  {/if}

  {#if phase !== "loading"}
    <p class="mt-8 text-center text-xs text-muted-foreground">
      {#each LOCALES as option, i (option)}
        {#if i > 0}<span aria-hidden="true"> · </span>{/if}
        {#if option === locale}
          <span class="text-foreground" aria-current="true">{depositStrings[option].languageName}</span>
        {:else}
          <TextLink
            lang={HTML_LANG[option]}
            onclick={() => (chosenLocale = option)}
          >
            {depositStrings[option].languageName}
          </TextLink>
        {/if}
      {/each}
    </p>
  {/if}
</PageLayout>

<style>
  .gate {
    width: 100%;
    max-width: 44rem;
    margin-inline: auto;
    color: var(--t-ink);
  }
  .words {
    font-size: 16px;
    line-height: 1.5;
  }
  form {
    display: grid;
    gap: 16px;
    padding-bottom: 8px;
  }
  form :global(.btn.lg) {
    height: 48px;
    font-size: 16px;
    border-radius: 12px;
  }
  /* Grey bars in the shape of what is coming. */
  .bars {
    display: grid;
    gap: 14px;
    padding-bottom: 12px;
    animation: breathe 1.8s ease-in-out infinite;
  }
  .bars i {
    height: 44px;
    border-radius: 11px;
    background: var(--t-sink);
  }
  .bars i:first-child {
    height: 18px;
    width: 60%;
    border-radius: 6px;
  }
  @keyframes breathe {
    50% {
      opacity: 0.45;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .bars {
      animation: none;
    }
  }
</style>
