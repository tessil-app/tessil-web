<script lang="ts">
  // The account's plan: what it is, when it renews or ends, and the way
  // to change or cancel it. Also where a buyer lands after paying.

  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import Button from "$lib/components/v3/Button.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import Setting from "$lib/components/v3/Setting.svelte";
  import { api, type BillingStatusResponse } from "$lib/api/client";
  import { PORTALS_ANNOUNCED } from "$lib/config/launch";
  import { planName as nameOf } from "$lib/config/plans";
  import { SUPPORT_EMAIL } from "$lib/config/support";
  import { auth } from "$lib/stores/auth.svelte";

  import { appLocale } from "$lib/i18n/app.svelte";
  import { HTML_LANG } from "$lib/i18n/locale";
  import { settingsMessages } from "$lib/i18n/messages/settings";
  import { hrefFor } from "$lib/i18n/paths";
  const locale = $derived(appLocale());
  const t = $derived(settingsMessages[locale].planRow);
  const justPaid = page.url.searchParams.get("upgraded") === "1";
  // The payment provider tells the API a moment after sending the buyer back.
  const ATTEMPTS = 15;
  const PAUSE_MS = 2000;

  let status = $state<BillingStatusResponse | null>(null);
  let arrival = $state<"waiting" | "active" | "slow" | null>(justPaid ? "waiting" : null);
  let opening = $state(false);
  let openError = $state<string | null>(null);

  const dateFmt = $derived(new Intl.DateTimeFormat(HTML_LANG[locale], { day: "numeric", month: "long", year: "numeric" }));

  const sub = $derived(status?.subscription ?? null);
  const onPaidPlan = $derived(status !== null && status.tier !== "free");
  const paid = $derived(onPaidPlan && sub !== null && sub.canceledAt === null);
  const planName = $derived(nameOf(status?.tier ?? "free", locale));
  const visible = $derived(onPaidPlan || PORTALS_ANNOUNCED || arrival !== null);

  const body = $derived.by(() => {
    // Not "Free" in the moment between paying and the plan arriving.
    if (!status || arrival === "waiting") return "";
    // A plan set by hand: nothing to renew or manage.
    if (onPaidPlan && !paid) return t.given(planName);
    if (!paid || !sub) return t.free;
    const date = dateFmt.format(new Date(sub.currentPeriodEnd));
    if (sub.status === "past_due") {
      return t.pastDue(planName);
    }
    if (sub.cancelAtPeriodEnd) {
      return t.ends(planName, date);
    }
    return t.renews(planName, date);
  });

  onMount(() => {
    let stopped = false;
    (async () => {
      for (let i = 0; i < ATTEMPTS && !stopped; i++) {
        status = await api.getBillingStatus().catch(() => status);
        if (!justPaid || (status && status.tier !== "free")) break;
        await new Promise((r) => setTimeout(r, PAUSE_MS));
      }
      if (!justPaid || stopped) return;
      const active = status !== null && status.tier !== "free";
      arrival = active ? "active" : "slow";
      if (active) await auth.refresh();
      // Drop the marker so a reload does not thank them twice.
      await goto(page.url.pathname, { replaceState: true, noScroll: true, keepFocus: true });
    })();
    return () => {
      stopped = true;
    };
  });

  async function manage() {
    if (opening) return;
    opening = true;
    openError = null;
    try {
      const { url } = await api.openBillingPortal();
      window.location.href = url;
    } catch {
      openError = t.openFailed;
      opening = false;
    }
  }
</script>

{#if visible}
  <Setting title={t.title} {body}>
    {#snippet control()}
      {#if paid}
        <Button onclick={manage} working={opening}>{t.manage}</Button>
      {:else if status && onPaidPlan}
        <!-- A plan given by hand: nothing to manage, but the plans can be looked at. -->
        <Button href={hrefFor("/pricing", locale)}>{t.seePlans}</Button>
      {:else if status && PORTALS_ANNOUNCED && arrival === null}
        <Button kind="primary" href={hrefFor("/pricing", locale)}>{t.upgrade}</Button>
      {/if}
    {/snippet}
    {#if arrival === "waiting"}
      <Notice title={t.waiting} />
    {:else if arrival === "active"}
      <Notice kind="ok" title={t.active(planName)}>
        {#snippet action()}<Button kind="plain" size="sm" href="/dashboard/forms/new">{t.createPortal}</Button>{/snippet}
      </Notice>
    {:else if arrival === "slow"}
      <Notice kind="warn" title={t.slow}><a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</Notice>
    {/if}
    {#if openError}<Notice kind="bad" title={openError} />{/if}
  </Setting>
{/if}

<style>
  a {
    color: var(--t-ink);
    text-decoration: underline;
    text-underline-offset: 2px;
  }
</style>
