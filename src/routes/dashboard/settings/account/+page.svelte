<script lang="ts">
  import { goto } from "$app/navigation";
  import Button from "$lib/components/v3/Button.svelte";
  import Dialog from "$lib/components/v3/Dialog.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import Setting from "$lib/components/v3/Setting.svelte";
  import SettingGroup from "$lib/components/v3/SettingGroup.svelte";
  import { api } from "$lib/api/client";
  import { auth } from "$lib/stores/auth.svelte";
  import PlanRow from "./PlanRow.svelte";
  import LanguageRow from "./LanguageRow.svelte";

  import { appLocale } from "$lib/i18n/app.svelte";
  import { settingsMessages } from "$lib/i18n/messages/settings";
  const t = $derived(settingsMessages[appLocale()].account);
  let isExporting = $state(false);
  let exportError = $state<string | null>(null);

  let confirming = $state(false);
  let confirmEmail = $state("");
  let isDeleting = $state(false);
  let errorMessage = $state<string | null>(null);

  async function exportAccount() {
    if (isExporting) return;
    isExporting = true;
    exportError = null;
    try {
      const { blob, filename } = await api.exportMyAccount();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      exportError = err instanceof Error ? err.message : t.exportFailed;
    } finally {
      isExporting = false;
    }
  }

  function startConfirm() {
    confirming = true;
    confirmEmail = "";
    errorMessage = null;
  }

  function cancelConfirm() {
    if (isDeleting) return;
    confirming = false;
    confirmEmail = "";
    errorMessage = null;
  }

  async function deleteAccount(e: SubmitEvent) {
    e.preventDefault();
    if (isDeleting || confirmEmail.trim() !== auth.user?.email) return;
    isDeleting = true;
    errorMessage = null;
    try {
      await api.deleteMyAccount(confirmEmail);
      auth.user = null;
      await goto("/?deleted=1", { replaceState: true });
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : t.deleteFailed;
    } finally {
      isDeleting = false;
    }
  }
</script>

<SettingGroup>
  {#if auth.user}
    {@const email = auth.user.email}
    <Setting title={t.emailTitle} body={t.emailBody}>
      {#snippet control()}<span class="value">{email}</span>{/snippet}
    </Setting>
  {/if}
  <PlanRow />
  <LanguageRow />
</SettingGroup>

<SettingGroup>
  <Setting title={t.dataTitle} body={t.dataBody}>
    {#snippet control()}
      <Button onclick={exportAccount} working={isExporting}>{isExporting ? t.preparing : t.export}</Button>
    {/snippet}
    {#if exportError}
      <Notice kind="bad" title={exportError}>
        {#snippet action()}<Button kind="plain" size="sm" onclick={exportAccount}>{t.retry}</Button>{/snippet}
      </Notice>
    {/if}
  </Setting>
  <Setting title={t.dangerTitle} body={t.dangerBody}>
    {#snippet control()}<Button kind="careful" onclick={startConfirm}>{t.deleteAccount}</Button>{/snippet}
  </Setting>
</SettingGroup>

<Dialog open={confirming} title={t.deleteAsk} onClose={cancelConfirm}>
  <form id="delete-account" onsubmit={deleteAccount} novalidate>
    <p>{t.dangerBody}</p>
    <Field
      id="confirm-email"
      type="email"
      label={t.typeToConfirm(auth.user?.email ?? "")}
      bind:value={confirmEmail}
      autocomplete="off"
      autocapitalize="off"
      spellcheck={false}
      error={errorMessage ?? undefined}
      disabled={isDeleting}
    />
  </form>
  {#snippet actions()}
    <Button kind="soft" onclick={cancelConfirm} disabled={isDeleting}>{t.keep}</Button>
    <Button
      kind="final"
      type="submit"
      form="delete-account"
      working={isDeleting}
      disabled={confirmEmail.trim() !== auth.user?.email}
    >
      {isDeleting ? t.deleting : t.permanently}
    </Button>
  {/snippet}
</Dialog>

<style>
  .value {
    color: var(--t-ink);
  }
  form {
    display: grid;
    gap: 12px;
    padding-top: 4px;
  }
  p {
    margin: 0;
  }
  form :global(label) {
    color: var(--t-ink);
    overflow-wrap: anywhere;
  }
</style>
