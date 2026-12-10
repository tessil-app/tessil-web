<script lang="ts">
  // The text is in content/, one file per language with the same sections.

  import { page } from "$app/state";
  import ProsePage from "$lib/components/ProsePage.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import { localeFromPath } from "$lib/i18n/locale";
  import En from "./content/en.svelte";
  import Nl from "./content/nl.svelte";

  const locale = $derived(localeFromPath(page.url.pathname));
  const meta = {
    "en": {
      "seoTitle": "Data Processing Agreement - Tessil",
      "description": "The agreement under which Tessil processes personal data for people who collect answers and files through forms: what is processed, security measures, sub-processors.",
      "title": "Data Processing Agreement",
      "tagline": "For forms, and transfers that others add to.",
      "updated": "December 10, 2026"
    },
    "nl": {
      "seoTitle": "Verwerkersovereenkomst - Tessil",
      "description": "De overeenkomst waaronder Tessil persoonsgegevens verwerkt voor wie antwoorden en bestanden verzamelt via formulieren: wat er wordt verwerkt, beveiliging, subverwerkers.",
      "title": "Verwerkersovereenkomst",
      "tagline": "Voor formulieren, en transfers waar anderen aan toevoegen.",
      "updated": "10 december 2026"
    }
  };
  const m = $derived(meta[locale]);
</script>

<Seo title={m.seoTitle} description={m.description} path="/dpa" />

<ProsePage title={m.title} tagline={m.tagline} updated={m.updated}>
  {#if locale === "nl"}
    <Nl />
  {:else}
    <En />
  {/if}
</ProsePage>
