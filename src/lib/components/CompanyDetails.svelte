<script lang="ts">
  // Name, address and registration numbers, as Dutch law asks of a business site.

  import { company } from "$lib/config/company";
  import type { Locale } from "$lib/i18n/locale";

  let { locale = "en" }: { locale?: Locale } = $props();
  const words = $derived(
    locale === "nl"
      ? { kvk: "KvK-nummer", vat: "Btw-nummer", country: "Nederland" }
      : { kvk: "Chamber of Commerce (KvK) number", vat: "VAT number", country: "The Netherlands" },
  );
</script>

<address class="not-italic text-muted-foreground">
  {company("name")}<br />
  {company("street")}<br />
  {company("postcode")} {company("city")}<br />
  {words.country}<br />
  {words.kvk}: {company("kvk")}<br />
  {words.vat}: {company("vat")}
</address>
