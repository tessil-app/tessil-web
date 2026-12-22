<script lang="ts">
  // One transfer: its link, its files with search and adding, its settings.

  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { onDestroy } from "svelte";
  import PageLayout from "$lib/components/PageLayout.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import FileGroup from "$lib/components/v3/FileGroup.svelte";
  import FileRow from "$lib/components/v3/FileRow.svelte";
  import ListSort from "$lib/components/v3/ListSort.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import Segmented from "$lib/components/v3/Segmented.svelte";
  import Status from "$lib/components/v3/Status.svelte";
  import Switch from "$lib/components/v3/Switch.svelte";
  import { unfold } from "$lib/components/v3/motion";
  import { toast } from "$lib/components/v3/toast.svelte";
  import { api, ApiError, type OwnedTransferSummary } from "$lib/api/client";
  import { decryptFilename, decryptString } from "$lib/crypto/decrypt";
  import { encryptString } from "$lib/crypto/encrypt";
  import { plaintextSize } from "$lib/crypto/streaming";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { HTML_LANG } from "$lib/i18n/locale";
  import { transfersMessages } from "$lib/i18n/messages/transfers";
  import { auth } from "$lib/stores/auth.svelte";
  import { AddRefused, addTokenFor, sendAddition } from "$lib/transfer/adding";
  import { askListToDelete } from "$lib/transfer/handoff";
  import { saveDecrypted } from "$lib/download/saveDecrypted";
  import { formatSize } from "$lib/utils";
  import {
    importTransferKey,
    isUnlocked,
    subscribeToVaultState,
    transferKeyToFragment,
    unwrapTransferKey,
  } from "$lib/vault/client";
  import { unlockPrompt } from "$lib/vault/prompt.svelte";

  interface Row {
    id: string;
    name: string;
    size: number;
    /** As stored, which is what a download needs. */
    stored: number;
    mimeType: string | null;
    fileIv: string;
    /** Set when someone with the link added it. */
    addedAt?: string;
  }

  const TITLE_MAX = 200;

  const locale = $derived(appLocale());
  const list = $derived(transfersMessages[locale]);
  const m = $derived(list.detail);
  const p = $derived(list.page);
  const id = $derived(page.params.id ?? "");

  let transfer = $state<OwnedTransferSummary | null>(null);
  let phase = $state<"loading" | "ready" | "missing" | "failed">("loading");
  let vaultUnlocked = $state(false);
  let rawKey = $state<ArrayBuffer | null>(null);
  let blind = $state(false);
  let rows = $state<Row[] | null>(null);
  let title = $state("");
  let titleInput = $state("");
  let titleSaving = $state(false);
  let titleError = $state<string | null>(null);

  const unsubscribe = subscribeToVaultState(({ unlocked }) => {
    vaultUnlocked = unlocked;
    if (unlocked) void open();
    else {
      rawKey = null;
      rows = null;
    }
  });
  onDestroy(unsubscribe);

  let loadedFor = "";
  $effect(() => {
    if (!auth.loaded || !auth.user || !id || loadedFor === id) return;
    loadedFor = id;
    void load();
  });

  async function load() {
    phase = "loading";
    try {
      transfer = await api.getMyTransfer(id);
      vaultUnlocked = auth.user ? await isUnlocked(auth.user.id) : false;
      phase = "ready";
      await open();
    } catch (err) {
      phase = err instanceof ApiError && err.status === 404 ? "missing" : "failed";
    }
  }

  // Names and the link are opened in the browser with the key from the vault.
  async function open() {
    if (!transfer?.wrappedKey || !auth.user || !vaultUnlocked) return;
    try {
      const raw = await unwrapTransferKey(auth.user.id, transfer.wrappedKey);
      if (!raw) {
        blind = true;
        return;
      }
      rawKey = raw;
      const key = await importTransferKey(raw);
      if (transfer.encryptedTitle && transfer.encryptedTitleIv) {
        const opened = await decryptString(transfer.encryptedTitle, transfer.encryptedTitleIv, key).catch(() => "");
        if (titleInput === title) titleInput = opened;
        title = opened;
      }
      await readFiles(key);
    } catch {
      blind = true;
    }
  }

  async function readFiles(key?: CryptoKey) {
    if (!transfer || !rawKey) return;
    const useKey = key ?? (await importTransferKey(rawKey));
    const { files } = await api.getMyTransferFiles(transfer.id);
    rows = await Promise.all(
      files.map(async (f) => ({
        id: f.id,
        name: await decryptFilename(f.encryptedName, f.encryptedNameIv, useKey).catch(() => "?"),
        size: plaintextSize(f.size),
        stored: f.size,
        mimeType: f.mimeType,
        fileIv: f.fileIv ?? "",
        addedAt: f.addedAt,
      })),
    );
  }

  const expired = $derived(transfer ? new Date(transfer.expiresAt) < new Date() : false);
  const name = $derived(title || rows?.[0]?.name || (transfer ? list.files(transfer.fileCount) : ""));
  const shareUrl = $derived(
    transfer && rawKey && !expired
      ? `${window.location.origin}/d/${transfer.id}#${transferKeyToFragment(rawKey)}`
      : null,
  );
  const canAddHere = $derived(!!transfer && transfer.isCompleted && !expired && rawKey !== null);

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

  // The link
  let copied = $state(false);
  async function copyLink() {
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
    setTimeout(() => (copied = false), 1500);
  }

  // The files
  let query = $state("");
  let sortKey = $state<"name" | "size" | null>(null);
  let sortAsc = $state(true);
  function sortBy(key: "name" | "size") {
    if (sortKey === key) sortAsc = !sortAsc;
    else {
      sortKey = key;
      sortAsc = key === "name";
    }
  }
  const shown = $derived.by(() => {
    const q = query.trim().toLowerCase();
    const found = (rows ?? []).filter((r) => !q || r.name.toLowerCase().includes(q));
    if (!sortKey) return found;
    const dir = sortAsc ? 1 : -1;
    return [...found].sort((a, b) =>
      sortKey === "name" ? a.name.localeCompare(b.name, HTML_LANG[locale]) * dir : (a.size - b.size) * dir,
    );
  });

  let adding = $state<{ name: string; size: number; percent: number }[]>([]);
  let addError = $state<string | null>(null);
  let dragging = $state(false);
  let picker = $state<HTMLInputElement | null>(null);

  async function addFiles(input: FileList | File[] | null | undefined) {
    const picked = [...(input ?? [])];
    if (picked.length === 0 || !transfer || !rawKey || !canAddHere || adding.length > 0) return;
    addError = null;
    adding = picked.map((f) => ({ name: f.name, size: f.size, percent: 0 }));
    try {
      await sendAddition({
        transferId: transfer.id,
        rawKey: new Uint8Array(rawKey),
        files: picked,
        own: true,
        onProgress: (i, percent) => {
          if (adding[i]) adding[i].percent = percent;
        },
      });
      await readFiles();
      transfer = await api.getMyTransfer(transfer.id).catch(() => transfer);
      toast.say(p.added(picked.length));
    } catch (err) {
      addError =
        err instanceof AddRefused
          ? err.reason === "too_large"
            ? p.addTooLarge(err.fileName)
            : `"${err.fileName}": ${err.detail}`
          : err instanceof ApiError && err.code === "file_too_large"
            ? p.addTooLarge(picked[0].name)
            : err instanceof ApiError && (err.code === "transfer_too_large" || err.code === "transfer_full")
              ? p.addTooMuch
              : err instanceof ApiError && err.message
                ? err.message
                : p.addFailed;
    } finally {
      adding = [];
    }
  }

  // Downloading: the owner's links spend none of the transfer's downloads.
  let getting = $state<Record<string, number>>({});
  let gettingAll = $state(false);
  let got = $state<string[]>([]);

  async function downloadAll() {
    if (!transfer || !rawKey || gettingAll) return;
    gettingAll = true;
    addError = null;
    const key = await importTransferKey(rawKey);
    try {
      for (const file of shown) {
        getting[file.id] = 0;
        const { downloadUrl } = await api.getMyTransferFileUrl(transfer.id, file.id);
        await saveDecrypted({
          downloadUrl,
          key,
          size: file.stored,
          name: file.name,
          mimeType: file.mimeType,
          fileIv: file.fileIv,
          onProgress: (f) => (getting[file.id] = f),
        });
        delete getting[file.id];
        got = [...got, file.id];
      }
    } catch {
      getting = {};
      addError = p.downloadFailed;
    } finally {
      gettingAll = false;
    }
  }

  // A removed file leaves the list at once and the server when the toast
  // goes, so Undo has something to bring back.
  let waiting: { file: Row; at: number; timer: ReturnType<typeof setTimeout> } | null = null;

  async function commitRemove(closing = false) {
    if (!waiting || !transfer) return;
    const { file, at, timer } = waiting;
    waiting = null;
    clearTimeout(timer);
    try {
      await api.deleteMyTransferFile(transfer.id, file.id, closing);
      if (!closing) transfer = await api.getMyTransfer(transfer.id).catch(() => transfer);
    } catch {
      if (closing) return;
      rows = [...(rows ?? []).slice(0, at), file, ...(rows ?? []).slice(at)];
      addError = m.canFailed;
    }
  }

  function removeFile(file: Row) {
    void commitRemove();
    const at = (rows ?? []).findIndex((r) => r.id === file.id);
    if (at < 0) return;
    rows = (rows ?? []).filter((r) => r.id !== file.id);
    const mine = { file, at, timer: setTimeout(() => void commitRemove(), 4200) };
    waiting = mine;
    toast.say(m.fileRemoved, () => {
      if (waiting !== mine) return;
      clearTimeout(mine.timer);
      waiting = null;
      rows = [...(rows ?? []).slice(0, at), file, ...(rows ?? []).slice(at)];
    });
  }
  onDestroy(() => void commitRemove(true));

  // The name
  const trimmed = $derived(titleInput.trim());
  const titleDirty = $derived(trimmed !== title.trim());
  const titleTooLong = $derived(titleInput.length > TITLE_MAX);
  async function saveTitle() {
    if (!transfer || !rawKey || !titleDirty || titleTooLong || titleSaving) return;
    titleSaving = true;
    titleError = null;
    try {
      let encryptedTitle: string | null = null;
      let encryptedTitleIv: string | null = null;
      if (trimmed.length > 0) {
        const sealed = await encryptString(trimmed, await importTransferKey(rawKey));
        encryptedTitle = sealed.ciphertext;
        encryptedTitleIv = sealed.iv;
      }
      await api.setMyTransferTitle(transfer.id, encryptedTitle, encryptedTitleIv);
      transfer = { ...transfer, encryptedTitle, encryptedTitleIv };
      title = trimmed;
      titleInput = trimmed;
    } catch (err) {
      titleError = err instanceof Error ? err.message : m.errors.save;
    } finally {
      titleSaving = false;
    }
  }

  // Who can add
  let can = $state<"get" | "add">("get");
  let canBusy = $state(false);
  let canError = $state<string | null>(null);
  let notify = $state(false);
  $effect(() => {
    if (!canBusy) can = transfer?.canAdd ? "add" : "get";
  });
  $effect(() => {
    notify = transfer?.notifyOnAdd === true;
  });

  async function setCan(next: "get" | "add") {
    if (!transfer || canBusy) return;
    canBusy = true;
    canError = null;
    try {
      if (next === "add" && !rawKey) throw new Error("no key");
      await api.setMyTransferAdding(transfer.id, next === "add" ? await addTokenFor(rawKey!) : null);
      transfer = { ...transfer, canAdd: next === "add", notifyOnAdd: next === "add" && transfer.notifyOnAdd === true };
    } catch {
      can = next === "add" ? "get" : "add";
      canError = m.canFailed;
    } finally {
      canBusy = false;
    }
  }

  async function setNotify(on: boolean) {
    if (!transfer) return;
    canError = null;
    try {
      await api.setMyTransferAddNotice(transfer.id, on);
      transfer = { ...transfer, notifyOnAdd: on };
    } catch {
      notify = !on;
      canError = m.canFailed;
    }
  }

  function deleteTransfer() {
    if (!transfer) return;
    askListToDelete(transfer.id);
    void goto("/dashboard");
  }
