<script lang="ts">
  import { goto } from "$app/navigation";
  import Button from "$lib/components/v3/Button.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import Ghost from "$lib/components/v3/Ghost.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import ProgressLine from "$lib/components/v3/ProgressLine.svelte";
  import Tick from "$lib/components/v3/Tick.svelte";
  import PageLayout from "$lib/components/PageLayout.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import { auth } from "$lib/stores/auth.svelte";
  import { api } from "$lib/api/client";
  import { enrollPasskey, PasskeyError } from "$lib/auth/passkey";
  import {
    canSetUpWithPasskey,
    prepareVaultSetup,
    prepareVaultSetupWith,
    type PreparedVaultSetup,
  } from "$lib/vault/client";
  import {
    evaluatePassword,
    MIN_PASSWORD_LENGTH,
    type PasswordStrength,
  } from "$lib/vault/strength";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { vaultMessages } from "$lib/i18n/messages/vault";

  const m = $derived(vaultMessages[appLocale()]);
  const t = $derived(m.setup);

  // "method" is only shown where a passkey can protect the vault: then the
  // user picks passkey or password. Elsewhere setup starts at "password".
  type Step = "loading" | "method" | "password" | "phrase";

  let step = $state<Step>("loading");
  let usedPasskey = $state(false);
  let isStartingPasskey = $state(false);
  let passkeyError = $state<string | null>(null);

  let methodChecked = false;
  $effect(() => {
    if (!auth.loaded || !auth.user || methodChecked) return;
    methodChecked = true;
    canSetUpWithPasskey()
      .then((can) => (step = can ? "method" : "password"))
      .catch(() => (step = "password"));
  });

  async function startWithPasskey() {
    if (!auth.user || isStartingPasskey) return;
    isStartingPasskey = true;
    passkeyError = null;
    try {
      // Use the passkeys the account has; make one if it has none.
      let { authenticators: passkeys } = await api.listPasskeys();
      if (passkeys.length === 0) {
        const created = await enrollPasskey(null);
        passkeys = [created.authenticator];
      }
      const result = await prepareVaultSetupWith(auth.user.id, { kind: "passkey", passkeys });
      if (!result.ok) {
        passkeyError =
          result.reason === "cancelled"
            ? t.dismissed
            : t.cannotProtect;
        return;
      }
      prepared = result.prepared;
      recoveryPhrase = result.prepared.recoveryPhrase;
      usedPasskey = true;
      step = "phrase";
    } catch (err) {
      passkeyError =
        err instanceof PasskeyError && err.kind === "cancelled"
          ? t.dismissed
          : err instanceof Error
            ? err.message
            : t.passkeyFailed;
    } finally {
      isStartingPasskey = false;
    }
  }

  let password = $state("");
  let shown = $state(false);
  let strength = $state<PasswordStrength>({
    score: 0,
    acceptable: false,
    warning: "",
    suggestions: [],
  });
  let isEvaluating = $state(false);
  let setupError = $state<string | null>(null);
  let isSubmittingSetup = $state(false);

  let recoveryPhrase = $state<string | null>(null);
  // Nothing is saved until the user confirms they have the phrase.
  let prepared: PreparedVaultSetup | null = null;
  let isFinishing = $state(false);
  let finishError = $state<string | null>(null);
  let phraseCopied = $state(false);
  let confirmChecked = $state(false);

  $effect(() => {
    const value = password;
    isEvaluating = true;
    let cancelled = false;
    evaluatePassword(value)
      .then((result) => {
        if (!cancelled) strength = result;
      })
      .catch(() => {
        if (!cancelled) {
          strength = { score: 0, acceptable: false, warning: "", suggestions: [] };
        }
      })
      .finally(() => {
        if (!cancelled) isEvaluating = false;
      });
    return () => {
      cancelled = true;
    };
  });

  // Wait for auth.loaded; otherwise we'd bounce real users to /login on refresh.
  $effect(() => {
    if (!auth.loaded) return;
    if (!auth.isAuthenticated) {
      goto("/login", { replaceState: true });
      return;
    }
    if (auth.user?.vaultSetupCompletedAt) {
      goto("/dashboard", { replaceState: true });
    }
  });

  // One field with "Show" in place of typing it twice. The recovery
  // phrase is the way back from a mistyped password.
  const canSubmitPassword = $derived(strength.acceptable && !isSubmittingSetup);

  async function handleSubmitPassword(e: SubmitEvent) {
    e.preventDefault();
    if (!canSubmitPassword || !auth.user) return;
    setupError = null;
    isSubmittingSetup = true;
    try {
      prepared = await prepareVaultSetup(auth.user.id, password);
      recoveryPhrase = prepared.recoveryPhrase;
      step = "phrase";
    } catch (err) {
      setupError =
        err instanceof Error ? err.message : t.setupFailedBody;
    } finally {
      isSubmittingSetup = false;
    }
  }

  async function copyPhrase() {
    if (!recoveryPhrase) return;
    try {
      await navigator.clipboard.writeText(recoveryPhrase);
      phraseCopied = true;
      setTimeout(() => (phraseCopied = false), 2000);
    } catch {
      // Clipboard API can fail in insecure contexts; user can copy manually from the revealed words.
    }
  }

  function downloadPhrase() {
    if (!recoveryPhrase) return;
    const body = m.phrase.file(recoveryPhrase);
    const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tessil-recovery-phrase.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function finishSetup() {
    if (!prepared || isFinishing || !confirmChecked) return;
    isFinishing = true;
    finishError = null;
    try {
      await prepared.commit();
      auth.markVaultSetupComplete(new Date().toISOString());
      goto("/dashboard", { replaceState: true });
    } catch (err) {
      finishError =
        err instanceof Error ? err.message : t.saveFailed;
    } finally {
      isFinishing = false;
    }
  }

  const words = $derived(recoveryPhrase ? recoveryPhrase.split(" ") : []);
  const strengthLine = $derived(
    password.length === 0
      ? m.strength.hint(MIN_PASSWORD_LENGTH)
      : isEvaluating
        ? m.strength.checking
        : password.length < MIN_PASSWORD_LENGTH
          ? `${m.strength.scores[strength.score]}, ${m.strength.more(MIN_PASSWORD_LENGTH - password.length)}`
          : !strength.acceptable && strength.warning
            ? `${m.strength.scores[strength.score]}. ${strength.warning}`
            : m.strength.scores[strength.score],
  );
</script>

<Seo title={t.seoTitle} robots="noindex" />

<PageLayout>
  <div class="col">
    {#if step === "loading"}
      <p class="quiet" role="status" aria-live="polite">{t.loading}</p>
    {:else if step === "phrase" && recoveryPhrase}
      <header>
        <span class="steps">{t.step(2)}</span>
        <h1>{t.phraseTitle}</h1>
        <p class="lede">{usedPasskey ? t.taglinePhrasePasskey : t.taglinePhrasePassword}</p>
      </header>

      <ol class="words" translate="no">
        {#each words as word, i (i)}
          <li><span>{i + 1}</span>{word}</li>
        {/each}
      </ol>
      <div class="row">
        <Button kind="secondary" size="sm" onclick={copyPhrase}>
          {#key phraseCopied}<span class="t-in">{phraseCopied ? m.phrase.copied : m.phrase.copy}</span>{/key}
        </Button>
        <Button kind="secondary" size="sm" onclick={downloadPhrase}>{m.phrase.download}</Button>
      </div>

      <Tick bind:checked={confirmChecked} disabled={isFinishing} help={t.tickHelp}>{t.tick}</Tick>

      {#if finishError}
        <Notice kind="bad" title={t.saveFailed}>{finishError}</Notice>
      {/if}

      <Button kind="primary" size="lg" wide onclick={finishSetup} disabled={!confirmChecked} working={isFinishing}>
        {t.finish}
      </Button>
    {:else}
      <header>
        <Ghost state="idle" size={44} />
        <span class="steps">{t.step(1)}</span>
        <h1>{t.title}</h1>
        <p class="lede">{t.why}</p>
        <ul class="gets">
          {#each t.gets as line (line)}
            <li>{line}</li>
          {/each}
        </ul>
      </header>

      {#if step === "method"}
        <Button kind="primary" size="lg" wide onclick={startWithPasskey} working={isStartingPasskey}>
          {t.withPasskey}
        </Button>
        <p class="quiet">{t.passkeyNote}</p>
        {#if passkeyError}
          <Notice kind="bad" title={t.passkeyFailedTitle}>{passkeyError}</Notice>
        {/if}
        <Button kind="secondary" size="lg" wide onclick={() => (step = "password")} disabled={isStartingPasskey}>
          {t.usePassword}
        </Button>
      {:else}
        <form onsubmit={handleSubmitPassword} novalidate>
          <Field
            id="vault-password"
            label={t.vaultPassword}
            type={shown ? "text" : "password"}
            autocomplete="new-password"
            autocapitalize="off"
            spellcheck={false}
            required
            bind:value={password}
            disabled={isSubmittingSetup}
          >
            {#snippet trail()}
              <Button kind="plain" size="sm" onclick={() => (shown = !shown)}>{shown ? t.hide : t.show}</Button>
            {/snippet}
          </Field>
          <div class="strength" class:ok={strength.acceptable}>
            <ProgressLine
              value={password.length === 0 ? 0 : (strength.score + 1) / 5}
              label={t.strengthLabel}
            />
            <span aria-live="polite">{strengthLine}</span>
          </div>
          {#if setupError}
            <Notice kind="bad" title={t.setupFailed}>{setupError}</Notice>
          {/if}
          <p class="quiet">{t.noReset}</p>
          <Button kind="primary" size="lg" wide type="submit" disabled={!canSubmitPassword} working={isSubmittingSetup}>
            {t.continue}
          </Button>
        </form>
      {/if}

      <p class="skip">
        <a href="/dashboard">{t.notNow}</a>
        <span>{t.later}</span>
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
  .steps {
    margin-top: 8px;
    font-size: 12.5px;
    color: var(--t-ink-2);
    font-variant-numeric: tabular-nums;
  }
  h1 {
    margin: 0;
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
  .gets {
    margin: 4px 0 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 4px;
    font-size: 14px;
  }
  .gets li {
    display: flex;
    gap: 9px;
    align-items: baseline;
  }
  .gets li::before {
    content: "";
    flex: none;
    width: 6px;
    height: 6px;
    background: var(--t-blue);
    transform: translateY(-2px);
  }
  form {
    display: grid;
    gap: 12px;
  }
  .strength {
    display: grid;
    gap: 5px;
    margin-top: -4px;
    font-size: 12.5px;
    color: var(--t-ink-2);
  }
  .strength.ok span {
    color: var(--t-green);
  }
  .quiet {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--t-ink-2);
  }
  .words {
    margin: 0;
    padding: 14px 16px;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 9px 12px;
    border: 1px solid var(--t-hair);
    border-radius: 11px;
    background: var(--t-paper, transparent);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 14px;
  }
  .words li {
    display: flex;
    gap: 8px;
    align-items: baseline;
    min-width: 0;
  }
  .words span {
    width: 1.2em;
    text-align: right;
    font-size: 11.5px;
    color: var(--t-ink-3);
    font-variant-numeric: tabular-nums;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 6px;
  }
  .skip {
    margin: 6px 0 0;
    font-size: 12.5px;
    line-height: 1.5;
    color: var(--t-ink-2);
  }
  .skip a {
    color: var(--t-ink);
    text-decoration: underline;
    text-underline-offset: 3px;
    margin-right: 4px;
  }
  .skip a:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
    border-radius: 4px;
  }
  @media (max-width: 420px) {
    .words {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
