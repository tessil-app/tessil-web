<script lang="ts">
  import { isPaid } from "$lib/config/plans";
  // Create a form: name, questions and switches, with a preview of the page
  // people fill in. Its keys go into the vault.

  import { goto } from "$app/navigation";
  import { page } from "$app/stores";
  import PageLayout from "$lib/components/PageLayout.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import Dialog from "$lib/components/v3/Dialog.svelte";
  import Ghost from "$lib/components/v3/Ghost.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import FormEditor from "$lib/components/form/FormEditor.svelte";
  import { api, ApiError } from "$lib/api/client";
  import { newQuestionId, questionLimit } from "$lib/form/questions";
  import { deleteTemplate, loadTemplates, type FormTemplate } from "$lib/form/templates";
  import { forgetTryout, readTryout } from "$lib/form/tryout";
  import { DEFAULT_LOCALE, LOCALES } from "$lib/i18n/locale";
  import { createMyPortal } from "$lib/portal/client";
  import { openMemberPortal } from "$lib/portal/deposits";
  import { PORTAL_TITLE_MAX, PortalBundleTooLargeError, type PortalSettings } from "$lib/portal/keys";
  import { auth } from "$lib/stores/auth.svelte";
  import { isUnlocked, subscribeToVaultState } from "$lib/vault/client";
  import { unlockPrompt } from "$lib/vault/prompt.svelte";
  import { onDestroy } from "svelte";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { hrefFor } from "$lib/i18n/paths";
  import { formsAppMessages } from "$lib/i18n/messages/formsApp";
  import { portalsAppMessages } from "$lib/i18n/messages/portalsApp";

  const locale = $derived(appLocale());
  const f = $derived(formsAppMessages[locale]);
  const m = $derived(f.create);
  const l = $derived(portalsAppMessages[locale].list);
  const d = $derived(portalsAppMessages[locale].detail);

  // "choose": the account has templates, so it picks one or starts empty first.
  type Phase = "loading" | "no_plan" | "full" | "locked" | "missing" | "choose" | "ready";

  let phase = $state<Phase>("loading");
  let maxForms = $state(0);
  // From the account as loaded; the editor reads this once, when it opens.
  let canBrand = $state(isPaid(auth.user?.tier));
  let limit = $state(questionLimit(auth.user?.tier));
  let hasLoaded = $state(false);

  const wanted =
    typeof navigator === "undefined"
      ? []
      : (navigator.languages ?? [navigator.language]).map((l) => l.toLowerCase().slice(0, 2));
  const startLang = LOCALES.find((l) => wanted.includes(l)) ?? DEFAULT_LOCALE;
  let initial = $state<PortalSettings>({
    title: "",
    lang: startLang,
    checklist: [],
    message: "",
    thanks: "",
    fieldLabel: "",
    logo: null,
    twoWay: false,
    returns: [],
    // Starts with the question nearly every form asks.
    questions: [{ id: newQuestionId(), type: "short", label: startLang === "nl" ? "Naam" : "Name", required: true }],
    closesAt: null,
    notifyOnDelivery: false,
    hasPassword: false,
    newPassword: "",
  });

  // "Duplicate" on an existing form lands here with its ID.
  const copyFrom = $derived($page.url.searchParams.get("from"));

  // ─── templates ────────────────────────────────────────────────────────────
  let templates = $state<FormTemplate[]>([]);
  let unreadableTemplates = $state(0);
  let removing = $state<FormTemplate | null>(null);
  let isRemoving = $state(false);
  let templateError = $state<string | null>(null);

  function startFrom(template: FormTemplate | null) {
    if (template) {
      initial = {
        ...initial,
        title: template.title,
        lang: template.lang,
        message: template.message,
        thanks: template.thanks,
        questions: template.questions,
        notifyOnDelivery: template.notifyOnDelivery,
      };
    }
    phase = "ready";
  }

  // What a portal was: a form that asks for files and nothing else.
  function startWithFiles() {
    initial = {
      ...initial,
      questions: [{ id: newQuestionId(), type: "file", label: m.justFilesQuestion, required: true }],
    };
    phase = "ready";
  }

  async function confirmRemove() {
    if (!removing || isRemoving) return;
    isRemoving = true;
    templateError = null;
    try {
      await deleteTemplate(removing.id);
      templates = templates.filter((t) => t.id !== removing?.id);
      removing = null;
    } catch {
      templateError = m.errors.deleteTemplate;
      removing = null;
    } finally {
      isRemoving = false;
    }
  }

  /** True when the editor should open at once: a copy, or a form brought from the try-out. */
  async function prefill(userId: string): Promise<boolean> {
    // A form built on /forms/try before there was an account or a plan.
    const tried = copyFrom ? null : readTryout();
    if (tried) {
      initial = { ...initial, ...tried };
      // Taken over by the editor now; left in place it would come back on every visit.
      forgetTryout();
    }
    if (!copyFrom) return tried !== null;
    const opened = await openMemberPortal(userId, copyFrom, window.location.origin).catch(() => null);
    if (!opened?.ok) {
      phase = "missing";
      return false;
    }
    const from = opened.portal;
    initial = {
      ...initial,
      title: `${from.title} ${m.copySuffix}`.slice(0, PORTAL_TITLE_MAX),
      lang: from.lang,
      message: from.message,
      thanks: from.thanks,
      logo: from.logo,
      questions: from.questions,
      notifyOnDelivery: from.notifyOnDelivery,
    };
    return true;
  }

  async function load() {
    if (!auth.user) return;
    canBrand = isPaid(auth.user.tier);
    limit = questionLimit(auth.user.tier);
    void api
      .getMyUsage()
      .then((u) => {
        canBrand = isPaid(u.tier);
        limit = questionLimit(u.tier);
      })
      .catch(() => {});
    try {
      const res = await api.listPortals();
      maxForms = res.maxForms ?? 0;
      const owned = res.portals.filter((p) => p.role === "owner" && p.kind === "form").length;
      if (maxForms === 0) phase = "no_plan";
      else if (owned >= maxForms) phase = "full";
      else if (auth.needsVaultSetup || !(await isUnlocked(auth.user.id))) phase = "locked";
      else if (await prefill(auth.user.id)) phase = "ready";
      else if ((phase as Phase) === "missing") return;
      else {
        // Templates are a help, not a need: without them the editor opens empty.
        const found = await loadTemplates(auth.user.id).catch(() => null);
        if (found?.ok) {
          templates = found.templates;
          unreadableTemplates = found.unreadable;
        }
        phase = "choose";
      }
    } catch {
      // The form still works; the server has the last word on limits.
      phase = "ready";
    }
  }

  $effect(() => {
    if (!auth.loaded || !auth.user || hasLoaded) return;
    hasLoaded = true;
    void load();
  });

  const dateFmt = $derived(
    new Intl.DateTimeFormat(locale === "nl" ? "nl-NL" : undefined, { day: "numeric", month: "short", year: "numeric" }),
  );

  const unsubscribe = subscribeToVaultState(() => {
    if (hasLoaded && phase === "locked") void load();
  });
  onDestroy(unsubscribe);

  async function create(settings: PortalSettings) {
    if (!auth.user) return;
    let result;
    try {
      result = await createMyPortal(auth.user.id, settings, window.location.origin);
    } catch (err) {
      if (err instanceof PortalBundleTooLargeError) {
        throw new Error(m.errors.tooLarge);
      }
      if (err instanceof ApiError && err.code === "forms_require_paid_plan") {
        throw new Error(m.errors.paid);
      }
      if (err instanceof ApiError && err.code === "form_limit_reached") {
        throw new Error(m.errors.full);
      }
      if (err instanceof ApiError && err.code === "keypair_required") {
        throw new Error(portalsAppMessages[locale].create.errors.keypair);
      }
      throw err;
    }
    if (!result.ok) {
      unlockPrompt.request();
      throw new Error(l.errors.locked);
    }
    await goto(`/dashboard/forms/${result.portal.id}`);
  }
