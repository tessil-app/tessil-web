<script lang="ts">
  // Code arrives in the URL fragment; never sent to the server.
  import PageLayout from "$lib/components/PageLayout.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import Ghost from "$lib/components/v3/Ghost.svelte";
  import { onMount } from "svelte";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { signinMessages } from "$lib/i18n/messages/signin";

  const t = $derived(signinMessages[appLocale()].code);

  let code = $state<string | null>(null);
  let secondsRemaining = $state<number | null>(null);
  let copied = $state(false);
  let intervalId: ReturnType<typeof setInterval> | null = null;

  const formattedCode = $derived(
    code ? `${code.slice(0, 3)} ${code.slice(3, 6)}` : "",
  );

  const expired = $derived(
    secondsRemaining !== null && secondsRemaining <= 0,
  );

  const timeLabel = $derived.by(() => {
    if (secondsRemaining === null) return "";
    if (secondsRemaining <= 0) return t.expired;
    return t.left(Math.floor(secondsRemaining / 60), secondsRemaining % 60);
  });

  onMount(() => {
    const fragment = window.location.hash.replace(/^#/, "");
    if (!fragment) return;

    const params = new URLSearchParams(fragment);
    const rawCode = params.get("code");
    const rawExp = params.get("exp");

    // Strip fragment so Back/Forward or shared snapshots don't re-expose the code.
    history.replaceState(null, "", window.location.pathname);

    if (!rawCode || !/^\d{6}$/.test(rawCode)) return;
    code = rawCode;

    const expSeconds = rawExp ? parseInt(rawExp, 10) : NaN;
    if (Number.isFinite(expSeconds) && expSeconds > 0) {
      const expiresAt = Date.now() + expSeconds * 1000;
      const tick = () => {
        secondsRemaining = Math.max(
          0,
          Math.round((expiresAt - Date.now()) / 1000),
        );
        if (secondsRemaining <= 0 && intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
      };
      tick();
      intervalId = setInterval(tick, 1000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  });

  async function handleCopy() {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      copied = true;
      setTimeout(() => {
        copied = false;
      }, 2000);
    } catch {
      // Clipboard API can fail in insecure contexts; user can type the code manually.
    }
  }
</script>

<Seo title={t.seoTitle} robots="noindex" />

<PageLayout>
  <div class="col">
    {#if code === null}
      <header>
        <Ghost state="trouble" size={44} />
        <h1>{t.noneTitle}</h1>
        <p class="lede">{t.none}</p>
      </header>
      <Button kind="primary" size="lg" wide href="/login">{t.back}</Button>
    {:else if expired}
      <header>
        <Ghost state="gone" size={44} />
        <h1>{t.expiredTitle}</h1>
        <p class="lede">{t.expiredBody}</p>
      </header>
      <Button kind="primary" size="lg" wide href="/login">{t.newLink}</Button>
    {:else}
      <header>
        <Ghost state="idle" size={44} />
        <h1>{t.title}</h1>
        <p class="lede">{t.tagline}</p>
      </header>

      <div class="code" aria-label={t.codeLabel} translate="no">{formattedCode}</div>
      <div class="under">
        {#if secondsRemaining !== null}
          <span aria-live="polite">{timeLabel}</span>
        {/if}
        <Button kind="secondary" size="sm" onclick={handleCopy}>
          {#key copied}<span class="t-in">{copied ? t.copied : t.copy}</span>{/key}
        </Button>
      </div>

      <p class="quiet"><b>{t.nextTitle}.</b> {t.next}</p>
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
  .code {
    padding: 22px 12px;
    border: 1px solid var(--t-hair);
    border-radius: 11px;
    background: var(--t-panel);
    text-align: center;
    font-size: 44px;
    line-height: 1;
    font-weight: 480;
    letter-spacing: 0.08em;
    font-variant-numeric: tabular-nums;
    user-select: all;
  }
  .under {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 26px;
    font-size: 12.5px;
    color: var(--t-ink-2);
    font-variant-numeric: tabular-nums;
  }
  .under :global(.btn) {
    margin-left: auto;
  }
  .quiet {
    margin: 6px 0 0;
    padding-top: 14px;
    border-top: 1px solid var(--t-hair);
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--t-ink-2);
  }
  .quiet b {
    font-weight: 520;
    color: var(--t-ink);
  }
  @media (max-width: 380px) {
    .code {
      font-size: 36px;
    }
  }
</style>
