<script lang="ts">
  // A Field for a password, with a word that shows or hides what was typed.
  import type { HTMLInputAttributes } from "svelte/elements";
  import { page } from "$app/state";
  import { uiLocale } from "$lib/i18n/app.svelte";
  import { chromeMessages } from "$lib/i18n/messages/chrome";
  import { vaultMessages } from "$lib/i18n/messages/vault";
  import Button from "./Button.svelte";
  import Field from "./Field.svelte";

  interface Props extends Omit<HTMLInputAttributes, "class" | "value" | "type"> {
    label: string;
    value?: string;
    hint?: string;
    error?: string;
  }
  let { value = $bindable(""), ...rest }: Props = $props();

  const locale = $derived(uiLocale(page.url.pathname));
  const words = $derived(vaultMessages[locale].setup);
  const full = $derived(chromeMessages[locale].common);
  let shown = $state(false);
</script>

<Field {...rest} type={shown ? "text" : "password"} autocapitalize="off" spellcheck={false} bind:value>
  {#snippet trail()}
    <Button kind="plain" size="sm" aria-label={shown ? full.hidePassword : full.showPassword} onclick={() => (shown = !shown)}>
      {shown ? words.hide : words.show}
    </Button>
  {/snippet}
</Field>