</script>

<Seo title={m.seoTitle} robots="noindex" />

<!-- Once open, the editor is the whole screen. -->
{#if phase === "ready"}
  <FormEditor {initial} mode="create" onSave={create} cancelHref="/dashboard/forms" questionLimit={limit} {canBrand} uiLocale={locale} />
{:else}
  <PageLayout width="5xl">
    <a class="back" href="/dashboard/forms">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3.5 5 8l4.5 4.5" /></svg>
      {f.responses.allForms}
    </a>
    <header class="top">
      <h1>{copyFrom ? m.duplicate : m.title}</h1>
      <p class="quiet">{copyFrom ? m.taglineCopy : phase === "choose" ? m.taglineChoose : m.tagline}</p>
    </header>

    {#if phase === "loading"}
      <div class="none" role="status" aria-live="polite">
        <Ghost state="locking" size={56} />
        <p>{l.loading}</p>
      </div>
    {:else if phase === "choose"}
      <div class="stack">
        {#if templateError}
          <Notice kind="bad" title={templateError} />
        {/if}
        <ul class="starts">
          <li>
            <button type="button" class="start blank" onclick={() => startFrom(null)}>
              <span class="pic" aria-hidden="true"><i class="plus"></i></span>
              <span class="say"><strong>{m.startEmpty}</strong><span>{m.startEmptyBody}</span></span>
            </button>
          </li>
          <li>
            <button type="button" class="start blank" onclick={startWithFiles}>
              <span class="pic" aria-hidden="true"><i class="tray"></i></span>
              <span class="say"><strong>{m.justFiles}</strong><span>{m.justFilesBody}</span></span>
            </button>
          </li>
          {#each templates as template (template.id)}
            <li class="has">
              <button type="button" class="start" onclick={() => startFrom(template)}>
                <!-- The first questions, as a small picture of the form. -->
                <span class="pic lines" aria-hidden="true">
                  {#each template.questions.slice(0, 3) as q (q.id)}<span>{q.label}</span>{/each}
                </span>
                <span class="say">
                  <small>{m.template}</small>
                  <strong>{template.name}</strong>
                  <span>{m.templateMeta(template.questions.length, dateFmt.format(new Date(template.createdAt)))}</span>
                </span>
              </button>
              <button type="button" class="bin" aria-label={m.deleteTemplateOf(template.name)} onclick={() => (removing = template)}>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7" /></svg>
              </button>
            </li>
          {/each}
        </ul>
        {#if unreadableTemplates > 0}
          <p class="quiet">{m.unreadableTemplates(unreadableTemplates)}</p>
        {/if}
      </div>
    {:else if phase === "missing"}
      <div class="none">
        <Ghost state="trouble" size={56} />
        <strong>{m.cantCopy}</strong>
        <p>{m.cantCopyBody}</p>
        <Button kind="primary" href="/dashboard/forms">{m.backToForms}</Button>
      </div>
    {:else if phase === "no_plan"}
      <div class="none">
        <Ghost state="idle" size={56} />
        <strong>{f.list.paidTitle}</strong>
        <p>{f.list.paidBody}</p>
        <Button kind="primary" href={hrefFor("/pricing", locale)}>{l.seePlans}</Button>
      </div>
    {:else if phase === "full"}
      <div class="none">
        <Ghost state="idle" size={56} />
        <strong>{m.fullTitle}</strong>
        <p>{m.fullBody(maxForms)}</p>
        <div class="row">
          <Button kind="primary" href={hrefFor("/pricing", locale)}>{l.seePlans}</Button>
          <Button kind="secondary" href="/dashboard/forms">{m.yourForms}</Button>
        </div>
      </div>
    {:else if phase === "locked"}
      <div class="none">
        <Ghost state="asleep" size={56} />
        <strong>{auth.needsVaultSetup ? m.needsVault : d.vaultLocked}</strong>
        <p>{m.lockedBody}</p>
        {#if auth.needsVaultSetup}
          <Button kind="primary" href="/setup/vault">{l.setUpVault}</Button>
        {:else}
          <Button kind="primary" onclick={() => unlockPrompt.request()}>{l.unlockVault}</Button>
        {/if}
      </div>
    {/if}
  </PageLayout>
{/if}

<Dialog
  open={removing !== null}
  title={m.deleteTemplateTitle}
  onClose={() => {
    if (!isRemoving) removing = null;
  }}
>
  {m.deleteTemplateBody}
  {#snippet actions()}
    <Button kind="soft" onclick={() => (removing = null)} disabled={isRemoving}>{l.keep}</Button>
    <Button kind="final" onclick={confirmRemove} working={isRemoving}>{m.deleteTemplate}</Button>
  {/snippet}
</Dialog>

<style>
  .back {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-bottom: 14px;
    font-size: 13px;
    color: var(--t-ink-2);
    border-radius: 6px;
  }
  .back svg {
    width: 14px;
    height: 14px;
  }
  .back:focus-visible,
  .start:focus-visible,
  .bin:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .top {
    display: grid;
    gap: 5px;
    margin-bottom: 22px;
  }
  h1 {
    margin: 0;
    font-size: 26px;
    line-height: 1.15;
    font-weight: 520;
    letter-spacing: -0.03em;
    color: var(--t-ink);
  }
  .quiet {
    margin: 0;
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .stack {
    display: grid;
    gap: 14px;
  }
  .starts {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15.5rem, 1fr));
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .has {
    position: relative;
  }
  .start {
    display: grid;
    grid-template-rows: 7.5rem auto;
    width: 100%;
    height: 100%;
    padding: 6px;
    border: 0;
    border-radius: 18px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair);
    font: inherit;
    text-align: left;
    color: var(--t-ink);
    cursor: pointer;
    transition:
      transform 0.2s var(--t-move),
      box-shadow 0.2s;
  }
  .start.blank {
    background: none;
    box-shadow: none;
    outline: 1px dashed var(--t-hair-2);
    outline-offset: -1px;
  }
  .start.blank:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .pic {
    display: grid;
    place-items: center;
    border-radius: 13px;
    background: var(--t-sink);
  }
  .blank .pic {
    background: none;
  }
  /* A plus, and a tray with an arrow into it, drawn with two bars each. */
  .plus,
  .tray {
    position: relative;
    width: 34px;
    height: 34px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--t-blue) 10%, transparent);
  }
  .plus::before,
  .plus::after,
  .tray::before,
  .tray::after {
    content: "";
    position: absolute;
    left: 50%;
    top: 50%;
    width: 13px;
    height: 1.8px;
    border-radius: 2px;
    background: var(--t-blue);
    transform: translate(-50%, -50%);
  }
  .plus::after {
    transform: translate(-50%, -50%) rotate(90deg);
  }
  .tray::before {
    top: 66%;
  }
  .tray::after {
    top: 44%;
    width: 9px;
    transform: translate(-50%, -50%) rotate(90deg);
  }
  .lines {
    align-content: center;
    justify-items: stretch;
    gap: 6px;
    padding: 0 16px;
  }
  .lines span {
    padding: 5px 9px;
    border-radius: 7px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair);
    font-size: 11.5px;
    color: var(--t-ink-2);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .say {
    display: grid;
    gap: 1px;
    min-width: 0;
    padding: 12px 10px 10px;
  }
  .say small {
    font-size: 11.5px;
    color: var(--t-ink-2);
  }
  .say strong {
    font-size: 14.5px;
    font-weight: 560;
    letter-spacing: -0.01em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .say span {
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .bin {
    position: absolute;
    top: 12px;
    right: 12px;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border: 0;
    border-radius: 8px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair);
    color: var(--t-ink-2);
    cursor: pointer;
    transition: color 0.15s;
  }
  .bin svg {
    width: 14px;
    height: 14px;
  }
  .none {
    display: grid;
    justify-items: center;
    text-align: center;
    gap: 3px;
    padding: 56px 16px;
    color: var(--t-ink);
  }
  .none strong {
    margin-top: 10px;
    font-size: 15px;
    font-weight: 560;
  }
  .none p {
    max-width: 30rem;
    margin: 0 0 10px;
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
  }
  @media (hover: hover) {
    .back:hover {
      color: var(--t-ink);
    }
    .start:hover {
      transform: translateY(-2px);
      box-shadow:
        inset 0 0 0 1px var(--t-hair-2),
        var(--t-shadow);
    }
    .start.blank:hover {
      box-shadow: none;
      outline-color: var(--t-ink-3);
    }
    .bin:hover {
      color: var(--t-red);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .start {
      transition: none;
    }
  }
</style>
