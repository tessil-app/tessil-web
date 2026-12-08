<script lang="ts">
  // Build or change a form, full screen. Questions on the left in one
  // bordered group, one open at a time; on the right the form as people
  // will see it, at its real size. "Try it" makes that form usable.

  import { beforeNavigate } from "$app/navigation";
  import Button from "$lib/components/v3/Button.svelte";
  import DateField from "$lib/components/v3/DateField.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import Menu from "$lib/components/v3/Menu.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import ProBadge from "$lib/components/v3/ProBadge.svelte";
  import Segmented from "$lib/components/v3/Segmented.svelte";
  import Status from "$lib/components/v3/Status.svelte";
  import Switch from "$lib/components/v3/Switch.svelte";
  import { toast } from "$lib/components/v3/toast.svelte";
  import FormView from "$lib/components/form/FormView.svelte";
  import {
    FORM_QUESTIONS_MAX,
    QUESTION_HINT_MAX,
    QUESTION_LABEL_MAX,
    QUESTION_OPTION_MAX,
    QUESTION_OPTIONS_MAX,
    hasOptions,
    type QuestionType,
  } from "$lib/form/questions";
  import { HTML_LANG, LOCALES } from "$lib/i18n/locale";
  import { depositStrings, formStrings } from "$lib/i18n/messages";
  import { formsAppMessages } from "$lib/i18n/messages/formsApp";
  import { formsMessages } from "$lib/i18n/messages/forms";
  import {
    PORTAL_MESSAGE_MAX,
    PORTAL_PASSWORD_MAX,
    PORTAL_PASSWORD_MIN,
    PORTAL_THANKS_MAX,
    PORTAL_TITLE_MAX,
    logoSrc,
  } from "$lib/portal/keys";
  import { onMount, tick, untrack } from "svelte";
  import { FormDraft, type EditorProps } from "./formDraft.svelte";
  import { QUESTION_TYPES_SHOWN } from "./questionTypes";

  let props: EditorProps = $props();
  const d = new FormDraft(untrack(() => props));
  // The editor speaks the account's language; the form keeps its own.
  const ui = $derived(formsAppMessages[props.uiLocale ?? "en"].editor);
  const types = $derived(formsMessages[props.uiLocale ?? "en"].types);
  const typeOptions = $derived(QUESTION_TYPES_SHOWN.map((x) => ({ value: x.value, label: types[x.value] })));

  type Tab = "qs" | "after" | "set";
  let tab = $state<Tab>("qs");
  let mode = $state<"edit" | "try">("edit");
  let open = $state<string | null>(null);
  let adding = $state(false);
  let addWrap = $state<HTMLElement | null>(null);
  let nameEl = $state<HTMLInputElement | null>(null);
  let seen = $state<HTMLElement | null>(null);
  let logoInput = $state<HTMLInputElement | null>(null);

  beforeNavigate(({ cancel }) => {
    if (d.leaving || !d.dirty) return;
    if (!confirm(ui.leave)) cancel();
  });

  // The editor is the whole screen: only its panes scroll.
  onMount(() => {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  });

  // The form on the right follows the question that is open.
  $effect(() => {
    const id = open;
    if (!id || mode !== "edit" || tab !== "qs") return;
    void tick().then(() => seen?.querySelector(`#qb-${id}`)?.scrollIntoView({ block: "center", behavior: "smooth" }));
  });

  const focusQuestion = (id: string) => document.getElementById(`sf-${id}`)?.focus({ preventScroll: true });

  async function add(type: QuestionType) {
    adding = false;
    const id = d.addQuestion(type);
    if (!id) return;
    open = id;
    await tick();
    document.getElementById(`sq-${id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    focusQuestion(id);
  }

  function move(i: number, by: number) {
    d.moveTo(i, i + by);
  }

  function remove(i: number) {
    const q = d.questions[i];
    d.remove(i);
    open = null;
    toast.say(ui.removed, () => {
      const next = [...d.questions];
      next.splice(Math.min(i, next.length), 0, q);
      d.questions = next;
    });
  }

  async function duplicate(i: number) {
    const id = d.duplicate(i);
    if (!id) return;
    open = id;
    await tick();
    focusQuestion(id);
  }

  async function addOption(i: number) {
    const at = d.addOption(i);
    if (at === null) return;
    await tick();
    document.getElementById(`so-${d.questions[i].id}-${at}`)?.focus();
  }

  function questionKeys(e: KeyboardEvent, i: number) {
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      move(i, e.key === "ArrowUp" ? -1 : 1);
    }
  }

  async function save() {
    const result = await d.save();
    if (!result) return;
    mode = "edit";
    tab = "qs";
    if (result.firstProblem === "start") {
      nameEl?.focus();
    } else if (result.firstProblem) {
      open = result.firstProblem;
      await tick();
      focusQuestion(result.firstProblem);
    } else if (d.questions.length === 0) {
      toast.say(ui.noQuestions);
    }
  }

  function onKey(e: KeyboardEvent) {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    if (adding) adding = false;
  }

  // Drag a row by its grip to reorder.
  let dragFrom = $state<number | null>(null);
  let dropAt = $state<number | null>(null);

  const saving = $derived(
    d.isSaving
      ? { kind: "plain" as const, text: ui.saving }
      : d.saved && !d.dirty
        ? { kind: "ok" as const, text: ui.saved }
        : props.mode === "create"
          ? { kind: "plain" as const, text: ui.notCreated }
          : d.dirty
            ? { kind: "warn" as const, text: ui.unsaved }
            : { kind: "ok" as const, text: ui.allSaved },
  );
</script>

<svelte:window
  onkeydown={onKey}
  onclick={(e) => {
    if (adding && !addWrap?.contains(e.target as Node)) adding = false;
  }}
/>

{#snippet x()}
  <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7" /></svg>
{/snippet}

<!-- Not a <form>: the try-out inside has its own, whose submit must not save. -->
<div class="fe">
  <div class="barwrap">
    <header class="bar">
      <Button kind="plain" size="sm" href={props.cancelHref} class="back">
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3.5 5 8l4.5 4.5" /></svg>
        {ui.back}
      </Button>
      <input
        bind:this={nameEl}
        class="nameit"
        class:bad={d.triedSave && !d.title.trim()}
        aria-label={ui.formName}
        placeholder={ui.namePlaceholder}
        maxlength={PORTAL_TITLE_MAX}
        spellcheck="false"
        bind:value={d.title}
      />
      <span class="state"><Status kind={saving.kind}>{saving.text}</Status></span>
      <span class="gap"></span>
      <Segmented
        label={ui.mode}
        bind:value={mode}
        options={[
          { value: "edit", label: ui.edit },
          { value: "try", label: ui.tryIt },
        ]}
      />
      <Button kind="primary" disabled={!d.canSave} working={d.isSaving} onclick={save}>
        {#if d.isSaving}
          {props.mode === "create" ? ui.creating : ui.saving}
        {:else}
          {props.mode === "create" ? ui.createForm : ui.save}
        {/if}
      </Button>
    </header>
  </div>

  {#if mode === "try"}
    <div class="try">
      <p class="cap">{ui.tryNote}</p>
      {#key tab === "after"}
        <FormView form={d.previewForm} locale={d.lang} rehearse />
      {/key}
    </div>
  {:else}
    <div class="ed">
      <div class="left">
        <div class="tabs">
          <Segmented
            label={ui.page}
            bind:value={tab}
            options={[
              { value: "qs", label: ui.questions },
              { value: "after", label: ui.afterSending },
              { value: "set", label: ui.settings },
            ]}
          />
          {#if tab === "qs"}<span class="count">{d.questions.length}/{d.limit}</span>{/if}
        </div>

        {#if d.saveError}
          <Notice kind="bad" title={d.saveError} />
        {/if}

        {#if tab === "qs"}
          <div class="pane t-in">
            <Field
              area
              rows={2}
              optional
              optionalWord={ui.optionalSmall}
              label={ui.welcome}
              placeholder={ui.welcomePlaceholder}
              maxlength={PORTAL_MESSAGE_MAX}
              bind:value={
                () => d.message,
                (v) => {
                  d.message = v;
                  d.messageOn = v.trim().length > 0;
                }
              }
            />

            <div class="qlist">
              {#each d.questions as q, i (q.id)}
                {@const on = open === q.id}
                {@const problem = d.triedSave ? d.problems[i] : null}
                <!-- svelte-ignore a11y_no_static_element_interactions -->
                <div
                  class="q"
                  class:open={on}
                  class:dragging={dragFrom === i}
                  class:before={dragFrom !== null && dropAt === i}
                  class:after={dragFrom !== null && dropAt === i + 1 && i === d.questions.length - 1}
                  id="sq-{q.id}"
                  onkeydown={(e) => questionKeys(e, i)}
                  ondragover={(e) => {
                    if (dragFrom === null) return;
                    e.preventDefault();
                    const r = e.currentTarget.getBoundingClientRect();
                    dropAt = e.clientY < r.top + r.height / 2 ? i : i + 1;
                  }}
                  ondrop={(e) => {
                    e.preventDefault();
                    if (dragFrom !== null && dropAt !== null) d.moveTo(dragFrom, dropAt > dragFrom ? dropAt - 1 : dropAt);
                    dragFrom = null;
                    dropAt = null;
                  }}
                >
                  <button
                    type="button"
                    class="qhead"
                    aria-expanded={on}
                    draggable="true"
                    ondragstart={() => (dragFrom = i)}
                    ondragend={() => {
                      dragFrom = null;
                      dropAt = null;
                    }}
                    onclick={() => (open = on ? null : q.id)}
                  >
                    <svg class="grip" viewBox="0 0 8 14" fill="currentColor" aria-hidden="true"><circle cx="2" cy="2" r="1.1" /><circle cx="6" cy="2" r="1.1" /><circle cx="2" cy="7" r="1.1" /><circle cx="6" cy="7" r="1.1" /><circle cx="2" cy="12" r="1.1" /><circle cx="6" cy="12" r="1.1" /></svg>
                    <span>
                      <b class:empty={!q.label.trim()}>{q.label.trim() || ui.untitled}</b>
                      <small>
                        {types[q.type]}{#if hasOptions(q.type)}, {ui.nChoices((q.options ?? []).filter((o) => o.trim()).length)}{/if}
                      </small>
                    </span>
                    {#if problem}
                      <i class="bad">{problem}</i>
                    {:else if !q.required}
                      <i>{ui.optionalMark}</i>
                    {/if}
                  </button>

                  {#if on}
                    <div class="qedit t-in">
                      <div class="two">
                        <Field
                          id="sf-{q.id}"
                          label={ui.question}
                          placeholder={ui.writeQuestion}
                          maxlength={QUESTION_LABEL_MAX}
                          bind:value={q.label}
                          error={problem && !q.label.trim() ? problem : undefined}
                        />
                        <div class="kind">
                          <span class="lab">{ui.kind}</span>
                          <Menu label={ui.typeOf(i + 1)} options={typeOptions} value={q.type} onChange={(v) => d.setType(i, v)} />
                        </div>
                      </div>
                      <Field
                        optional
                        optionalWord={ui.optionalSmall}
                        label={ui.explanationField}
                        maxlength={QUESTION_HINT_MAX}
                        bind:value={() => q.hint ?? "", (v) => (q.hint = v)}
                      />

                      {#if hasOptions(q.type)}
                        <div class="choices">
                          <span class="lab">{ui.choices}</span>
                          {#each q.options ?? [] as _, j (j)}
                            <Field
                              hideLabel
                              id="so-{q.id}-{j}"
                              label={ui.optionN(j + 1)}
                              placeholder={ui.optionN(j + 1)}
                              maxlength={QUESTION_OPTION_MAX}
                              bind:value={
                                () => q.options?.[j] ?? "",
                                (v) => {
                                  if (q.options) q.options[j] = v;
                                }
                              }
                              onkeydown={(e) => {
                                if (e.key !== "Enter") return;
                                e.preventDefault();
                                if (j === (q.options ?? []).length - 1) void addOption(i);
                                else document.getElementById(`so-${q.id}-${j + 1}`)?.focus();
                              }}
                            >
                              {#snippet trail()}
                                <Button
                                  kind="plain"
                                  size="sm"
                                  icon
                                  aria-label={ui.removeOption(j + 1)}
                                  disabled={(q.options ?? []).length <= 1}
                                  onclick={() => d.removeOption(i, j)}
                                >
                                  {@render x()}
                                </Button>
                              {/snippet}
                            </Field>
                          {/each}
                          {#if problem && q.label.trim()}<span class="bad">{problem}</span>{/if}
                          {#if (q.options ?? []).length < QUESTION_OPTIONS_MAX}
                            <Button kind="plain" size="sm" class="addc" onclick={() => addOption(i)}>{ui.addOptionButton}</Button>
                          {/if}
                        </div>
                      {/if}

                      <div class="qfoot">
                        <label class="swrow">
                          <Switch checked={q.required ?? false} onChange={(v) => (q.required = v)} label={ui.requiredLabel} />
                          {ui.requiredLabel}
                        </label>
                        <Button kind="plain" size="sm" icon aria-label={ui.moveUp} title={ui.moveUp} disabled={i === 0} onclick={() => move(i, -1)}>
                          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12.5v-9m0 0L4.5 7M8 3.5 11.5 7" /></svg>
                        </Button>
                        <Button
                          kind="plain"
                          size="sm"
                          icon
                          aria-label={ui.moveDown}
                          title={ui.moveDown}
                          disabled={i === d.questions.length - 1}
                          onclick={() => move(i, 1)}
                        >
                          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3.5v9m0 0L4.5 9M8 12.5 11.5 9" /></svg>
                        </Button>
                        <Button kind="plain" size="sm" disabled={d.atLimit} onclick={() => duplicate(i)}>{ui.duplicate}</Button>
                        <Button kind="careful" size="sm" onclick={() => remove(i)}>{ui.removeQuestion}</Button>
                      </div>
                    </div>
                  {/if}
                </div>
              {:else}
                <p class="none">{ui.noQuestions}</p>
              {/each}
            </div>

            {#if d.atLimit}
              <p class="cap">{d.limit < FORM_QUESTIONS_MAX ? ui.planAllowsPerForm(d.limit) : ui.atMost(FORM_QUESTIONS_MAX)}</p>
            {:else}
              <span class="addwrap" class:open={adding} bind:this={addWrap}>
                <Button kind="secondary" aria-haspopup="menu" aria-expanded={adding} onclick={() => (adding = !adding)}>
                  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M8 3.5v9M3.5 8h9" /></svg>
                  {ui.addQuestion}
                </Button>
                <div class="menu" role="menu" inert={!adding}>
                  {#each typeOptions as o (o.value)}
                    <button type="button" role="menuitem" onclick={() => add(o.value)}>{o.label}</button>
                  {/each}
                </div>
              </span>
            {/if}
          </div>
        {:else if tab === "after"}
          <div class="pane t-in">
            <Field
              area
              rows={3}
              optional
              optionalWord={ui.optionalSmall}
              label={ui.thanksLabel}
              placeholder={ui.thanksPlaceholder}
              maxlength={PORTAL_THANKS_MAX}
              bind:value={
                () => d.thanks,
                (v) => {
                  d.thanks = v;
                  d.thanksOn = v.trim().length > 0;
                }
              }
            />
            <p class="cap">{ui.sameEverywhere}</p>
          </div>
        {:else}
          <div class="pane opts t-in">
            <div class="opt">
              <div><b>{ui.language}</b></div>
              <Segmented
                size="sm"
                label={ui.language}
                bind:value={d.lang}
                options={LOCALES.map((l) => ({ value: l, label: depositStrings[l].languageName }))}
              />
            </div>

            <div class="opt">
              <div><b id="s-close">{ui.close}</b><p>{ui.closeAbout}</p></div>
              <Switch checked={d.closeOn} onChange={(v) => d.setClose(v)} labelledby="s-close" disabled={d.isSaving} />
              {#if d.closeOn}
                <div class="more t-in">
                  <DateField
                    label={ui.lastDay}
                    min={d.today}
                    lang={HTML_LANG[props.uiLocale ?? "en"]}
                    words={formStrings[props.uiLocale ?? "en"].dateWords}
                    bind:value={d.closeDay}
                  />
                </div>
              {/if}
            </div>

            <div class="opt">
              <div>
                <b id="s-password">{ui.password} {#if d.passwordLocked}<ProBadge />{/if}</b>
                <p>{ui.passwordAbout}</p>
              </div>
              <Switch bind:checked={d.passwordOn} labelledby="s-password" disabled={d.isSaving || d.passwordLocked} />
              {#if d.passwordOn}
                <div class="more t-in">
                  <Field
                    type="password"
                    autocomplete="new-password"
                    label={d.hadPassword ? ui.newPassword : ui.password}
                    minlength={PORTAL_PASSWORD_MIN}
                    maxlength={PORTAL_PASSWORD_MAX}
                    bind:value={d.newPassword}
                    error={d.passwordShort ? ui.passwordShort(PORTAL_PASSWORD_MIN) : undefined}
                  />
                </div>
              {/if}
            </div>

            <div class="opt">
              <div><b id="s-notify">{ui.notify}</b><p>{ui.notifyAbout}</p></div>
              <Switch bind:checked={d.notify} labelledby="s-notify" disabled={d.isSaving} />
            </div>

            <!-- Logos are no longer offered; a form that has one can still change or drop it. -->
            {#if d.logo}
              <div class="opt">
                <div><b id="s-logo">{ui.logo}</b><p>{ui.logoAbout}</p></div>
                <Switch bind:checked={d.logoOn} labelledby="s-logo" disabled={d.isSaving || d.brandLocked} />
                {#if d.logoOn}
                  <div class="more logo t-in">
                    <input
                      bind:this={logoInput}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      hidden
                      onchange={(e) => {
                        const f = e.currentTarget.files?.[0];
                        e.currentTarget.value = "";
                        if (f) void d.pickLogo(f);
                      }}
                    />
                    <img src={logoSrc(d.logo)} alt={ui.logoAlt} />
                    <Button kind="secondary" size="sm" disabled={d.logoBusy || !d.canBrand} onclick={() => logoInput?.click()}>
                      {d.logoBusy ? ui.preparing : ui.replace}
                    </Button>
                    {#if d.logoError}<span class="bad" role="alert">{d.logoError}</span>{/if}
                  </div>
                {/if}
              </div>
            {/if}
          </div>
        {/if}
      </div>

      <div class="right" bind:this={seen}>
        <p class="cap">{ui.seen}</p>
        <div inert>
          {#key tab === "after"}
            <FormView form={d.previewForm} locale={d.lang} preview={tab === "after" ? "sent" : "form"} />
          {/key}
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .fe {
    position: fixed;
    inset: 0;
    z-index: 45;
    display: flex;
    flex-direction: column;
    background: var(--t-paper);
    color: var(--t-ink);
    font-size: 14px;
    line-height: 1.45;
  }

  /* The same floating bar as the site, with the editor's own contents. */
  .barwrap {
    flex: none;
    width: 100%;
    max-width: 84rem;
    margin-inline: auto;
    padding: 10px 16px 0;
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 10px;
    min-height: 48px;
    padding: 7px 8px 7px 10px;
    border: 1px solid var(--t-hair);
    border-radius: 14px;
    background: var(--t-panel);
  }
  .nameit {
    flex: 1 1 8rem;
    min-width: 6rem;
    max-width: 22rem;
    height: 32px;
    padding: 0 8px;
    border: 0;
    border-radius: 8px;
    background: none;
    outline: 0;
    font: inherit;
    font-size: 16px;
    font-weight: 560;
    letter-spacing: -0.01em;
    color: inherit;
    transition:
      box-shadow 0.15s,
      background-color 0.15s;
  }
  @media (hover: hover) {
    .nameit:hover {
      background: var(--t-sink);
    }
  }
  .nameit:focus {
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1.5px var(--t-blue);
  }
  .nameit.bad {
    box-shadow: inset 0 0 0 1.5px var(--t-red);
  }
  .gap {
    margin-left: auto;
  }
  .state {
    white-space: nowrap;
  }
  @media (max-width: 640px) {
    .state {
      display: none;
    }
    .nameit {
      order: 5;
      flex-basis: 100%;
      max-width: none;
    }
  }

  .ed {
    flex: 1;
    min-height: 0;
    display: grid;
    grid-template-columns: minmax(0, 30rem) minmax(0, 1fr);
    width: 100%;
    max-width: 84rem;
    margin-inline: auto;
  }
  .left,
  .right,
  .try {
    min-height: 0;
    overflow-y: auto;
    scrollbar-width: thin;
  }
  .left {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 20px 16px 5rem;
  }
  .right {
    padding: 20px 24px 5rem 20px;
  }
  .right > .cap,
  .try > .cap {
    max-width: 44rem;
    margin: 0 auto 10px;
  }
  .try {
    flex: 1;
    padding: 20px 16px 5rem;
  }
  @media (max-width: 940px) {
    .ed {
      grid-template-columns: minmax(0, 1fr);
    }
    .left {
      max-width: 40rem;
      width: 100%;
      margin-inline: auto;
    }
    .right {
      display: none;
    }
  }

  .tabs {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .count {
    font-size: 12px;
    color: var(--t-ink-3);
    font-variant-numeric: tabular-nums;
  }
  .pane {
    display: grid;
    gap: 14px;
    min-width: 0;
  }
  .cap {
    font-size: 12px;
    color: var(--t-ink-2);
  }
  .lab {
    font-size: 12.5px;
    font-weight: 520;
  }
  .bad {
    font-size: 12px;
    color: var(--t-red);
  }

  /* Questions: one group, shared edges. */
  .qlist {
    border: 1px solid var(--t-hair);
    border-radius: 11px;
    background: var(--t-panel);
  }
  .q {
    position: relative;
  }
  .q + .q {
    border-top: 1px solid var(--t-hair);
  }
  .q:first-child .qhead {
    border-radius: 10px 10px 0 0;
  }
  .q:last-child:not(.open) .qhead {
    border-radius: 0 0 10px 10px;
  }
  .q.dragging {
    opacity: 0.4;
  }
  .q.before::before,
  .q.after::after {
    content: "";
    position: absolute;
    left: 8px;
    right: 8px;
    height: 2px;
    border-radius: 1px;
    background: var(--t-blue);
    z-index: 1;
  }
  .q.before::before {
    top: -1px;
  }
  .q.after::after {
    bottom: -1px;
  }
  .qhead {
    display: grid;
    grid-template-columns: 14px minmax(0, 1fr) auto;
    gap: 10px;
    align-items: center;
    width: 100%;
    min-height: 44px;
    padding: 5px 12px 5px 10px;
    border: 0;
    background: none;
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;
    transition: background-color 0.12s;
  }
  @media (hover: hover) {
    .qhead:hover {
      background: color-mix(in srgb, var(--t-ink) 3%, transparent);
    }
  }
  .qhead:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: -2px;
  }
  .q.open .qhead {
    background: color-mix(in srgb, var(--t-ink) 4%, transparent);
  }
  .grip {
    width: 8px;
    height: 14px;
    color: var(--t-ink-3);
    cursor: grab;
  }
  .qhead span {
    display: grid;
    min-width: 0;
  }
  .qhead b {
    font-size: 13.5px;
    font-weight: 520;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .qhead b.empty {
    color: var(--t-ink-3);
  }
  .qhead small {
    font-size: 12px;
    line-height: 1.3;
    color: var(--t-ink-2);
  }
  .qhead i {
    font-style: normal;
    font-size: 12px;
    color: var(--t-ink-3);
  }
  .qhead i.bad {
    color: var(--t-red);
  }
  .qedit {
    display: grid;
    gap: 12px;
    padding: 10px 12px 12px 34px;
  }
  .two {
    display: grid;
    gap: 12px;
  }
  .kind {
    max-width: 14rem;
  }
  .kind {
    display: grid;
    gap: 4px;
  }
  .kind :global(.wrap),
  .kind :global(.pick) {
    width: 100%;
    min-width: 0;
  }
  .choices {
    display: grid;
    gap: 6px;
  }
  .choices :global(.box .btn) {
    margin-right: -7px;
  }
  .choices :global(.addc) {
    justify-self: start;
    margin-left: -9px;
  }
  .qfoot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .swrow {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-right: auto;
    font-size: 13px;
  }
  .none {
    padding: 22px;
    text-align: center;
    font-size: 13px;
    color: var(--t-ink-2);
  }
  @media (max-width: 520px) {
    .qedit {
      padding-left: 12px;
    }
  }

  /* The list of kinds under "Add question". */
  .addwrap {
    position: relative;
    justify-self: start;
  }
  .menu {
    position: absolute;
    bottom: calc(100% + 4px);
    left: 0;
    z-index: 5;
    display: grid;
    gap: 1px;
    min-width: 13rem;
    padding: 4px;
    border-radius: 10px;
    background: var(--t-panel);
    box-shadow:
      0 0 0 1px var(--t-hair-2),
      var(--t-shadow);
    opacity: 0;
    visibility: hidden;
    transform: translateY(4px) scale(0.98);
    transform-origin: bottom left;
    transition:
      opacity 0.1s,
      transform 0.14s var(--t-appear),
      visibility 0s 0.14s;
  }
  .addwrap.open .menu {
    opacity: 1;
    visibility: visible;
    transform: none;
    transition-delay: 0s;
  }
  .menu button {
    display: flex;
    align-items: center;
    height: 28px;
    padding: 0 8px;
    border: 0;
    border-radius: 6px;
    background: none;
    font: inherit;
    font-size: 13.5px;
    color: inherit;
    text-align: left;
    cursor: pointer;
  }
  @media (hover: hover) {
    .menu button:hover {
      background: var(--t-sink);
    }
  }
  .menu button:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: -2px;
  }

  /* Settings: a name, a line about it, one control. */
  .opts {
    gap: 0;
  }
  .opt {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px 16px;
    align-items: center;
    padding: 11px 0;
    border-bottom: 1px solid var(--t-hair);
  }
  .opt:first-child {
    padding-top: 2px;
  }
  .opt:last-child {
    border-bottom: 0;
  }
  .opt b {
    display: block;
    font-size: 13.5px;
    font-weight: 520;
  }
  .opt p {
    font-size: 12px;
    color: var(--t-ink-2);
  }
  .more {
    grid-column: 1 / -1;
    max-width: 18rem;
  }
  .more.logo {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    max-width: none;
  }
  .more.logo img {
    max-height: 36px;
    max-width: 140px;
    object-fit: contain;
  }
</style>
