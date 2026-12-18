<script lang="ts">
  // One transfer as its sender sees it and as the server holds it.
  import "../tokens.css";
  import Segmented from "../Segmented.svelte";
  import type { Locale } from "$lib/i18n/locale";
  import { securityDemoMessages } from "$lib/i18n/messages/securityDemo";

  let { locale }: { locale: Locale } = $props();
  const t = $derived(securityDemoMessages[locale]);

  let side = $state<"yours" | "ours">("yours");
  const ours = $derived(side === "ours");

  // Stand-ins for ciphertext; the real thing is binary.
  const SEALED = ["C9OvJeDKa4cUEqRm3gF2wPh5", "Z8dNAJft7bBxLYsQ0uT1", "mH4rXe2VnKpW7yBd6sGa", "p3LqU8zTfEo1NcRj5vMk"];
  const META = [
    { type: "PDF", size: "2.4 MB" },
    { type: "JPG", size: "3.1 MB" },
    { type: "XLSX", size: "62 KB" },
  ];
</script>

<section class="t3 views" aria-label={t.label}>
  <div class="sheet" class:ours>
    <div class="top">
      <p class="name" class:sealed={ours}>{ours ? SEALED[0] : t.transfer}</p>
      <Segmented
        label={t.view}
        size="sm"
        bind:value={side}
        options={[
          { value: "yours", label: t.yours },
          { value: "ours", label: t.ours },
        ]}
      />
    </div>
    <ul class="files">
      {#each META as m, i (m.type)}
        <li>
          <span class="chip">{m.type}</span>
          <span class="file" class:sealed={ours}>{ours ? SEALED[i + 1] : t.files[i]}</span>
          <span class="size">{m.size}</span>
        </li>
      {/each}
    </ul>
    <p class="foot"><span>{t.runsOut}</span><span>{t.downloads}</span></p>
  </div>

  <div class="say">
    <h2>{t.title}</h2>
    <p class="body">{t.body}</p>
    <div class="lists">
      <div>
        <h3>{t.cannot}</h3>
        <ul>
          {#each t.cannotItems as x (x)}<li class="no">{x}</li>{/each}
        </ul>
      </div>
      <div>
        <h3>{t.can}</h3>
        <ul>
          {#each t.canItems as x (x)}<li>{x}</li>{/each}
        </ul>
      </div>
    </div>
  </div>
</section>

<style>
  .views {
    display: grid;
    gap: 2rem 3.5rem;
    align-items: center;
    color: var(--t-ink);
  }
  .sheet {
    border-radius: 20px;
    background: var(--t-panel);
    box-shadow: var(--t-shadow);
    padding: 1.5rem;
    transition:
      background-color 250ms,
      color 250ms;
  }
  .sheet.ours {
    background: var(--t-strong);
    color: var(--t-on-strong);
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }
  .name {
    font-size: 20px;
    font-weight: 600;
    letter-spacing: -0.02em;
    min-width: 0;
  }
  .sealed {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-weight: 400;
    letter-spacing: 0;
    opacity: 0.6;
    overflow-wrap: anywhere;
  }
  .name.sealed {
    font-size: 15px;
  }
  .files {
    margin-top: 1.1rem;
    border-top: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  }
  .files li {
    display: grid;
    grid-template-columns: 3.4rem minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.75rem;
    min-height: 56px;
    border-bottom: 1px solid color-mix(in srgb, currentColor 12%, transparent);
    font-size: 15.5px;
  }
  .chip {
    justify-self: start;
    border-radius: 6px;
    background: color-mix(in srgb, currentColor 9%, transparent);
    padding: 3px 7px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.02em;
  }
  .file {
    font-weight: 500;
  }
  .file.sealed {
    font-size: 13.5px;
    font-weight: 400;
  }
  .size {
    font-variant-numeric: tabular-nums;
    opacity: 0.75;
  }
  .foot {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    margin-top: 1rem;
    font-size: 14px;
    opacity: 0.75;
  }
  h2 {
    font-size: 26px;
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1.15;
  }
  .body {
    margin-top: 0.5rem;
    max-width: 30rem;
    font-size: 17px;
    line-height: 1.5;
    color: var(--t-ink-2);
  }
  .lists {
    margin-top: 1.5rem;
    display: grid;
    gap: 1.25rem 2rem;
  }
  h3 {
    font-size: 14px;
    font-weight: 600;
  }
  .lists ul {
    margin-top: 0.5rem;
    display: grid;
    gap: 0.4rem;
    font-size: 15.5px;
    line-height: 1.4;
    color: color-mix(in srgb, var(--t-ink) 82%, transparent);
  }
  .lists li {
    position: relative;
    padding-left: 1.3rem;
  }
  .lists li::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0.42em;
    width: 8px;
    height: 8px;
    border-radius: 2px;
    background: var(--t-ink-3);
  }
  .lists li.no::before {
    background: var(--t-blue);
  }
  @media (min-width: 560px) {
    .lists {
      grid-template-columns: 1fr 1fr;
    }
  }
  @media (min-width: 900px) {
    .views {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .sheet {
      transition: none;
    }
  }
</style>
