<script lang="ts">
  import { isPaid } from "$lib/config/plans";
  import { api, type OwnedTransferSummary } from "$lib/api/client";
  import Button from "$lib/components/v3/Button.svelte";
  import Drawer from "$lib/components/v3/Drawer.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import FileGroup from "$lib/components/v3/FileGroup.svelte";
  import FileRow from "$lib/components/v3/FileRow.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import Segmented from "$lib/components/v3/Segmented.svelte";
  import Switch from "$lib/components/v3/Switch.svelte";
  import { toast } from "$lib/components/v3/toast.svelte";
  import { unfold } from "$lib/components/v3/motion";
  import { addTokenFor } from "$lib/transfer/adding";
  import { auth } from "$lib/stores/auth.svelte";
  import Status from "$lib/components/v3/Status.svelte";
  import { encryptString } from "$lib/crypto/encrypt";
  import { formatSize } from "$lib/utils";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { HTML_LANG } from "$lib/i18n/locale";
  import { transfersMessages } from "$lib/i18n/messages/transfers";
  import {
    importTransferKey,
    transferKeyToFragment,
    unwrapTransferKey,
  } from "$lib/vault/client";

  export type VaultRowState =
    | { status: "locked" }
    | { status: "unlocking" }
    | {
        status: "unlocked";
        names: string[];
        sizes?: number[];
        title: string | null;
        /** Files people with the link added. */
        added?: { id: string; name: string; size: number; addedAt: string }[];
      }
    | { status: "blind-error" };

  interface Props {
    open: boolean;
    userId: string | null;
    transfer: OwnedTransferSummary | null;
    /** What the list calls this transfer. */
    name: string;
    vaultState: VaultRowState | undefined;
    onClose: () => void;
    /** The list removes the row and offers Undo. */
    onDelete: (id: string) => void;
    onUnlock: () => void;
    /** A file someone added was removed. */
    onFileRemoved: (id: string, fileId: string) => void;
    onAddingChanged: (id: string, canAdd: boolean, notifyOnAdd?: boolean) => void;
    /** Parent updates its cached title + ciphertext for the row. */
    onTitleSaved: (
      id: string,
      decryptedTitle: string | null,
      encryptedTitle: string | null,
      encryptedTitleIv: string | null,
    ) => void;
  }

  const TITLE_MAX = 200;

  let {
    open,
    userId,
    transfer,
    name,
    vaultState,
    onClose,
    onDelete,
    onUnlock,
    onFileRemoved,
    onAddingChanged,
    onTitleSaved,
  }: Props = $props();

  let originalTitle = $state("");
  let titleInput = $state("");
  let titleSaving = $state(false);
  let titleError = $state<string | null>(null);

  let shareUrl = $state<string | null>(null);
  let copied = $state(false);

  const locale = $derived(appLocale());
  const list = $derived(transfersMessages[locale]);
  const m = $derived(list.drawer);

  const expired = $derived(transfer ? new Date(transfer.expiresAt) < new Date() : false);
  const unlocked = $derived(vaultState?.status === "unlocked");

  // Re-seed transient state every time the open transfer changes.
  let lastSeededId = $state<string | null>(null);
  $effect(() => {
    if (!open || !transfer) return;
    if (lastSeededId === transfer.id) return;
    lastSeededId = transfer.id;
    const decrypted = vaultState?.status === "unlocked" ? (vaultState.title ?? "") : "";
    originalTitle = decrypted;
    titleInput = decrypted;
    titleError = null;
    shareUrl = null;
    copied = false;
  });

  // Pick up a freshly-decrypted title when the vault unlocks mid-drawer, unless the user is editing.
  $effect(() => {
    if (!open || !transfer) return;
    if (vaultState?.status !== "unlocked") return;
    if (titleInput !== originalTitle) return;
    const fresh = vaultState.title ?? "";
    if (fresh !== originalTitle) {
      originalTitle = fresh;
      titleInput = fresh;
    }
  });

  // The link is rebuilt in the browser from the vault. Nothing is asked of the server.
  $effect(() => {
    if (!open || !transfer || !userId || !unlocked || expired || !transfer.wrappedKey) return;
    const { id, wrappedKey } = transfer;
    let stale = false;
    unwrapTransferKey(userId, wrappedKey)
      .then((raw) => {
        if (stale || !raw) return;
        shareUrl = `${window.location.origin}/d/${id}#${transferKeyToFragment(raw)}`;
      })
      .catch(() => {});
    return () => {
      stale = true;
    };
  });

  const trimmedTitle = $derived(titleInput.trim());
  const titleDirty = $derived(trimmedTitle !== originalTitle.trim());
  const titleOverLimit = $derived(titleInput.length > TITLE_MAX);
  const canSaveTitle = $derived(titleDirty && !titleOverLimit && !titleSaving && unlocked);

  async function saveTitle() {
    if (!transfer || !userId) return;
    if (!canSaveTitle) return;
    titleSaving = true;
    titleError = null;
    try {
      let encryptedTitle: string | null = null;
      let encryptedTitleIv: string | null = null;

      if (trimmedTitle.length > 0) {
        const raw = await unwrapTransferKey(userId, transfer.wrappedKey ?? "");
        if (!raw) {
          titleError = m.errors.key;
          return;
        }
        const transferKey = await importTransferKey(raw);
        const { ciphertext, iv } = await encryptString(trimmedTitle, transferKey);
        encryptedTitle = ciphertext;
        encryptedTitleIv = iv;
      }

      await api.setMyTransferTitle(transfer.id, encryptedTitle, encryptedTitleIv);
      const newDecrypted = trimmedTitle.length > 0 ? trimmedTitle : null;
      onTitleSaved(transfer.id, newDecrypted, encryptedTitle, encryptedTitleIv);
      originalTitle = trimmedTitle;
      titleInput = trimmedTitle;
    } catch (err) {
      titleError = err instanceof Error ? err.message : m.errors.save;
    } finally {
      titleSaving = false;
    }
  }

  function cancelTitleEdit() {
    titleInput = originalTitle;
    titleError = null;
  }

  async function copyShareLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const input = document.createElement("input");
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    copied = true;
    setTimeout(() => {
      copied = false;
    }, 1500);
  }

  const dayFmt = $derived(
    new Intl.DateTimeFormat(HTML_LANG[locale], {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }),
  );
  const when = (iso: string) => dayFmt.format(new Date(iso));

  // Mirrors `twoWayTransfers` in the API's tiers; the server decides.
  const mayLetAdd = $derived(isPaid(auth.user?.tier));
  const added = $derived(vaultState?.status === "unlocked" ? (vaultState.added ?? []) : []);
  let can = $state<"get" | "add">("get");
  let canBusy = $state(false);
  let canError = $state<string | null>(null);
  $effect(() => {
    if (!canBusy) can = transfer?.canAdd ? "add" : "get";
  });

  async function setCan(next: "get" | "add") {
    if (!transfer || !userId || canBusy) return;
    canBusy = true;
    canError = null;
    try {
      let token: string | null = null;
      if (next === "add") {
        const raw = transfer.wrappedKey ? await unwrapTransferKey(userId, transfer.wrappedKey) : null;
        if (!raw) throw new Error("no key");
        token = await addTokenFor(raw);
      }
      await api.setMyTransferAdding(transfer.id, token);
      onAddingChanged(transfer.id, next === "add", next === "add" ? transfer.notifyOnAdd === true : false);
    } catch {
      can = next === "add" ? "get" : "add";
      canError = m.canFailed;
    } finally {
      canBusy = false;
    }
  }

  let notify = $state(false);
  $effect(() => {
    notify = transfer?.notifyOnAdd === true;
  });
  async function setNotify(on: boolean) {
    if (!transfer) return;
    canError = null;
    try {
      await api.setMyTransferAddNotice(transfer.id, on);
      onAddingChanged(transfer.id, true, on);
    } catch {
      notify = !on;
      canError = m.canFailed;
    }
  }

  let removing = $state<string | null>(null);
  async function removeAdded(fileId: string) {
    if (!transfer || removing) return;
    removing = fileId;
    try {
      await api.deleteMyTransferFile(transfer.id, fileId);
      onFileRemoved(transfer.id, fileId);
      toast.say(m.fileRemoved);
    } catch {
      canError = m.canFailed;
    } finally {
      removing = null;
    }
  }

  const names = $derived(vaultState?.status === "unlocked" ? vaultState.names : null);
  const sizes = $derived(vaultState?.status === "unlocked" ? vaultState.sizes : undefined);
