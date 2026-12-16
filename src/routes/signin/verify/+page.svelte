<script lang="ts">
  // Landing page for the emailed sign-in link. The token arrives in the URL
  // fragment, so it is never sent to the server by the click itself and cannot
  // be consumed by a mail scanner prefetching the URL. This page reads it and
  // POSTs it to the API.
  import { goto } from "$app/navigation";
  import { api } from "$lib/api/client";
  import PageLayout from "$lib/components/PageLayout.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import Ghost from "$lib/components/v3/Ghost.svelte";
  import { auth } from "$lib/stores/auth.svelte";
  import { onMount } from "svelte";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { signinMessages } from "$lib/i18n/messages/signin";

  const t = $derived(signinMessages[appLocale()].verify);

  let failed = $state(false);

  onMount(() => {
    const fragment = window.location.hash.replace(/^#/, "");
    const token = new URLSearchParams(fragment).get("token");

    // Strip the fragment so Back/Forward, screenshots, or a shared tab cannot
    // re-expose the token.
    history.replaceState(null, "", window.location.pathname);

    if (!token) {
      failed = true;
      return;
    }

    void redeem(token);
  });

  async function redeem(token: string) {
    try {
      const result = await api.verifyMagicLink(token);

      if (result.action === "code_issued" && result.code) {
        // Opened on a different device. Hand the code to /signin/code via the
        // fragment, matching what the old GET redirect did.
        const params = new URLSearchParams({
          code: result.code,
          exp: String(result.expiresIn ?? 0),
        });
        await goto(`/signin/code#${params.toString()}`, { replaceState: true });
        return;
      }

      await auth.refresh();
      await goto(auth.homeAfterSignIn, { replaceState: true });
    } catch {
      // Consumed, expired, and not-found are deliberately indistinguishable.
      failed = true;
    }
  }
</script>

<Seo title={t.seoTitle} robots="noindex" />

<PageLayout>
  <div class="col">
    {#if failed}
      <header>
        <Ghost state="trouble" size={44} />
        <h1>{t.failedTitle}</h1>
        <p class="lede">{t.fresh}</p>
      </header>
      <Button kind="primary" size="lg" wide href="/login">{t.back}</Button>
      <p class="quiet">{t.failedTagline}</p>
    {:else}
      <header aria-live="polite">
        <Ghost state="locking" size={44} />
        <h1>{t.title}</h1>
        <p class="lede">{t.tagline}</p>
      </header>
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
  .quiet {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--t-ink-2);
  }
</style>
