<script lang="ts">
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import PageLayout from "$lib/components/PageLayout.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import Ghost from "$lib/components/v3/Ghost.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import { api } from "$lib/api/client";
  import { auth } from "$lib/stores/auth.svelte";
  import {
    conditionalUiAvailable,
    isPasskeySupported,
    PasskeyError,
    signInWithPasskey,
  } from "$lib/auth/passkey";
  import { onMount } from "svelte";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { signinMessages } from "$lib/i18n/messages/signin";
  import { hrefFor } from "$lib/i18n/paths";

  const locale = $derived(appLocale());
  const t = $derived(signinMessages[locale].login);

  let email = $state("");
  let isSubmitting = $state(false);
  let submitted = $state(false);
  let errorMessage = $state<string | null>(null);
  // Arrived from a sign-in link that no longer works.
  let linkInvalid = $state(false);

  let code = $state("");
  let isVerifyingCode = $state(false);
  let codeError = $state<string | null>(null);

  let passkeySupported = $state(false);
  let isPasskeySigningIn = $state(false);
  let passkeyError = $state<string | null>(null);

  const codeDigits = $derived(code.replace(/\D/g, ""));
  const codeReady = $derived(codeDigits.length === 6);

  onMount(() => {
    linkInvalid = page.url.searchParams.get("error") === "link-invalid";
    if (auth.isAuthenticated) {
      goto("/dashboard", { replaceState: true });
      return;
    }

    passkeySupported = isPasskeySupported();
    if (!passkeySupported) return;

    // Fire-and-forget autofill passkey picker; cancels are silent.
    void (async () => {
      const supportsAutofill = await conditionalUiAvailable();
      if (!supportsAutofill || auth.isAuthenticated) return;
      try {
        await signInWithPasskey("conditional");
        await auth.refresh();
        goto(auth.homeAfterSignIn, { replaceState: true });
      } catch {
        // Conditional UI cancels are no-ops.
      }
    })();
  });

  async function handlePasskeyClick() {
    if (isPasskeySigningIn) return;
    passkeyError = null;
    isPasskeySigningIn = true;
    try {
      await signInWithPasskey("required");
      await auth.refresh();
      goto(auth.homeAfterSignIn, { replaceState: true });
    } catch (err) {
      if (err instanceof PasskeyError) {
        if (err.kind !== "cancelled") {
          passkeyError = err.message;
        }
      } else {
        passkeyError =
          err instanceof Error ? err.message : t.passkeyFailed;
      }
    } finally {
      isPasskeySigningIn = false;
    }
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (isSubmitting) return;
    errorMessage = null;
    linkInvalid = false;
    isSubmitting = true;
    try {
      await api.requestMagicLink(email, locale);
      submitted = true;
    } catch (err) {
      errorMessage =
        err instanceof Error ? err.message : t.genericError;
    } finally {
      isSubmitting = false;
    }
  }

  async function handleVerifyCode(e: SubmitEvent) {
    e.preventDefault();
    if (isVerifyingCode || !codeReady) return;
    codeError = null;
    isVerifyingCode = true;
    try {
      await api.verifyCode(codeDigits);
      await auth.refresh();
      goto(auth.homeAfterSignIn, { replaceState: true });
    } catch (err) {
      codeError =
        err instanceof Error
          ? err.message
          : t.codeMismatch;
    } finally {
      isVerifyingCode = false;
    }
  }

  function reset() {
    submitted = false;
    email = "";
    code = "";
    codeError = null;
  }
</script>

<Seo title={t.seoTitle} robots="noindex" />

<PageLayout>
  <div class="col">
    {#if submitted}
      <header>
        <Ghost state="sent" size={44} />
        <h1>{t.inboxTitle}</h1>
        <p class="lede">{t.inboxBefore} <b>{email}</b> {t.inboxAfter}</p>
      </header>

      <form onsubmit={handleVerifyCode} novalidate>
        <Field
          id="code"
          label={t.otherDevice}
          hint={t.otherDeviceBody}
          type="text"
          inputmode="numeric"
          autocomplete="one-time-code"
          placeholder="000000"
          maxlength={7}
          bind:value={code}
          disabled={isVerifyingCode}
          error={codeError ?? undefined}
        />
        <Button kind="secondary" size="lg" wide type="submit" working={isVerifyingCode} disabled={!codeReady}>
          {isVerifyingCode ? t.verifying : t.withCode}
        </Button>
      </form>

      <div><Button kind="plain" onclick={reset}>{t.another}</Button></div>
    {:else}
      <header>
        <Ghost state="idle" size={44} />
        <h1>{t.title}</h1>
        <p class="lede">{t.tagline}</p>
      </header>

      {#if linkInvalid}
        <Notice kind="warn" title={t.linkInvalid} />
      {/if}

      <form onsubmit={handleSubmit} novalidate>
        <Field
          id="email"
          label={t.email}
          type="email"
          placeholder={t.emailPlaceholder}
          autocomplete="email webauthn"
          required
          bind:value={email}
          disabled={isSubmitting}
          error={errorMessage ?? undefined}
        />
        <Button kind="primary" size="lg" wide type="submit" working={isSubmitting} disabled={email.length === 0}>
          {isSubmitting ? t.sending : t.send}
        </Button>
      </form>

      {#if passkeySupported}
        <p class="or"><span>{t.or}</span></p>
        <Button kind="secondary" size="lg" wide onclick={handlePasskeyClick} working={isPasskeySigningIn} ghost="locking">
          {isPasskeySigningIn ? t.waitingPasskey : t.withPasskey}
        </Button>
        {#if passkeyError}
          <Notice kind="bad" title={t.passkeyFailedTitle}>{passkeyError}</Notice>
        {:else}
          <p class="quiet">{t.passkeyHint}</p>
        {/if}
      {/if}

      <!-- What signing up costs, for those deciding whether to. -->
      <p class="quiet stores">
        <b>{t.storesTitle}.</b>
        {t.stores}
        <a href={hrefFor("/what-we-store", locale)}>{t.storesLink}</a>
      </p>
    {/if}
  </div>
</PageLayout>

<style>
  .col {
    max-width: 25rem;
    margin: 0 auto;
    display: grid;
    gap: 14px;
    color: var(--t-ink);
  }
  header {
    display: grid;
    gap: 6px;
    justify-items: start;
    margin-bottom: 6px;
  }
  h1 {
    margin: 8px 0 0;
    font-size: 26px;
    line-height: 1.15;
    font-weight: 520;
    letter-spacing: -0.03em;
  }
  .lede {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.5;
    color: var(--t-ink-2);
  }
  .lede b {
    font-weight: 520;
    color: var(--t-ink);
    overflow-wrap: anywhere;
  }
  form {
    display: grid;
    gap: 12px;
  }
  .or {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 12.5px;
    color: var(--t-ink-3);
  }
  .or::before,
  .or::after {
    content: "";
    flex: 1;
    height: 1px;
    background: var(--t-hair);
  }
  .quiet {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--t-ink-2);
  }
  .stores {
    margin-top: 10px;
    padding-top: 14px;
    border-top: 1px solid var(--t-hair);
  }
  .stores b {
    font-weight: 520;
    color: var(--t-ink);
  }
  .stores a {
    color: var(--t-ink);
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .stores a:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
    border-radius: 4px;
  }
</style>
