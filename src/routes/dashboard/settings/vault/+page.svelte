<script lang="ts">
  // Both operations ask for proof again. The password can be set with the
  // old password, the recovery phrase (a forgotten password) or a passkey
  // (a vault that has none yet). A new phrase needs the password or a
  // passkey, not the phrase it replaces.
  import Button from "$lib/components/v3/Button.svelte";
  import { unfold } from "$lib/components/v3/motion";
  import Notice from "$lib/components/v3/Notice.svelte";
  import PasswordField from "$lib/components/v3/PasswordField.svelte";
  import ProgressLine from "$lib/components/v3/ProgressLine.svelte";
  import Segmented from "$lib/components/v3/Segmented.svelte";
  import Setting from "$lib/components/v3/Setting.svelte";
  import SettingGroup from "$lib/components/v3/SettingGroup.svelte";
  import Tick from "$lib/components/v3/Tick.svelte";
  import { auth } from "$lib/stores/auth.svelte";
  import VaultProof from "$lib/components/VaultProof.svelte";
  import {
    regeneratePhrase,
    setVaultPassword,
    vaultHasPassword,
    type VaultAccess,
  } from "$lib/vault/client";
  import { vaultFailureMessage } from "$lib/vault/messages";
  import {
    readVaultHoldDays,
    setVaultHoldDays,
    subscribeToVaultState,
    vaultOpenUntil,
    VAULT_HOLD_DAYS,
    type VaultHoldDays,
  } from "$lib/vault/session";
  import { onMount } from "svelte";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { vaultMessages } from "$lib/i18n/messages/vault";

  const m = $derived(vaultMessages[appLocale()]);
  const t = $derived(m.settings);
  import {
    evaluatePassword,
    MIN_PASSWORD_LENGTH,
    type PasswordStrength,
  } from "$lib/vault/strength";

  // ─── Change password ──────────────────────────────────────────────────────

  let hasPassword = $state(true);
  let pwProof = $state<VaultAccess | null>(null);
  let pwNew = $state("");

  onMount(async () => {
    hasPassword = await vaultHasPassword(true).catch(() => true);
  });
  let pwConfirm = $state("");
  let pwStrength = $state<PasswordStrength>({
    score: 0,
    acceptable: false,
    warning: "",
    suggestions: [],
  });
  let isEvaluatingPw = $state(false);
  let isChangingPassword = $state(false);
  let changePwError = $state<string | null>(null);
  let changePwSuccess = $state(false);

  $effect(() => {
    const value = pwNew;
    isEvaluatingPw = true;
    let cancelled = false;
    evaluatePassword(value)
      .then((r) => {
        if (!cancelled) pwStrength = r;
      })
      .catch(() => {
        if (!cancelled) {
          pwStrength = { score: 0, acceptable: false, warning: "", suggestions: [] };
        }
      })
      .finally(() => {
        if (!cancelled) isEvaluatingPw = false;
      });
    return () => {
      cancelled = true;
    };
  });

  const pwMatches = $derived(pwNew.length > 0 && pwNew === pwConfirm);
  const pwSameAsCurrent = $derived(
    pwNew.length > 0 && pwProof?.kind === "password" && pwNew === pwProof.password,
  );
  const canChangePassword = $derived(
    !isChangingPassword &&
      pwProof !== null &&
      pwStrength.acceptable &&
      pwMatches &&
      !pwSameAsCurrent,
  );

  async function handleChangePassword(e: SubmitEvent) {
    e.preventDefault();
    if (!canChangePassword || !auth.user) return;
    changePwError = null;
    changePwSuccess = false;
    isChangingPassword = true;
    try {
      const result = await setVaultPassword(auth.user.id, pwNew, pwProof!);
      if (!result.ok) {
        changePwError = vaultFailureMessage(result.reason);
        return;
      }
      changePwSuccess = true;
      hasPassword = true;
      open = null;
      pwNew = "";
      pwConfirm = "";
    } catch (err) {
      changePwError =
        err instanceof Error ? err.message : t.changeFailedBody;
    } finally {
      isChangingPassword = false;
    }
  }

  const strengthLine = $derived(
    pwNew.length === 0
      ? m.strength.hint(MIN_PASSWORD_LENGTH)
      : isEvaluatingPw
        ? m.strength.checking
        : pwSameAsCurrent
          ? t.sameAsCurrent
          : pwNew.length < MIN_PASSWORD_LENGTH
            ? `${m.strength.scores[pwStrength.score]}, ${m.strength.more(MIN_PASSWORD_LENGTH - pwNew.length)}`
            : !pwStrength.acceptable && pwStrength.warning
              ? `${m.strength.scores[pwStrength.score]}. ${pwStrength.warning}`
              : m.strength.scores[pwStrength.score],
  );

  // One of the two forms is open at a time.
  let open = $state<"password" | "phrase" | null>(null);

  function show(which: "password" | "phrase") {
    open = open === which ? null : which;
    pwProof = null;
    pwNew = "";
    pwConfirm = "";
    changePwError = null;
    changePwSuccess = false;
    regenProof = null;
    regenError = null;
  }

  // ─── Regenerate recovery phrase ───────────────────────────────────────────

  let regenProof = $state<VaultAccess | null>(null);
  let isRegenerating = $state(false);
  let regenError = $state<string | null>(null);
  let regenNewPhrase = $state<string | null>(null);
  let regenCopied = $state(false);
  let regenDoneChecked = $state(false);

  const canRegenerate = $derived(
    !isRegenerating && regenProof !== null && regenNewPhrase === null,
  );

  async function handleRegenerate(e: SubmitEvent) {
    e.preventDefault();
    if (!canRegenerate || !auth.user) return;
    regenError = null;
    isRegenerating = true;
    try {
      const result = await regeneratePhrase(auth.user.id, regenProof!);
      if (!result.ok) {
        regenError = vaultFailureMessage(result.reason);
        return;
      }
      regenNewPhrase = result.recoveryPhrase;
      regenDoneChecked = false;
    } catch (err) {
      regenError =
        err instanceof Error ? err.message : t.regenFailedBody;
    } finally {
      isRegenerating = false;
    }
  }

  async function copyRegenPhrase() {
    if (!regenNewPhrase) return;
    try {
      await navigator.clipboard.writeText(regenNewPhrase);
      regenCopied = true;
      setTimeout(() => (regenCopied = false), 2000);
    } catch {
      // ignore - user can copy manually
    }
  }

  function downloadRegenPhrase() {
    if (!regenNewPhrase) return;
    const body = m.phrase.file(regenNewPhrase);
    const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "tessil-recovery-phrase.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  function finishRegen() {
    regenDoneChecked = false;
    regenNewPhrase = null;
    open = null;
  }

  const regenWords = $derived(regenNewPhrase ? regenNewPhrase.split(" ") : []);

  // ─── how long the vault stays open on this device ─────────────────────────
  let holdDays = $state<VaultHoldDays>(1);
  let openUntil = $state<Date | null>(null);
  const untilFmt = $derived(new Intl.DateTimeFormat(appLocale() === "nl" ? "nl-NL" : undefined, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }));

  async function refreshOpenUntil() {
    openUntil = auth.user ? await vaultOpenUntil(auth.user.id) : null;
  }

  onMount(() => {
    holdDays = readVaultHoldDays();
    void refreshOpenUntil();
    return subscribeToVaultState(() => void refreshOpenUntil());
  });

  async function chooseHold(days: VaultHoldDays) {
    holdDays = days;
    await setVaultHoldDays(days);
    await refreshOpenUntil();
  }
