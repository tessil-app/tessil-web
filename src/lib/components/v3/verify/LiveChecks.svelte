<script lang="ts">
  // Two of the verify page's checks, run in the visitor's own browser:
  // a link whose key is never sent, and the addresses this page contacted.
  import "../tokens.css";
  import Button from "../Button.svelte";
  import { onMount } from "svelte";
  import type { Locale } from "$lib/i18n/locale";
  import { verifyDemoMessages } from "$lib/i18n/messages/verifyDemo";

  let { locale }: { locale: Locale } = $props();
  const t = $derived(verifyDemoMessages[locale]);

  const ID = "7f3a9c2b";
  let key = $state("");
  let hosts = $state<{ host: string; n: number; ours: boolean }[]>([]);
  const clean = $derived(hosts.every((h) => h.ours));

  function makeKey() {
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    key = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_");
  }

  // This site and its own subdomains, such as the API's.
  function isOurs(host: string) {
    const site = location.hostname.replace(/^www\./, "");
    const name = host.replace(/:\d+$/, "");
    return host === location.host || name === site || name.endsWith(`.${site}`);
  }

  function readHosts() {
    const count = new Map<string, number>([[location.host, 1]]);
    for (const e of performance.getEntriesByType("resource")) {
      let host: string;
      try {
        host = new URL(e.name).host;
      } catch {
        continue;
      }
      if (host) count.set(host, (count.get(host) ?? 0) + 1);
    }
    hosts = [...count]
      .map(([host, n]) => ({ host, n, ours: isOurs(host) }))
      .sort((a, b) => Number(b.ours) - Number(a.ours) || b.n - a.n);
  }

  onMount(() => {
    makeKey();
    readHosts();
    if (typeof PerformanceObserver === "undefined") return;
    const seen = new PerformanceObserver(readHosts);
    seen.observe({ type: "resource", buffered: false });
    return () => seen.disconnect();
  });
</script>

<section class="t3 live" aria-label={t.label}>
  <p class="label"><i aria-hidden="true"></i>{t.label}</p>
  <div class="cards">
    <div class="card">
      <h2>{t.keyTitle}</h2>
      <p class="body">{t.keyBody}</p>
      <p class="cap">{t.link}</p>
      <p class="code">tessil.app/d/{ID}<b>#{key}</b></p>
      <p class="cap">{t.sent}</p>
      <p class="code sent">GET /d/{ID}</p>
      <p class="body small">{t.never}</p>
      <div class="go"><Button kind="secondary" size="sm" onclick={makeKey}>{t.again}</Button></div>
    </div>
    <div class="card">
      <h2>{t.hostsTitle}</h2>
      <p class="body">{t.hostsBody}</p>
      <ul>
        {#each hosts as h (h.host)}
          <li>
            <i class="dot" class:warn={!h.ours} aria-hidden="true"></i>
            <span class="host">{h.host}</span>
            <span class="who">{h.ours ? t.ours : t.other}</span>
            <span class="n">{t.requests(h.n)}</span>
          </li>
        {/each}
      </ul>
      {#if hosts.length}
        <p class="body small" class:alert={!clean}>{clean ? t.onlyOurs : t.hasOther}</p>
      {/if}
    </div>
  </div>
</section>

<style>
  .live {
    color: var(--t-ink);
  }
  .label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 14px;
    font-weight: 500;
    color: var(--t-ink-2);
  }
  .label i {
    width: 8px;
    height: 8px;
    border-radius: 2px;
    background: var(--t-green-mark);
  }
  .cards {
    margin-top: 0.9rem;
    display: grid;
    gap: 1rem;
  }
  .card {
    display: flex;
    flex-direction: column;
    min-width: 0;
    border-radius: 20px;
    background: var(--t-panel);
    box-shadow: var(--t-shadow);
    padding: 1.75rem;
  }
  h2 {
    font-size: 24px;
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1.15;
  }
  .body {
    margin-top: 0.5rem;
    max-width: 30rem;
    font-size: 15.5px;
    line-height: 1.5;
    color: var(--t-ink-2);
  }
  .body.small {
    margin-top: 0.9rem;
    font-size: 14.5px;
  }
  .body.alert {
    color: var(--t-amber);
  }
  .cap {
    margin-top: 1.25rem;
    font-size: 13px;
    font-weight: 500;
    color: var(--t-ink-3);
  }
  .code {
    margin-top: 0.35rem;
    border-radius: 10px;
    background: var(--t-sink);
    padding: 0.7rem 0.85rem;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 13.5px;
    overflow-wrap: anywhere;
  }
  .code b {
    font-weight: 500;
    color: var(--t-blue);
  }
  .code.sent {
    background: var(--t-strong);
    color: var(--t-on-strong);
  }
  .go {
    margin-top: auto;
    padding-top: 1.25rem;
  }
  ul {
    margin-top: 1.25rem;
    border-top: 1px solid var(--t-hair);
  }
  li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.1rem 0.65rem;
    padding: 0.7rem 0;
    border-bottom: 1px solid var(--t-hair);
    font-size: 15px;
  }
  .dot {
    width: 9px;
    height: 9px;
    border-radius: 2.5px;
    background: var(--t-green-mark);
  }
  .dot.warn {
    background: var(--t-amber-mark);
  }
  .host {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 14px;
    overflow-wrap: anywhere;
  }
  .who {
    grid-column: 2;
    grid-row: 2;
    font-size: 13px;
    color: var(--t-ink-3);
  }
  .n {
    grid-column: 3;
    grid-row: 1;
    font-size: 13.5px;
    color: var(--t-ink-2);
    font-variant-numeric: tabular-nums;
  }
  @media (min-width: 900px) {
    .cards {
      grid-template-columns: 1fr 1fr;
    }
  }
</style>
