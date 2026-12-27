<script lang="ts">
  // What the account uses against what its plan allows. Read-only: the
  // numbers come from /api/me/usage, which reads the counters without
  // spending anything, and from the list of portals.

  import Loading from "$lib/components/v3/Loading.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import ProgressLine from "$lib/components/v3/ProgressLine.svelte";
  import Setting from "$lib/components/v3/Setting.svelte";
  import SettingGroup from "$lib/components/v3/SettingGroup.svelte";
  import { api, type UsageResponse } from "$lib/api/client";
  import { FORMS_ANNOUNCED, PORTALS_ANNOUNCED } from "$lib/config/launch";
  import { planName as nameOf } from "$lib/config/plans";
  import { formatSize } from "$lib/utils";
  import { onMount } from "svelte";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { hrefFor } from "$lib/i18n/paths";
  import { settingsMessages } from "$lib/i18n/messages/settings";

  const locale = $derived(appLocale());
  const s = $derived(settingsMessages[locale]);
  const t = $derived(s.usage);

  let usage = $state<UsageResponse | null>(null);
  let usageError = $state<string | null>(null);
  // How many portals and forms the account owns, against what the plan includes.
  let owned = $state<{ portals: number; maxPortals: number; forms: number; maxForms: number } | null>(null);

  onMount(async () => {
    // Shown when it comes; the page is complete without it.
    void api
      .listPortals()
      .then((res) => {
        const mine = res.portals.filter((p) => p.role === "owner");
        owned = {
          portals: mine.filter((p) => p.kind !== "form").length,
          maxPortals: res.maxPortals,
          forms: mine.filter((p) => p.kind === "form").length,
          maxForms: res.maxForms ?? 0,
        };
      })
      .catch(() => {});
    try {
      usage = await api.getMyUsage();
    } catch (err) {
      usageError = err instanceof Error ? err.message : t.loadFailed;
    }
  });

  const NEAR = 80;
  const FULL = 95;

  function percent(used: number, cap: number): number {
    if (cap <= 0) return 0;
    return Math.min(100, Math.round((used / cap) * 100));
  }
  function stateOf(pct: number): "moving" | "near" | "stopped" {
    return pct >= FULL ? "stopped" : pct >= NEAR ? "near" : "moving";
  }

  const tag = $derived(locale === "nl" ? "nl-NL" : undefined);
  const dayFmt = $derived(new Intl.DateTimeFormat(tag, { day: "numeric", month: "long" }));
  const timeFmt = $derived(new Intl.DateTimeFormat(tag, { hour: "2-digit", minute: "2-digit" }));

  /** "on 1 December" for a day further off, "today at 01:00" or "tomorrow at 01:00" when near. */
  function resets(iso: string): string {
    const at = new Date(iso);
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    if (at.toDateString() === now.toDateString()) return t.today(timeFmt.format(at));
    if (at.toDateString() === next.toDateString()) return t.tomorrow(timeFmt.format(at));
    return t.on(dayFmt.format(at));
  }

  const planName = $derived(
    usage?.tier === "free" || !usage ? s.tiers.free : nameOf(usage.tier, locale),
  );

  interface Meter {
    id: string;
    title: string;
    used: string;
    cap: string;
    pct: number;
    note: string;
  }

  const figures = (used: string, cap: string) => ({ used, cap });

  // What is kept now comes first: it is the limit that stops things arriving.
  const meters = $derived.by<Meter[]>(() => {
    if (!usage) return [];
    const list: Meter[] = [];
    if (usage.storage) {
      list.push({
        id: "storage",
        title: t.storage,
        ...figures(formatSize(usage.storage.usedBytes), formatSize(usage.storage.quotaBytes)),
        pct: percent(usage.storage.usedBytes, usage.storage.quotaBytes),
        note: t.storageNote,
      });
    }
    list.push({
      id: "sent",
      title: t.sent,
      ...figures(formatSize(usage.monthlyVolume.usedBytes), formatSize(usage.monthlyVolume.capBytes)),
      pct: percent(usage.monthlyVolume.usedBytes, usage.monthlyVolume.capBytes),
      note: t.startsAgain(resets(usage.monthlyVolume.resetAt)),
    });
    if (usage.portalVolume) {
      list.push({
        id: "received",
        title: t.received,
        ...figures(formatSize(usage.portalVolume.usedBytes), formatSize(usage.portalVolume.capBytes)),
        pct: percent(usage.portalVolume.usedBytes, usage.portalVolume.capBytes),
        note: t.receivedNote(resets(usage.portalVolume.resetAt)),
      });
    }
    list.push({
      id: "daily",
      title: t.daily,
      ...figures(String(usage.dailyTransfers.used), String(usage.dailyTransfers.cap)),
      pct: percent(usage.dailyTransfers.used, usage.dailyTransfers.cap),
      note: t.startsAgain(resets(usage.dailyTransfers.resetAt)),
    });
    return list;
  });

  const tight = $derived(meters.filter((m) => m.pct >= NEAR));
  const canGrow = $derived(PORTALS_ANNOUNCED && usage !== null && usage.tier === "free");

  const counts = $derived.by(() => {
    if (!owned) return [];
    return [
      ...(owned.portals > 0 ? [{ label: t.portals, used: owned.portals, max: owned.maxPortals }] : []),
      ...(FORMS_ANNOUNCED && owned.maxForms > 0 ? [{ label: t.forms, used: owned.forms, max: owned.maxForms }] : []),
    ];
  });

  function expiry(hours: number[]): string {
    const longest = Math.max(...hours);
    return longest >= 24 ? t.days(longest / 24) : t.hours(longest);
  }