</script>

<SettingGroup>
  <Setting title={t.holdTitle} body={t.holdBody}>
    {#snippet control()}
      <Segmented
        label={t.holdLabel}
        options={VAULT_HOLD_DAYS.map((d) => ({ value: String(d), label: t.days(d) }))}
        value={String(holdDays)}
        onChange={(v) => void chooseHold(Number(v) as VaultHoldDays)}
      />
    {/snippet}
    <p class="quiet" aria-live="polite">{openUntil ? t.openUntil(untilFmt.format(openUntil)) : t.locked}</p>
  </Setting>
</SettingGroup>

<SettingGroup>
  <Setting title={hasPassword ? t.changeTitle : t.addTitle} body={hasPassword ? t.changeBody : t.addBody}>
    {#snippet control()}
      <Button kind={open === "password" ? "soft" : "secondary"} aria-expanded={open === "password"} onclick={() => show("password")} disabled={isChangingPassword}>
        {open === "password" ? t.cancel : hasPassword ? t.change : t.add}
      </Button>
    {/snippet}
    {#if changePwSuccess}
      <Notice kind="ok" title={t.updatedTitle}>{t.updatedBody}</Notice>
    {/if}
    {#if open === "password"}
      <form onsubmit={handleChangePassword} novalidate transition:unfold={{ duration: 200 }}>
        <VaultProof
          bind:access={pwProof}
          idPrefix="vault-current"
          passwordLabel={t.currentPassword}
          disabled={isChangingPassword}
        />
        <div class="new">
          <PasswordField
            id="vault-new-password"
            label={t.newPassword}
            autocomplete="new-password"
            required
            bind:value={pwNew}
            disabled={isChangingPassword}
          />
          <div class="strength" class:ok={pwStrength.acceptable && !pwSameAsCurrent}>
            <ProgressLine value={pwNew.length === 0 ? 0 : (pwStrength.score + 1) / 5} label={m.setup.strengthLabel} />
            <span aria-live="polite">{strengthLine}</span>
          </div>
        </div>
        <PasswordField
          id="vault-confirm-password"
          label={t.confirmNew}
          autocomplete="new-password"
          required
          bind:value={pwConfirm}
          disabled={isChangingPassword}
          error={pwConfirm.length > 0 && !pwMatches ? m.strength.noMatch : undefined}
        />
        {#if changePwError}
          <Notice kind="bad" title={t.changeFailed}>{changePwError}</Notice>
        {/if}
        <div>
          <Button kind="primary" type="submit" disabled={!canChangePassword && !isChangingPassword} working={isChangingPassword}>
            {isChangingPassword ? t.updating : hasPassword ? t.update : t.add}
          </Button>
        </div>
      </form>
    {/if}
  </Setting>

  <Setting title={t.phraseTitle} body={t.phraseBody}>
    {#snippet control()}
      {#if regenNewPhrase === null}
        <Button kind={open === "phrase" ? "soft" : "secondary"} aria-expanded={open === "phrase"} onclick={() => show("phrase")} disabled={isRegenerating}>
          {open === "phrase" ? t.cancel : t.generate}
        </Button>
      {/if}
    {/snippet}
    {#if regenNewPhrase !== null}
      <div class="fresh" transition:unfold={{ duration: 200 }}>
        <Notice kind="warn" title={t.saveNewTitle}>{t.saveNewBody}</Notice>
        <ol class="words" translate="no">
          {#each regenWords as word, i (i)}<li><span>{i + 1}</span>{word}</li>{/each}
        </ol>
        <div class="row">
          <Button size="sm" onclick={copyRegenPhrase}>
            {#key regenCopied}<span class="t-in">{regenCopied ? m.phrase.copied : m.phrase.copy}</span>{/key}
          </Button>
          <Button size="sm" onclick={downloadRegenPhrase}>{m.phrase.download}</Button>
        </div>
        <Tick bind:checked={regenDoneChecked} help={m.setup.tickHelp}>{m.setup.tick}</Tick>
        <div><Button kind="primary" disabled={!regenDoneChecked} onclick={finishRegen}>{t.done}</Button></div>
      </div>
    {:else if open === "phrase"}
      <form onsubmit={handleRegenerate} novalidate transition:unfold={{ duration: 200 }}>
        <VaultProof
          bind:access={regenProof}
          allow={["password", "passkey"]}
          idPrefix="regen-current"
          passwordLabel={t.confirmPassword}
          disabled={isRegenerating}
        />
        {#if regenError}
          <Notice kind="bad" title={t.regenFailed}>{regenError}</Notice>
        {/if}
        <div>
          <Button kind="careful" type="submit" disabled={!canRegenerate && !isRegenerating} working={isRegenerating}>
            {isRegenerating ? t.generating : t.replace}
          </Button>
        </div>
      </form>
    {/if}
  </Setting>
</SettingGroup>

<style>
  form,
  .fresh {
    display: grid;
    gap: 14px;
    max-width: 25rem;
  }
  .new {
    display: grid;
    gap: 8px;
  }
  .strength {
    display: grid;
    gap: 5px;
    font-size: 12.5px;
    color: var(--t-ink-2);
  }
  .strength.ok span {
    color: var(--t-green);
  }
  .quiet {
    margin: 0;
    font-size: 12.5px;
    color: var(--t-ink-2);
  }
  .words {
    margin: 0;
    padding: 14px 16px;
    list-style: none;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 9px 12px;
    border-radius: 11px;
    background: var(--t-paper);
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
  }
  @media (max-width: 420px) {
    .words {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
