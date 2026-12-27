<script lang="ts">
  // "Prove it's you" for anything that changes how the vault opens. Offers
  // whichever of password, recovery phrase and passkey this vault has and
  // the caller allows, and hands back the chosen proof.

  import Button from "$lib/components/v3/Button.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import PasswordField from "$lib/components/v3/PasswordField.svelte";
  import {
    passkeysThatUnlock,
    vaultHasPassword,
    type VaultAccess,
  } from "$lib/vault/client";
  import { passkeyUnlockPossible } from "$lib/vault/passkeyUnlock";
  import { onMount } from "svelte";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { settingsMessages } from "$lib/i18n/messages/settings";

  const t = $derived(settingsMessages[appLocale()].proof);

  type Kind = VaultAccess["kind"];

  interface Props {
    /** The proof as entered so far; null while incomplete. */
    access: VaultAccess | null;
    /** Which kinds this action accepts. */
    allow?: Kind[];
    idPrefix: string;
    disabled?: boolean;
    /** Label for the password field, e.g. "Current password". */
    passwordLabel?: string;
  }

  let {
    access = $bindable(null),
    allow = ["password", "phrase", "passkey"],
    idPrefix,
    disabled = false,
    passwordLabel,
  }: Props = $props();

  let available = $state<Kind[]>([]);
  let kind = $state<Kind | null>(null);
  let password = $state("");
  let phrase = $state("");

  onMount(async () => {
    const [hasPassword, passkeys] = await Promise.all([
      vaultHasPassword(true).catch(() => false),
      passkeysThatUnlock().catch(() => []),
    ]);
    const found: Kind[] = [];
    if (hasPassword) found.push("password");
    if (passkeys.length > 0 && passkeyUnlockPossible()) found.push("passkey");
    found.push("phrase");
    available = found.filter((k) => allow.includes(k));
    kind = available[0] ?? null;
  });

  $effect(() => {
    if (kind === "password") access = password.length > 0 ? { kind, password } : null;
    else if (kind === "phrase") access = phrase.trim().length > 0 ? { kind, phrase } : null;
    else if (kind === "passkey") access = { kind };
    else access = null;
  });

  /** Clears what was typed, after a successful action. */
  export function reset() {
    password = "";
    phrase = "";
  }
</script>

<div class="proof">
  {#if kind === "password"}
    <PasswordField
      id="{idPrefix}-password"
      label={passwordLabel ?? t.vaultPassword}
      autocomplete="current-password"
      required
      bind:value={password}
      {disabled}
    />
  {:else if kind === "phrase"}
    <Field id="{idPrefix}-phrase" label={t.phrase} placeholder={t.phrasePlaceholder} area rows={2} bind:value={phrase} {disabled} />
  {:else if kind === "passkey"}
    <p>{t.passkeyNote}</p>
  {/if}

  {#if available.length > 1}
    <div class="other">
      {#each available.filter((k) => k !== kind) as other (other)}
        <Button kind="soft" size="sm" onclick={() => (kind = other)} {disabled}>{t.useInstead[other]}</Button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .proof {
    display: grid;
    gap: 8px;
  }
  p {
    margin: 0;
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .other {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
</style>
