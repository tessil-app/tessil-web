<script lang="ts">
  // A text field: label above, help below, one hairline. The label is
  // never replaced by the placeholder.

  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";

  interface Props extends Omit<HTMLInputAttributes, "class" | "value"> {
    label: string;
    value?: string;
    hint?: string;
    /** A sentence saying what is wrong and how to fix it. */
    error?: string;
    optional?: boolean;
    /** Several lines. */
    area?: boolean;
    rows?: number;
    /** One icon in front. */
    lead?: Snippet;
    /** One unit or small button behind. */
    trail?: Snippet;
    /** For a form people fill in: larger type and a taller field. */
    roomy?: boolean;
    hideLabel?: boolean;
    /** The word after the label, in the page's language. */
    optionalWord?: string;
  }
  let {
    label,
    value = $bindable(""),
    hint,
    error,
    optional = false,
    area = false,
    rows = 3,
    lead,
    trail,
    roomy = false,
    hideLabel = false,
    optionalWord = "optional",
    disabled,
    id,
    ...rest
  }: Props = $props();

  const uid = $props.id();
  const fid = $derived(id ?? `f-${uid}`);
  const note = $derived(error || hint);
</script>

<div class="field" class:roomy>
  {#if !hideLabel}
    <label for={fid}>{label}{#if optional}<small>{optionalWord}</small>{/if}</label>
  {/if}
  <div class="box" class:area class:bad={!!error} class:off={disabled}>
    {#if lead}{@render lead()}{/if}
    {#if area}
      <textarea
        id={fid}
        bind:value
        {rows}
        {disabled}
        aria-label={hideLabel ? label : undefined}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={note ? `${fid}-note` : undefined}
        placeholder={rest.placeholder ?? undefined}
        maxlength={rest.maxlength ?? undefined}
      ></textarea>
    {:else}
      <input
        id={fid}
        bind:value
        {disabled}
        aria-label={hideLabel ? label : undefined}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={note ? `${fid}-note` : undefined}
        {...rest}
      />
    {/if}
    {#if trail}{@render trail()}{/if}
  </div>
  {#if note}
    {#key note}<span class="note t-in" class:bad={!!error} id="{fid}-note">{note}</span>{/key}
  {/if}
</div>

<style>
  .field {
    display: grid;
    gap: 4px;
    min-width: 0;
  }
  label {
    font-size: 12.5px;
    font-weight: 520;
    display: flex;
    gap: 6px;
    align-items: baseline;
  }
  label small {
    font-size: 12px;
    font-weight: 400;
    color: var(--t-ink-3);
  }
  .box {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    padding: 0 10px;
    border-radius: 9px;
    background: var(--t-panel);
    box-shadow: inset 0 0 0 1px var(--t-hair-2);
    cursor: text;
    transition:
      box-shadow 0.15s,
      background-color 0.15s;
  }
  @media (hover: hover) {
    .box:hover {
      box-shadow: inset 0 0 0 1px var(--t-ink-3);
    }
  }
  .box:focus-within {
    box-shadow: inset 0 0 0 1.5px var(--t-blue);
  }
  .box.bad,
  .box.bad:focus-within {
    box-shadow: inset 0 0 0 1.5px var(--t-red);
  }
  .box.off {
    background: var(--t-sink);
    box-shadow: none;
    color: var(--t-ink-3);
    cursor: not-allowed;
  }
  .box.area {
    align-items: stretch;
    padding: 7px 10px;
  }
  input,
  textarea {
    flex: 1;
    min-width: 0;
    align-self: stretch;
    border: 0;
    padding: 0;
    background: none;
    outline: 0;
    font: inherit;
    font-size: 13.5px;
    color: inherit;
  }
  textarea {
    resize: none;
    line-height: 1.4;
  }
  input::placeholder,
  textarea::placeholder {
    color: var(--t-ink-3);
  }
  input:disabled {
    cursor: not-allowed;
  }
  /* The browser's autofill tint never gets to show. */
  input:-webkit-autofill,
  input:-webkit-autofill:hover,
  input:-webkit-autofill:focus,
  textarea:-webkit-autofill {
    -webkit-text-fill-color: var(--t-ink);
    caret-color: var(--t-ink);
    transition: background-color 99999s 99999s;
  }
  .box :global(svg) {
    width: 15px;
    height: 15px;
    flex: none;
    color: var(--t-ink-3);
  }
  .box :global(.btn) {
    margin-right: -7px;
  }
  .note {
    font-size: 12px;
    color: var(--t-ink-2);
  }
  .note.bad {
    color: var(--t-red);
  }
  @media (pointer: coarse) {
    .box {
      min-height: 40px;
    }
    input,
    textarea {
      font-size: 16px;
    }
  }
  .roomy {
    gap: 8px;
  }
  .roomy label {
    font-size: 16px;
  }
  .roomy label small {
    font-size: 13.5px;
  }
  .roomy .box {
    min-height: 44px;
    padding: 0 14px;
    border-radius: 11px;
  }
  .roomy .box.area {
    padding: 11px 14px;
  }
  .roomy input,
  .roomy textarea {
    font-size: 16px;
  }
  .roomy .note {
    font-size: 13.5px;
  }
</style>