</script>

{#if usageError}
  <Notice kind="bad" title={usageError} />
{:else if !usage}
  <SettingGroup><Loading label={t.loading} rows={4} /></SettingGroup>
{:else}
  {#if tight.length > 0}
    <Notice kind={tight.some((m) => m.pct >= FULL) ? "bad" : "warn"} title={t.close(tight.map((m) => m.title), planName)}>
      {#if canGrow}{t.larger}{/if}
    </Notice>
  {/if}

  <SettingGroup title={t.title}>
    {#snippet aside()}
      <span class="plan">
        {planName}
        {#if canGrow}<a href={hrefFor("/pricing", locale)}>{t.changePlan}</a>{/if}
      </span>
    {/snippet}
    {#each meters as meter, i (meter.id)}
      <div class="setting meter" class:lead={i === 0 && meter.id === "storage"}>
        <h3>{meter.title}</h3>
        <span class="figure"><b>{meter.used}</b> {t.outOf(meter.cap)}</span>
        <span class="line"><ProgressLine thick value={meter.pct / 100} state={stateOf(meter.pct)} label={meter.title} /></span>
        <p>{meter.note}</p>
      </div>
    {/each}
  </SettingGroup>

  <SettingGroup title={t.allows(planName)}>
    {#each counts as count (count.label)}
      <Setting title={count.label}>
        {#snippet control()}<span class="value">{t.of(String(count.used), String(count.max))}</span>{/snippet}
      </Setting>
    {/each}
    <Setting title={t.oneFile}>
      {#snippet control()}<span class="value">{t.upTo(formatSize(usage!.caps.maxFileSize))}</span>{/snippet}
    </Setting>
    <Setting title={t.oneTransfer}>
      {#snippet control()}<span class="value">{t.upTo(formatSize(usage!.caps.maxTransferSize))}</span>{/snippet}
    </Setting>
    <Setting title={t.linkLasts}>
      {#snippet control()}<span class="value">{t.upTo(expiry(usage!.caps.allowedExpiryHours))}</span>{/snippet}
    </Setting>
  </SettingGroup>
  {#if PORTALS_ANNOUNCED}
    <p class="foot">{t.everyLimit} <a href="{hrefFor('/pricing', locale)}#compare">{t.comparison}</a>.</p>
  {/if}
{/if}

<style>
  .plan {
    display: flex;
    gap: 10px;
    font-size: 13px;
    color: var(--t-ink-2);
  }
  a {
    color: var(--t-ink);
    text-decoration: underline;
    text-decoration-color: var(--t-hair-2);
    text-underline-offset: 3px;
    border-radius: 3px;
  }
  a:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .meter {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 7px 16px;
    align-items: baseline;
    padding: 14px 16px;
  }
  .meter h3 {
    margin: 0;
    font-size: 13.5px;
    font-weight: 520;
  }
  .figure {
    font-size: 13px;
    color: var(--t-ink-2);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .figure b {
    font-weight: 560;
    color: var(--t-ink);
  }
  .meter .line,
  .meter p {
    grid-column: 1 / -1;
  }
  .meter p {
    margin: 0;
    max-width: 34rem;
    font-size: 12.5px;
    line-height: 1.45;
    color: var(--t-ink-2);
  }
  /* What is kept now is the limit that stops things arriving. */
  .lead {
    padding-block: 18px;
  }
  .lead .figure {
    font-size: 15px;
  }
  .lead .figure b {
    font-size: 26px;
    font-weight: 520;
    letter-spacing: -0.03em;
  }
  .value {
    font-variant-numeric: tabular-nums;
    color: var(--t-ink);
  }
  .foot {
    margin: -16px 0 0;
    font-size: 12.5px;
    color: var(--t-ink-2);
  }
</style>
