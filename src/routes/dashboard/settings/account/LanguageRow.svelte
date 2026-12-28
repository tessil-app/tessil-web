<script lang="ts">
  // The account's language: the pages after sign-in follow it as they are
  // translated, and so will emails. Saved on the account, so it holds on
  // every device.

  import Notice from "$lib/components/v3/Notice.svelte";
  import Segmented from "$lib/components/v3/Segmented.svelte";
  import Setting from "$lib/components/v3/Setting.svelte";
  import { toast } from "$lib/components/v3/toast.svelte";
  import { appLocale, chooseLocale } from "$lib/i18n/app.svelte";
  import { isLocale, LANGUAGE_NAME, LOCALES } from "$lib/i18n/locale";

  import { settingsMessages } from "$lib/i18n/messages/settings";
  const t = $derived(settingsMessages[appLocale()].language);
  // Follows a choice made in the account menu too.
  let value = $derived<string>(appLocale());
  let error = $state<string | null>(null);

  async function save(next: string) {
    if (!isLocale(next)) return;
    error = null;
    try {
      await chooseLocale(next);
      toast.say(t.saved);
    } catch {
      value = appLocale();
      error = t.failed;
    }
  }
</script>

<Setting title="Language / Taal" body={t.body}>
  {#snippet control()}
    <Segmented
      label="Language / Taal"
      bind:value
      onChange={(next) => void save(next)}
      options={LOCALES.map((l) => ({ value: l as string, label: LANGUAGE_NAME[l] }))}
    />
  {/snippet}
  {#if error}<Notice kind="bad" title={error} />{/if}
</Setting>