</script>

<Seo title={list.seoTitle} robots="noindex" />

<svelte:window
  onpagehide={() => void commitRemove(true)}
  ondragover={(e) => {
    if (canAddHere && e.dataTransfer?.types.includes("Files")) {
      e.preventDefault();
      dragging = true;
    }
  }}
  ondragleave={(e) => {
    if (!e.relatedTarget) dragging = false;
  }}
  ondrop={(e) => {
    if (!dragging) return;
    e.preventDefault();
    dragging = false;
    void addFiles(e.dataTransfer?.files);
  }}
/>

<PageLayout width="5xl">
  <a class="back" href="/dashboard">
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3.5 5 8l4.5 4.5" /></svg>
    {p.back}
  </a>

  {#if phase === "loading" || !auth.loaded}
    <p class="quiet" role="status" aria-live="polite">{list.loading}</p>
  {:else if phase === "missing"}
    <Notice title={p.notFoundTitle}>{p.notFound}</Notice>
  {:else if phase === "failed" || !transfer}
    <Notice kind="bad" title={p.loadFailed}>
      {#snippet action()}
        <Button kind="plain" size="sm" onclick={load}>{p.retry}</Button>
      {/snippet}
    </Notice>
  {:else}
    <header class="top">
      <div class="what">
        <div class="h">
          <h1>{name}</h1>
          {#if expired}
            <Status kind="off">{list.status.expired}</Status>
          {:else if !transfer.isCompleted}
            <Status kind="warn">{list.status.inProgress}</Status>
          {:else}
            <Status kind="ok">{list.status.active}</Status>
          {/if}
        </div>
        <p class="quiet">
          {p.summary(list.files(transfer.fileCount + (transfer.addedCount ?? 0)), formatSize(transfer.totalBytes))}{#if !expired}. {m.worksUntil(when(transfer.expiresAt))}{/if}
        </p>
      </div>
      {#if shareUrl}
        <div class="acts">
          <Button kind="plain" href={shareUrl} target="_blank" rel="noopener">{p.openPage}</Button>
          <Button kind="primary" onclick={copyLink}>
            {#key copied}<span class="t-in">{copied ? m.copied : list.copyLink}</span>{/key}
          </Button>
        </div>
      {/if}
    </header>

    <div class="cols">
      <section class="files" aria-label={m.files}>
        {#if expired}
          <Notice title={m.ranOut(when(transfer.expiresAt))}>{m.filesGone}</Notice>
        {:else if !transfer.wrappedKey}
          <Notice title={p.noKeyTitle}>{p.noKey}</Notice>
        {:else if blind}
          <Notice kind="warn" title={m.blindTitle}>{m.blind}</Notice>
        {:else if !vaultUnlocked}
          <Notice title={m.lockedTitle}>
            {p.lockedAdd}
            {#snippet action()}
              <Button kind="plain" size="sm" onclick={() => unlockPrompt.request()}>{list.unlockVault}</Button>
            {/snippet}
          </Notice>
        {:else if rows === null}
          <p class="quiet" role="status">{list.decrypting}</p>
        {:else}
          <div class="bar">
            <div class="search">
              <Field label={p.searchFiles} hideLabel type="search" placeholder={p.searchFiles} bind:value={query}>
                {#snippet lead()}
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
                {/snippet}
              </Field>
            </div>
            <span class="sorts">
              <ListSort active={sortKey === "name"} desc={!sortAsc} onclick={() => sortBy("name")}>{list.cols.name}</ListSort>
              <ListSort active={sortKey === "size"} desc={!sortAsc} onclick={() => sortBy("size")}>{list.cols.size}</ListSort>
            </span>
            <span class="grow"></span>
            {#if !expired && shown.length > 0}
              <Button kind="secondary" onclick={downloadAll} working={gettingAll}>
                {query.trim() ? p.downloadShown(shown.length) : p.downloadAll}
              </Button>
            {/if}
            {#if canAddHere}
              <Button kind="strong" onclick={() => picker?.click()} disabled={adding.length > 0}>{p.addFiles}</Button>
              <input
                bind:this={picker}
                type="file"
                multiple
                class="sr-only"
                tabindex="-1"
                aria-hidden="true"
                onchange={(e) => {
                  void addFiles(e.currentTarget.files);
                  e.currentTarget.value = "";
                }}
              />
            {/if}
          </div>

          {#if addError}
            <div class="gap" transition:unfold><Notice kind="bad" title={addError === p.downloadFailed ? p.downloadFailedTitle : p.addFailedTitle}>{addError}</Notice></div>
          {/if}

          {#if adding.length > 0}
            <div class="gap">
              <FileGroup>
                {#each adding as up, i (i)}
                  <FileRow name={up.name} meta={formatSize(up.size)} state="sending" mark={`${Math.floor(up.percent)}%`} progress={up.percent / 100} />
                {/each}
              </FileGroup>
              <p class="quiet small">{p.keepTab}</p>
            </div>
          {/if}

          {#if shown.length > 0}
            <FileGroup>
              {#each shown as file (file.id)}
                <FileRow
                  name={file.name}
                  meta={file.addedAt ? `${formatSize(file.size)}, ${p.byOther(when(file.addedAt))}` : formatSize(file.size)}
                  state={file.id in getting ? "sending" : "ready"}
                  progress={getting[file.id] ?? 0}
                  mark={file.id in getting ? `${Math.floor((getting[file.id] ?? 0) * 100)}%` : got.includes(file.id) ? p.saved : undefined}
                >
                  {#snippet action()}
                    {#if rows && rows.length > 1}
                      <button
                        type="button"
                        class="rm"
                        aria-label={m.removeFile(file.name)}
                        onclick={() => removeFile(file)}
                      >
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="m4.5 4.5 7 7m0-7-7 7" /></svg>
                      </button>
                    {/if}
                  {/snippet}
                </FileRow>
              {/each}
            </FileGroup>
          {:else if query.trim()}
            <div class="none">
              <strong>{p.noFileMatch(query.trim())}</strong>
              <Button onclick={() => (query = "")}>{list.clearSearch}</Button>
            </div>
          {:else}
            <p class="quiet">{m.noFilesIn}</p>
          {/if}

          {#if canAddHere}
            <button type="button" class="drop" class:over={dragging} onclick={() => picker?.click()} disabled={adding.length > 0}>
              <b>{p.dropHere}</b> {p.choose}
              <span>{p.sameLink}</span>
            </button>
          {/if}
        {/if}
      </section>

      <aside aria-label={p.settings}>
        {#if rawKey}
          <div class="block">
            <Field
              label={m.name}
              bind:value={titleInput}
              placeholder={name}
              maxlength={TITLE_MAX + 32}
              disabled={titleSaving}
              hint={m.nameShort}
              error={titleTooLong ? m.tooLong(titleInput.length, TITLE_MAX) : (titleError ?? undefined)}
            />
            {#if titleDirty}
              <div class="save t-in">
                <Button kind="strong" size="sm" onclick={saveTitle} disabled={titleTooLong} working={titleSaving}>{m.save}</Button>
                <Button kind="plain" size="sm" onclick={() => (titleInput = title)} disabled={titleSaving}>{m.cancel}</Button>
              </div>
            {/if}
          </div>
        {/if}

        {#if !expired && transfer.isCompleted}
          <div class="block">
            <h2>{m.can}</h2>
            <Segmented
              size="sm"
              label={m.can}
              bind:value={can}
              onChange={setCan}
              options={[
                { value: "get", label: m.canGet },
                { value: "add", label: m.canAdd, disabled: !rawKey && can !== "add" },
              ]}
            />
            {#if can === "add"}
              <div class="line" transition:unfold={{ duration: 200 }}>
                <span id="tr-notify">{m.notify}</span>
                <Switch bind:checked={notify} labelledby="tr-notify" onChange={setNotify} />
              </div>
            {/if}
            {#if canError}
              <p class="quiet small bad" role="alert">{canError}</p>
            {:else if !transfer.wrappedKey}
              <p class="quiet small">{m.canNeedsVault}</p>
            {/if}
          </div>
        {/if}

        <div class="block">
          <h2>{m.details}</h2>
          <dl>
            <div><dt>{m.size}</dt><dd class="num">{formatSize(transfer.totalBytes)}</dd></div>
            <div><dt>{m.sent}</dt><dd>{when(transfer.createdAt)}</dd></div>
            <div><dt>{expired ? m.ranOutLabel : m.ends}</dt><dd>{when(transfer.expiresAt)}</dd></div>
            <div><dt>{m.downloaded}</dt><dd>{m.times(transfer.downloadCount)}</dd></div>
            <div><dt>{m.password}</dt><dd>{transfer.hasPassword ? m.on : m.off}</dd></div>
          </dl>
        </div>

        <div class="block">
          <Button kind="careful" onclick={deleteTransfer}>{expired ? m.removeFromList : p.deleteTransfer}</Button>
        </div>
      </aside>
    </div>
  {/if}
</PageLayout>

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
  @media (hover: hover) {
    .back:hover {
      color: var(--t-ink);
    }
  }
  .back:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    justify-content: space-between;
    gap: 14px 20px;
    margin-bottom: 26px;
  }
  .what {
    min-width: 0;
    display: grid;
    gap: 5px;
  }
  .h {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 12px;
    min-width: 0;
  }
  h1 {
    margin: 0;
    min-width: 0;
    font-size: 26px;
    line-height: 1.15;
    font-weight: 520;
    letter-spacing: -0.03em;
    color: var(--t-ink);
    overflow-wrap: anywhere;
  }
  .acts {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .cols {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 19rem;
    gap: 40px;
    align-items: start;
  }
  .files {
    min-width: 0;
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    margin-bottom: 10px;
  }
  .search {
    width: 16rem;
    max-width: 100%;
  }
  .search svg {
    width: 14px;
    height: 14px;
    color: var(--t-ink-3);
    flex: none;
  }
  .sorts {
    display: inline-flex;
    gap: 12px;
    font-size: 12.5px;
  }
  .grow {
    flex: 1;
  }
  .gap {
    display: grid;
    gap: 6px;
    margin-bottom: 10px;
  }
  .quiet {
    margin: 0;
    font-size: 13px;
    color: var(--t-ink-2);
    font-variant-numeric: tabular-nums;
  }
  .small {
    font-size: 12.5px;
  }
  .bad {
    color: var(--t-red);
  }
  .none {
    display: grid;
    justify-items: center;
    gap: 10px;
    padding: 26px 16px;
    border: 1px solid var(--t-hair);
    border-radius: 9px;
  }
  .none strong {
    font-size: 15px;
    font-weight: 560;
  }
  .drop {
    display: block;
    width: 100%;
    margin-top: 10px;
    padding: 18px 16px;
    border: 1px dashed var(--t-hair-2);
    border-radius: 9px;
    background: none;
    font-size: 13px;
    color: var(--t-ink-2);
    text-align: center;
    cursor: pointer;
    transition:
      border-color 0.15s,
      color 0.15s,
      background-color 0.15s;
  }
  .drop b {
    font-weight: 520;
    color: var(--t-ink);
  }
  .drop span {
    display: block;
    margin-top: 2px;
    font-size: 12.5px;
  }
  .drop:disabled {
    opacity: 0.5;
    cursor: default;
  }
  @media (hover: hover) {
    .drop:not(:disabled):hover {
      border-color: var(--t-ink-3);
    }
  }
  .drop.over {
    border-color: var(--t-blue);
    background: color-mix(in srgb, var(--t-blue) 6%, transparent);
  }
  .drop:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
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
  aside {
    display: grid;
    gap: 22px;
    min-width: 0;
  }
  .block {
    display: grid;
    gap: 8px;
    justify-items: start;
    min-width: 0;
  }
  .block > :global(*) {
    max-width: 100%;
  }
  .block :global(.field) {
    width: 100%;
  }
  h2 {
    margin: 0;
    font-size: 12.5px;
    font-weight: 520;
    color: var(--t-ink-2);
  }
  .save {
    display: flex;
    gap: 6px;
  }
  .line {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    font-size: 13px;
  }
  dl {
    margin: 0;
    width: 100%;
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
  @media (max-width: 860px) {
    .cols {
      grid-template-columns: minmax(0, 1fr);
      gap: 30px;
    }
  }
  @media (max-width: 560px) {
    .search {
      width: 100%;
    }
    .acts {
      width: 100%;
    }
  }
</style>