</script>

<Drawer {open} {onClose} title={name}>
  {#snippet meta()}
    {#if transfer}
      {#if expired}
        <Status kind="off">{list.status.expired}</Status>
      {:else if !transfer.isCompleted}
        <Status kind="warn">{list.status.inProgress}</Status>
      {:else}
        <Status kind="ok">{list.status.active}</Status>
      {/if}
    {/if}
  {/snippet}

  {#if transfer}
    <section>
      {#if expired}
        <Notice title={m.ranOut(when(transfer.expiresAt))}>{m.filesGone}</Notice>
      {:else if shareUrl}
        <Field
          label={m.link}
          hideLabel
          readonly
          value={shareUrl}
          hint={m.worksUntil(when(transfer.expiresAt))}
          onclick={(e) => e.currentTarget.select()}
        >
          {#snippet trail()}
            <Button kind="soft" size="sm" onclick={copyShareLink}>
              {#key copied}<span class="t-in">{copied ? m.copied : list.copyLink}</span>{/key}
            </Button>
          {/snippet}
        </Field>
      {:else if vaultState?.status === "locked"}
        <Notice title={m.lockedTitle}>
          {m.unlockToLink}
          {#snippet action()}
            <Button kind="plain" size="sm" onclick={onUnlock}>{list.unlockVault}</Button>
          {/snippet}
        </Notice>
      {:else if vaultState?.status === "blind-error"}
        <Notice kind="warn" title={m.blindTitle}>{m.blind}</Notice>
      {:else if !transfer.wrappedKey}
        <Notice title={m.noWrapTitle}>{m.noWrapLink}</Notice>
      {/if}
    </section>

    {#if unlocked}
      <section>
        <Field
          label={m.name}
          bind:value={titleInput}
          placeholder={name}
          maxlength={TITLE_MAX + 32}
          disabled={titleSaving}
          hint={m.nameShort}
          error={titleOverLimit ? m.tooLong(titleInput.length, TITLE_MAX) : (titleError ?? undefined)}
        />
        {#if titleDirty}
          <div class="save t-in">
            <Button kind="strong" size="sm" onclick={saveTitle} disabled={!canSaveTitle} working={titleSaving}>
              {m.save}
            </Button>
            <Button kind="plain" size="sm" onclick={cancelTitleEdit} disabled={titleSaving}>{m.cancel}</Button>
          </div>
        {/if}
      </section>
    {/if}

    <section>
      <h3>{list.files(transfer.fileCount)}</h3>
      {#if names && names.length > 0}
        <FileGroup>
          {#each names as fileName, i (`${transfer.id}-${i}`)}
            <FileRow name={fileName} meta={sizes?.[i] !== undefined ? formatSize(sizes[i]) : ""} />
          {/each}
        </FileGroup>
      {:else if names}
        <p class="quiet">{m.noFilesIn}</p>
      {:else}
        <p class="quiet">{m.namesEncrypted}</p>
      {/if}
    </section>

    {#if unlocked && (transfer.canAdd || added.length > 0)}
      <section>
        <h3>{m.added}</h3>
        {#if added.length > 0}
          <FileGroup>
            {#each added as file (file.id)}
              <FileRow name={file.name} meta={m.addedWhen(when(file.addedAt))}>
                {#snippet action()}
                  <button
                    type="button"
                    class="rm"
                    aria-label={m.removeFile(file.name)}
                    disabled={removing !== null}
                    onclick={() => removeAdded(file.id)}
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7" /></svg>
                  </button>
                {/snippet}
              </FileRow>
            {/each}
          </FileGroup>
        {:else}
          <p class="quiet">{m.nothingAdded}</p>
        {/if}
      </section>
    {/if}

    <section>
      <h3>{m.details}</h3>
      <dl>
        <div><dt>{m.size}</dt><dd class="num">{formatSize(transfer.totalBytes)}</dd></div>
        <div><dt>{m.sent}</dt><dd>{when(transfer.createdAt)}</dd></div>
        <div><dt>{expired ? m.ranOutLabel : m.ends}</dt><dd>{when(transfer.expiresAt)}</dd></div>
        <div><dt>{m.downloaded}</dt><dd>{m.times(transfer.downloadCount)}</dd></div>
        <div><dt>{m.password}</dt><dd>{transfer.hasPassword ? m.on : m.off}</dd></div>
        {#if !expired && transfer.isCompleted}
          <div class="ctl">
            <dt>{m.can}</dt>
            <dd>
              <Segmented
                size="sm"
                label={m.can}
                bind:value={can}
                onChange={setCan}
                options={[
                  { value: "get", label: m.canGet },
                  { value: "add", label: m.canAdd, disabled: (!mayLetAdd || !unlocked || !transfer.wrappedKey) && can !== "add" },
                ]}
              />
            </dd>
          </div>
          {#if can === "add"}
            <div class="ctl" transition:unfold={{ duration: 200 }}>
              <dt id="tr-notify">{m.notify}</dt>
              <dd><Switch bind:checked={notify} labelledby="tr-notify" onChange={setNotify} /></dd>
            </div>
          {/if}
        {/if}
      </dl>
      {#if canError}
        <p class="quiet bad" role="alert">{canError}</p>
      {:else if !expired && !mayLetAdd && can !== "add"}
        <p class="quiet">{m.canNeedsPro}</p>
      {:else if !expired && mayLetAdd && !transfer.wrappedKey}
        <p class="quiet">{m.canNeedsVault}</p>
      {/if}
    </section>
  {/if}

  {#snippet actions()}
    {#if transfer}
      {#if shareUrl && !expired}
        <Button kind="primary" onclick={copyShareLink}>
          {#key copied}<span class="t-in">{copied ? m.copied : list.copyLink}</span>{/key}
        </Button>
      {/if}
      <Button kind="careful" onclick={() => onDelete(transfer.id)}>
        {expired ? m.removeFromList : list.delete}
      </Button>
    {/if}
  {/snippet}
</Drawer>

<style>
  section {
    display: grid;
    gap: 6px;
    min-width: 0;
  }
  section:empty {
    display: none;
  }
  h3 {
    margin: 0;
    font-size: 12.5px;
    font-weight: 520;
    color: var(--t-ink-2);
  }
  .quiet {
    margin: 0;
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .bad {
    color: var(--t-red);
  }
  .ctl {
    align-items: center;
  }
  .rm {
    width: 26px;
    height: 26px;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 7px;
    background: none;
    color: var(--t-ink-2);
    cursor: pointer;
  }
  .rm:disabled {
    opacity: 0.5;
    cursor: default;
  }
  @media (hover: hover) {
    .rm:not(:disabled):hover {
      background: var(--t-sink);
      color: var(--t-ink);
    }
  }
  .rm:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 1px;
  }
  .rm svg {
    width: 14px;
    height: 14px;
  }
  .save {
    display: flex;
    gap: 6px;
  }
  dl {
    margin: 0;
    display: grid;
    font-size: 13px;
  }
  dl div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 6px 0;
    border-top: 1px solid var(--t-hair);
  }
  dl div:first-child {
    border-top: 0;
    padding-top: 0;
  }
  dt {
    color: var(--t-ink-2);
  }
  dd {
    margin: 0;
    text-align: right;
  }
  .num {
    font-variant-numeric: tabular-nums;
  }
</style>
