<script lang="ts">
  import { page } from "$app/stores";
  import { api, type TransferMetadata } from "$lib/api/client";
  import Seo from "$lib/components/Seo.svelte";
  import { decryptFilename, decryptString, downloadAndDecrypt } from "$lib/crypto/decrypt";
  import { importKey, isWrappedKey, unwrapKey } from "$lib/crypto/key";
  import {
    deriveTransferPassword,
    isProtectedFragment,
    saltFromFragment,
    unwrapTransferKey,
  } from "$lib/crypto/transferPassword";
  import {
    canStreamToDisk,
    StreamInterruptedError,
    streamingDownloadToDisk,
  } from "$lib/download/streamDownload";
  import { formatEta, formatSize, formatSpeed } from "$lib/utils";
  import { onMount } from "svelte";
  import { uiLocale } from "$lib/i18n/app.svelte";
  import { hrefFor } from "$lib/i18n/paths";
  import { downloadMessages } from "$lib/i18n/messages/download";
  import V3Button from "$lib/components/v3/Button.svelte";
  import V3Field from "$lib/components/v3/Field.svelte";
  import V3FileGroup from "$lib/components/v3/FileGroup.svelte";
  import V3FileRow from "$lib/components/v3/FileRow.svelte";
  import V3ProgressLine from "$lib/components/v3/ProgressLine.svelte";
  import V3Sheet from "$lib/components/v3/Sheet.svelte";
  import { unfold } from "$lib/components/v3/motion";
  import V3Notice from "$lib/components/v3/Notice.svelte";
  import { AddRefused, sendAddition } from "$lib/transfer/adding";
  import Lightbox, { type ViewItem } from "$lib/components/v3/media/Lightbox.svelte";
  import { viewKind } from "$lib/download/viewable";
  import { openThumb } from "$lib/media/thumb";
  import V3Segmented from "$lib/components/v3/Segmented.svelte";
  import { untrack } from "svelte";

  type PageStatus = "loading" | "password_required" | "ready" | "error";
  type FileDownloadStatus = "idle" | "downloading" | "complete" | "error";

  // Above this size, stream the download to disk via the service worker (bounded
  // memory, native download, Safari-friendly). Smaller files use the snappier
  // in-page buffered download.
  const STREAM_THRESHOLD = 50 * 1024 * 1024;

  interface DecryptedFileInfo {
    id: string;
    name: string;
    size: number;
    mimeType: string | null;
    fileIv: string;
    status: FileDownloadStatus;
    progress: number;
    error?: string;
    /** Someone with the link added it. */
    added?: boolean;
  }

  let pageStatus = $state<PageStatus>("loading");
  let errorMessage = $state<string | null>(null);
  const locale = $derived(uiLocale($page.url.pathname));
  const t = $derived(downloadMessages[locale]);
  let errorTitle = $state<string>("");
  let transfer = $state<TransferMetadata | null>(null);
  let files = $state<DecryptedFileInfo[]>([]);
  let key = $state<CryptoKey | null>(null);
  let accessToken = $state<string | null>(null);
  let downloadAllInProgress = $state(false);
  let decryptedTitle = $state<string | null>(null);

  let password = $state("");
  let passwordError = $state<string | null>(null);
  let isVerifyingPassword = $state(false);
  let transferId = $state<string | null>(null);
  let rawFragment = $state<string | null>(null);

  let downloadSpeed = $state<number | null>(null);
  let downloadEta = $state<number | null>(null);
  let lastSpeedTs = 0;

  onMount(async () => {
    try {
      const id = $page.params.id;
      if (!id) {
        errorTitle = t.invalidTitle;
        errorMessage = t.missingId;
        pageStatus = "error";
        return;
      }
      transferId = id;

      const hash = window.location.hash.slice(1);
      if (!hash) {
        errorTitle = t.v3NoKeyTitle;
        errorMessage = t.v3NoKey;
        pageStatus = "error";
        return;
      }
      rawFragment = hash;

      const meta = await api.getTransferMetadata(id);
      transfer = meta;

      if (isWrappedKey(hash) || isProtectedFragment(hash)) {
        pageStatus = "password_required";
        return;
      }

      const cryptoKey = await importKey(hash);
      key = cryptoKey;

      if (meta.passwordRequired) {
        pageStatus = "password_required";
        return;
      }

      await decryptAndShowFiles(meta, cryptoKey);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t.loadFailed;
      const lower = message.toLowerCase();
      if (lower.includes("expired")) {
        errorTitle = t.expiredTitle;
        errorMessage = t.expired;
      } else if (lower.includes("not found") || lower.includes("404")) {
        errorTitle = t.invalidTitle;
        errorMessage = t.gone;
      } else {
        errorTitle = t.noAccessTitle;
        errorMessage = message;
      }
      pageStatus = "error";
    }
  });

  async function decryptAndShowFiles(
    meta: TransferMetadata,
    cryptoKey: CryptoKey
  ) {
    if (!meta.files) {
      errorTitle = t.noAccessTitle;
      errorMessage = t.noFiles;
      pageStatus = "error";
      return;
    }

    const decryptedFiles: DecryptedFileInfo[] = [];
    for (const file of meta.files) {
      const name = await decryptFilename(
        file.encryptedName,
        file.encryptedNameIv,
        cryptoKey
      );
      decryptedFiles.push({
        id: file.id,
        name,
        size: file.size,
        mimeType: file.mimeType,
        fileIv: file.fileIv,
        status: "idle",
        progress: 0,
        added: file.added,
      });
    }
    files = decryptedFiles;
    if (meta.files.some((f) => f.thumb)) void loadThumbs(meta.id, cryptoKey);
    canAdd = meta.canAdd === true;
    // Adding needs the key itself, to derive the token that proves the link.
    try {
      rawKey = new Uint8Array(await crypto.subtle.exportKey("raw", cryptoKey));
    } catch {
      rawKey = rawFragment && !isWrappedKey(rawFragment) && !rawFragment.startsWith("w2.") ? fragmentBytes(rawFragment) : null;
    }

    if (meta.encryptedTitle && meta.encryptedTitleIv) {
      try {
        const t = await decryptString(
          meta.encryptedTitle,
          meta.encryptedTitleIv,
          cryptoKey,
        );
        if (t.length > 0) decryptedTitle = t;
      } catch {
        decryptedTitle = null;
      }
    }

    pageStatus = "ready";
  }

  async function handlePasswordSubmit() {
    if (!transferId || isVerifyingPassword) return;

    passwordError = null;
    isVerifyingPassword = true;

    try {
      // The link's own salt wins; a link rebuilt from the dashboard has
      // none and uses the server's copy. No salt at all means an older
      // transfer, whose server check still expects the typed password.
      const protectedFragment =
        rawFragment && isProtectedFragment(rawFragment) ? rawFragment : null;
      const salt = protectedFragment
        ? saltFromFragment(protectedFragment)
        : (transfer?.passwordSalt ?? null);
      const derived = salt ? await deriveTransferPassword(password, salt) : null;

      const meta = await api.verifyTransferPassword(
        transferId,
        derived ? derived.verifier : password,
      );
      transfer = meta;
      accessToken = meta.accessToken ?? null;

      let cryptoKey: CryptoKey;
      if (protectedFragment && derived) {
        try {
          cryptoKey = await unwrapTransferKey(protectedFragment, derived.wrappingKey);
        } catch {
          passwordError = t.wrongPassword;
          return;
        }
      } else if (rawFragment && isWrappedKey(rawFragment)) {
        try {
          cryptoKey = await unwrapKey(rawFragment, password);
        } catch {
          passwordError = t.wrongPassword;
          return;
        }
      } else if (key) {
        cryptoKey = key;
      } else {
        passwordError = t.missingKeyShort;
        return;
      }

      key = cryptoKey;
      await decryptAndShowFiles(meta, cryptoKey);
    } catch (err) {
      passwordError =
        err instanceof Error ? err.message : t.wrongPassword;
    } finally {
      isVerifyingPassword = false;
    }
  }

  // ── adding files to a transfer that takes them ──
  let canAdd = $state(false);
  let rawKey = $state<Uint8Array | null>(null);
  let adding = $state<{ name: string; size: number; percent: number }[]>([]);
  let addError = $state<string | null>(null);
  let addDragging = $state(false);

  function fragmentBytes(fragment: string): Uint8Array | null {
    try {
      const b64 = fragment.replace(/-/g, "+").replace(/_/g, "/");
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      return bytes.length === 32 ? bytes : null;
    } catch {
      return null;
    }
  }

  async function addFiles(list: FileList | File[] | null | undefined) {
    const picked = [...(list ?? [])];
    if (picked.length === 0 || !transferId || !rawKey || adding.length > 0) return;
    addError = null;
    adding = picked.map((f) => ({ name: f.name, size: f.size, percent: 0 }));
    try {
      const done = await sendAddition({
        transferId,
        rawKey,
        files: picked,
        accessToken: accessToken ?? undefined,
        onProgress: (i, percent) => {
          if (adding[i]) adding[i].percent = percent;
        },
      });
      files = [
        ...files,
        ...done.map((f) => ({ ...f, status: "idle" as const, progress: 0, added: true })),
      ];
    } catch (err) {
      addError =
        err instanceof AddRefused
          ? err.reason === "too_large"
            ? t.addTooLarge(err.fileName)
            : `"${err.fileName}": ${err.detail}`
          : err instanceof Error && err.message
            ? err.message
            : t.addFailed;
    } finally {
      adding = [];
    }
  }

  function friendlyDownloadError(error: unknown): string {
    const raw = error instanceof Error ? error.message.toLowerCase() : "";
    if (error instanceof StreamInterruptedError) {
      return t.interrupted;
    }
    if (/network|connection|lost|fetch|load failed/.test(raw)) {
      return t.dropped;
    }
    return t.failed;
  }

  // Each URL request spends one of the transfer's downloads for that
  // file, so a retry reuses the URL it already has while it is valid.
  const downloadUrls = new Map<string, { url: string; expiresAt: number }>();
  const URL_REUSE_MARGIN_MS = 10 * 60 * 1000;

  async function downloadUrlFor(fileId: string): Promise<string> {
    const cached = downloadUrls.get(fileId);
    if (cached && cached.expiresAt - Date.now() > URL_REUSE_MARGIN_MS) return cached.url;
    const fresh = await api.getDownloadUrl(fileId, accessToken ?? undefined);
    downloadUrls.set(fileId, {
      url: fresh.downloadUrl,
      expiresAt: new Date(fresh.expiresAt).getTime(),
    });
    return fresh.downloadUrl;
  }

  // ── looking at pictures, short films and PDFs without saving them ──
  let viewer = $state<Lightbox | null>(null);
  let views = $state<Record<string, { url?: string; data?: Blob; loading?: boolean; progress?: number; failed?: boolean }>>({});
  const blobs = new Map<string, Blob>();
  const viewable = $derived(files.filter((f) => viewKind(f.name, f.mimeType, f.size) !== null));
  const viewItems = $derived<ViewItem[]>(
    viewable.map((f) => {
      const kind = viewKind(f.name, f.mimeType, f.size)!;
      return {
        id: f.id,
        name: f.name,
        meta: formatSize(f.size),
        ext: f.name.includes(".") ? f.name.split(".").pop()!.slice(0, 4) : "",
        kind: kind.kind,
        thumb: thumbs[f.id],
        ...views[f.id],
      };
    }),
  );
  const viewLabels = $derived({
    save: t.viewSave,
    close: t.viewClose,
    previous: t.viewPrevious,
    next: t.viewNext,
    show: t.viewShow,
    notLoaded: t.viewNotLoaded,
    failed: t.viewFailed,
    of: t.viewOf,
    player: { play: t.viewPlay, pause: t.viewPause, mute: t.viewMute, unmute: t.viewUnmute, full: t.viewFull, seek: t.viewSeek },
    pdf: { page: t.viewPage, zoomIn: t.viewZoomIn, zoomOut: t.viewZoomOut },
  });

  // Previews the sender's browser stored: fetched once, unlocked here.
  // They count as no download.
  let thumbs = $state<Record<string, string>>({});
  const hasThumbs = $derived(Object.keys(thumbs).length > 0);
  let mode = $state<"list" | "squares">("list");
  async function loadThumbs(id: string, cryptoKey: CryptoKey) {
    try {
      const { thumbs: links } = await api.getThumbs(id, accessToken ?? undefined);
      await Promise.all(
        links.map(async (link) => {
          try {
            const res = await fetch(link.url);
            if (!res.ok) return;
            const picture = await openThumb(new Uint8Array(await res.arrayBuffer()), cryptoKey);
            thumbs[link.fileId] = URL.createObjectURL(picture);
          } catch {
            // A preview that does not open is left out.
          }
        }),
      );
    } catch {
      // An older server, or none stored: the list is shown as before.
    }
  }

  // Switching between list and squares: each file's mark moves from where
  // it was to where it is now, and the sheet grows with it.
  let col = $state<HTMLElement | null>(null);
  let area = $state<HTMLElement | null>(null);
  let was: { width: number; height: number; marks: Map<string, DOMRect> } | null = null;
  const MOVE = "cubic-bezier(0.3, 0.7, 0, 1)";
  $effect.pre(() => {
    void mode;
    if (!col || !area) return;
    const marks = new Map<string, DOMRect>();
    for (const el of area.querySelectorAll<HTMLElement>("[data-view]")) {
      const r = el.getBoundingClientRect();
      // The list stays in the page, hidden, while the squares show.
      if (r.width) marks.set(el.dataset.view!, r);
    }
    was = { width: col.getBoundingClientRect().width, height: area.getBoundingClientRect().height, marks };
  });
  $effect(() => {
    const squares = mode === "squares";
    untrack(() => {
      const from = was;
      was = null;
      if (!from || !col || !area || from.marks.size === 0) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      for (const el of [col, area]) for (const a of el.getAnimations()) a.cancel();
      const opts = { duration: 440, easing: MOVE };
      const width = col.getBoundingClientRect().width;
      const height = area.getBoundingClientRect().height;
      col.animate([{ width: `${from.width}px` }, { width: `${width}px` }], opts);
      area.animate([{ height: `${from.height}px` }, { height: `${height}px` }], opts);
      // Measured now, with the sheet back at the width it starts from.
      let n = 0;
      for (const el of area.querySelectorAll<HTMLElement>("[data-view]")) {
        const a = from.marks.get(el.dataset.view!);
        if (!a) continue;
        const b = el.getBoundingClientRect();
        if (!b.width) continue;
        const s = a.width / b.width;
        el.animate(
          [
            {
              transformOrigin: "0 0",
              transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${s})`,
              borderRadius: `${(squares ? 6 : 14) / s}px`,
            },
            { transformOrigin: "0 0", transform: "none", borderRadius: `${squares ? 14 : 6}px` },
          ],
          { ...opts, delay: Math.min(n++, 12) * 14, fill: "backwards" },
        );
      }
    });
  });

  // Fetching a file to look at it spends a download, the same as saving it.
  async function loadView(at: number) {
    const file = viewable[at];
    const kind = file && viewKind(file.name, file.mimeType, file.size);
    if (!file || !kind || !key || views[file.id]?.url || views[file.id]?.loading) return;
    views[file.id] = { loading: true, progress: 0 };
    try {
      const url = await downloadUrlFor(file.id);
      const plain = await downloadAndDecrypt(url, file.fileIv, key, (p) => {
        views[file.id] = { loading: true, progress: p.percent / 100 };
      });
      // Typed by us, never by the sender, so nothing is shown as a page.
      const blob = new Blob([plain], { type: kind.type });
      blobs.set(file.id, blob);
      views[file.id] = { url: URL.createObjectURL(blob), data: blob };
    } catch {
      views[file.id] = { failed: true };
    }
  }
  function openView(file: DecryptedFileInfo) {
    const at = viewable.findIndex((f) => f.id === file.id);
    if (at < 0) return;
    void viewer?.open(at);
    void loadView(at);
  }
  function saveView(at: number) {
    const file = viewable[at];
    const index = files.findIndex((f) => f.id === file?.id);
    if (index < 0) return;
    const blob = blobs.get(file.id);
    if (!blob) return void downloadFile(index);
    saveBlob(blob, file.name);
    files[index].status = "complete";
    files[index].progress = 100;
  }
  function saveBlob(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  onMount(() => () => {
    for (const v of Object.values(views)) if (v.url) URL.revokeObjectURL(v.url);
    for (const url of Object.values(thumbs)) URL.revokeObjectURL(url);
  });

  async function downloadFile(index: number) {
    const file = files[index];
    if (!key || file.status === "downloading") return;
    // Already unlocked for viewing: no second fetch.
    const seen = blobs.get(file.id);
    if (seen) {
      saveBlob(seen, file.name);
      files[index].status = "complete";
      files[index].progress = 100;
      return;
    }

    downloadSpeed = null;
    downloadEta = null;
    lastSpeedTs = 0;

    try {
      files[index].status = "downloading";
      files[index].progress = 0;

      const downloadUrl = await downloadUrlFor(file.id);

      // Large files: stream straight to disk via the service worker so we never
      // buffer the whole file in memory (and Safari gets a native download). A
      // failure before any data was written (no/blocked worker, or a legacy
      // non-TSL1 object) falls through to the buffered path below. One that
      // interrupts a download already under way does not: a partial file is on
      // disk and buffering a file this size can exhaust memory.
      if (canStreamToDisk() && file.size >= STREAM_THRESHOLD) {
        try {
          await streamingDownloadToDisk({
            downloadUrl,
            key,
            ciphertextSize: file.size,
            filename: file.name,
            mimeType: file.mimeType,
            onProgress: (frac) => {
              files[index].progress = Math.round(frac * 100);
            },
          });
          files[index].status = "complete";
          files[index].progress = 100;
          return;
        } catch (err) {
          if (err instanceof StreamInterruptedError) throw err;
          console.warn("[download] streaming failed; falling back to buffered:", err);
          files[index].progress = 0;
        }
      }

      const decryptedBlob = await downloadAndDecrypt(
        downloadUrl,
        file.fileIv,
        key,
        (p) => {
          files[index].progress = p.percent;
          // Throttle the displayed speed/ETA to ~1s so it reads steadily.
          const now = performance.now();
          if (p.percent >= 100 || now - lastSpeedTs > 1000) {
            downloadSpeed = p.bytesPerSecond;
            downloadEta = p.etaSeconds;
            lastSpeedTs = now;
          }
        },
      );

      saveBlob(decryptedBlob, file.name);

      files[index].status = "complete";
      files[index].progress = 100;
    } catch (err) {
      files[index].status = "error";
      files[index].error = friendlyDownloadError(err);
    }
  }

  async function downloadAllFiles() {
    if (!key || downloadAllInProgress) return;
    downloadAllInProgress = true;
    try {
      for (let i = 0; i < files.length; i++) {
        if (files[i].status !== "complete") {
          await downloadFile(i);
        }
      }
    } finally {
      downloadAllInProgress = false;
    }
  }

  const allComplete = $derived(
    files.length > 0 && files.every((f) => f.status === "complete")
  );
  const anyDownloading = $derived(
    files.some((f) => f.status === "downloading")
  );
  const downloadingIndex = $derived(
    files.findIndex((f) => f.status === "downloading"),
  );
  const overallDownloadProgress = $derived.by(() => {
    if (files.length === 0) return 0;
    const totalBytes = files.reduce((s, f) => s + f.size, 0);
    if (totalBytes === 0) {
      return files.reduce((s, f) => s + f.progress, 0) / files.length;
    }
    return files.reduce((s, f) => s + f.progress * f.size, 0) / totalBytes;
  });
  const isSingleFile = $derived(files.length === 1);
  const fileCountTitle = $derived(t.received(files.length));
  const downloadAllLabel = $derived(
    isSingleFile && files[0] ? t.downloadOne(files[0].name) : t.downloadAll(files.length),
  );

  const pageH1 = $derived(
    pageStatus === "ready" && decryptedTitle
      ? decryptedTitle
      : t.encryptedTitle
  );
  const pageTagline = $derived(
    pageStatus === "ready" && decryptedTitle
      ? t.sawNothing
      : t.seeNothing
  );
  const totalSize = $derived(files.reduce((sum, f) => sum + f.size, 0));
  const v3Mood = $derived.by(() => {
    if (pageStatus === "password_required" || pageStatus === "loading") return "shut" as const;
    if (pageStatus === "error") return errorTitle === t.expiredTitle || errorMessage === t.gone ? ("gone" as const) : ("trouble" as const);
    if (anyDownloading) return "sending" as const;
    return allComplete ? ("sent" as const) : ("idle" as const);
  });
  const v3Title = $derived.by(() => {
    if (pageStatus === "loading") return t.loading;
    if (pageStatus === "password_required") return t.v3HasPassword;
    if (pageStatus === "error") return errorTitle;
    if (anyDownloading) return t.v3Downloading(files.length);
    if (allComplete) return t.v3SavedTitle(files.length);
    return decryptedTitle ?? t.v3FilesFor(files.length);
  });
  const v3Sub = $derived.by(() => {
    if (pageStatus === "password_required") return t.passwordHint;
    if (pageStatus !== "ready") return undefined;
    if (anyDownloading && downloadSpeed)
      return downloadEta ? t.v3SpeedLeft(formatSpeed(downloadSpeed), formatEta(downloadEta)) : formatSpeed(downloadSpeed);
    return decryptedTitle && !allComplete ? `${t.v3FilesFor(files.length)}, ${formatSize(totalSize)}` : formatSize(totalSize);
  });
  function v3Row(f: DecryptedFileInfo) {
    const size = formatSize(f.size);
    if (f.status === "complete") return { state: "sent" as const, mark: t.v3Saved, meta: size };
    if (f.status === "downloading") return { state: "sending" as const, mark: `${Math.floor(f.progress)}%`, meta: size };
    if (f.status === "error") return { state: "stopped" as const, mark: "", meta: f.error ?? t.failed };
    return { state: "ready" as const, mark: "", meta: f.added ? t.addedMeta(size) : size };
  }
  function downloadAgain() {
    files.forEach((f) => {
      f.status = "idle";
      f.progress = 0;
    });
    void downloadAllFiles();
  }
</script>

<Seo title={t.seoTitle} robots="noindex" />

<Lightbox
  bind:this={viewer}
  items={viewItems}
  labels={viewLabels}
  onwant={loadView}
  onsave={saveView}
  origin={(i) =>
    [...document.querySelectorAll(`[data-view="${viewable[i]?.id}"]`)].map((el) => el.getBoundingClientRect()).find((r) => r.width > 0)}
/>

<div class="v3dl">
    <main>
      <div class="col" class:wide={mode === "squares" && hasThumbs} bind:this={col}>
        <V3Sheet mood={v3Mood} title={v3Title} sub={v3Sub}>
          {#snippet big()}
            {#if anyDownloading}{Math.floor(overallDownloadProgress)}<small>%</small>{:else if allComplete}{t.v3Done}{/if}
          {/snippet}

          {#if pageStatus === "password_required"}
            <form
              class="gate"
              transition:unfold
              onsubmit={(e) => {
                e.preventDefault();
                handlePasswordSubmit();
              }}
            >
              <V3Field
                label={t.password}
                hideLabel
                type="password"
                placeholder={t.passwordPlaceholder}
                bind:value={password}
                disabled={isVerifyingPassword}
                error={passwordError ?? undefined}
              />
              <V3Button kind="primary" type="submit" working={isVerifyingPassword} disabled={!password}>
                {isVerifyingPassword ? t.verifying : t.v3Open}
              </V3Button>
            </form>
          {:else if pageStatus === "error"}
            <p class="words" transition:unfold>{errorMessage}</p>
          {:else if pageStatus === "ready"}
            {#if anyDownloading}
              <div transition:unfold><V3ProgressLine value={overallDownloadProgress / 100} thick label={v3Title} /></div>
            {/if}
            {#if viewable.length > 0}
              <div class="modes" transition:unfold>
                <p class="hint">{t.viewHint}</p>
                {#if hasThumbs}
                  <V3Segmented
                    label={t.viewMode}
                    size="sm"
                    bind:value={mode}
                    options={[
                      { value: "list", label: t.viewList },
                      { value: "squares", label: t.viewSquares },
                    ]}
                  />
                {/if}
              </div>
            {/if}
            <div class="area" bind:this={area}>
              {#if mode === "squares" && hasThumbs}
                <ul class="tiles">
                  {#each files as file, index (file.id)}
                    {@const row = v3Row(file)}
                    {@const kind = viewKind(file.name, file.mimeType, file.size)}
                    {@const ext = file.name.includes(".") ? file.name.split(".").pop()!.slice(0, 4) : ""}
                    <li>
                      {#if kind}
                        <button type="button" class="tile" class:paper={kind.kind === "pdf"} data-view={file.id} aria-label={t.viewFile(file.name)} onclick={() => openView(file)}>
                          {#if thumbs[file.id]}<img src={thumbs[file.id]} alt="" />{:else}<span class="ext">{ext}</span>{/if}
                          {#if kind.kind === "vid"}<i class="play" aria-hidden="true"><i></i></i>{/if}
                        </button>
                      {:else}
                        <div class="tile" data-view={file.id}>
                          {#if thumbs[file.id]}<img src={thumbs[file.id]} alt="" />{:else}<span class="ext">{ext}</span>{/if}
                        </div>
                      {/if}
                      <div class="under-tile">
                        <span class="who">
                          <b>{file.name}</b>
                          <small class={row.state}>{row.mark ? `${row.meta} · ${row.mark}` : row.meta}</small>
                        </span>
                        {#if file.status === "idle" || file.status === "error"}
                          <V3Button kind="plain" size="sm" icon aria-label={t.v3DownloadFile(file.name)} disabled={anyDownloading} onclick={() => downloadFile(index)}>
                            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5v8m0 0L4.5 7M8 10.5 11.5 7M3 13.5h10" /></svg>
                          </V3Button>
                        {/if}
                      </div>
                    </li>
                  {/each}
                </ul>
              {/if}
              <!-- Kept while the squares show, so its rows do not fold away and back. -->
              <div class:away={mode === "squares" && hasThumbs}>
                <V3FileGroup>
                  {#each files as file, index (file.id)}
                    {@const row = v3Row(file)}
                    {@const canView = viewKind(file.name, file.mimeType, file.size) !== null}
                    <V3FileRow
                      name={file.name}
                      meta={row.meta}
                      state={row.state}
                      mark={row.mark}
                      progress={file.progress / 100}
                      onview={canView ? () => openView(file) : undefined}
                      viewLabel={t.viewFile(file.name)}
                      viewId={file.id}
                      thumb={thumbs[file.id]}
                    >
                      {#snippet action()}
                        {#if file.status === "idle" || file.status === "error"}
                          <V3Button kind="plain" size="sm" icon aria-label={t.v3DownloadFile(file.name)} disabled={anyDownloading} onclick={() => downloadFile(index)}>
                            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5v8m0 0L4.5 7M8 10.5 11.5 7M3 13.5h10" /></svg>
                          </V3Button>
                        {/if}
                      {/snippet}
                    </V3FileRow>
                  {/each}
                </V3FileGroup>
              </div>
            </div>
            {#if canAdd && rawKey}
              <div class="add">
                {#if adding.length > 0}
                  <V3FileGroup>
                    {#each adding as up (up.name)}
                      <V3FileRow name={up.name} meta={formatSize(up.size)} state="sending" mark={`${Math.floor(up.percent)}%`} progress={up.percent / 100} />
                    {/each}
                  </V3FileGroup>
                {:else}
                  <label
                    class="drop"
                    class:over={addDragging}
                    ondragover={(e) => {
                      e.preventDefault();
                      addDragging = true;
                    }}
                    ondragleave={() => (addDragging = false)}
                    ondrop={(e) => {
                      e.preventDefault();
                      addDragging = false;
                      void addFiles(e.dataTransfer?.files);
                    }}
                  >
                    <input
                      type="file"
                      multiple
                      class="sr-only"
                      onchange={(e) => {
                        void addFiles(e.currentTarget.files);
                        e.currentTarget.value = "";
                      }}
                    />
                    {t.addHere}
                  </label>
                {/if}
                {#if addError}
                  <V3Notice kind="bad" title={t.addFailedTitle}>{addError}</V3Notice>
                {:else}
                  <V3Notice title={t.addSharedTitle}>{t.addShared}</V3Notice>
                {/if}
              </div>
            {/if}
            {#if allComplete}
              <div class="foot two" transition:unfold>
                <V3Button kind="secondary" size="lg" onclick={downloadAgain}>{t.v3Again}</V3Button>
                <V3Button kind="primary" size="lg" href={hrefFor("/", locale)}>{t.v3SendOwn}</V3Button>
              </div>
            {:else}
              <div class="foot" transition:unfold>
                <V3Button kind="primary" size="lg" wide working={downloadAllInProgress} disabled={anyDownloading && !downloadAllInProgress} onclick={downloadAllFiles}>
                  {downloadAllLabel}
                </V3Button>
                <span class="cap">{anyDownloading ? t.v3KeepTab : t.v3Unlocked}</span>
              </div>
            {/if}
          {/if}
        </V3Sheet>
        <p class="under">{t.v3Under} <a href={hrefFor("/security", locale)}>{t.v3How}</a></p>
      </div>
    </main>
</div>

<style>
  .add {
    display: grid;
    gap: 10px;
    margin-top: 12px;
  }
  .drop {
    display: grid;
    place-items: center;
    min-height: 46px;
    border: 1px dashed var(--t-hair-2);
    border-radius: 9px;
    font-size: 13px;
    color: var(--t-ink-2);
    cursor: pointer;
    transition:
      border-color 0.15s,
      color 0.15s,
      background-color 0.15s;
  }
  @media (hover: hover) {
    .drop:hover {
      color: var(--t-ink);
      border-color: var(--t-ink-3);
    }
  }
  .drop.over {
    color: var(--t-ink);
    border-color: var(--t-blue);
    background: color-mix(in srgb, var(--t-blue) 6%, transparent);
  }
  .drop:focus-within {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }

  /* The v3 page. */
  .v3dl {
    background: var(--t-paper);
    color: var(--t-ink);
    font-size: 14px;
    line-height: 1.45;
  }
  .v3dl main {
    display: grid;
    align-content: center;
    justify-items: center;
    min-height: calc(100svh - var(--header-h, 4.25rem));
    padding: 1.5rem max(16px, env(safe-area-inset-left, 0px)) 4rem;
  }
  .v3dl .col {
    width: min(34rem, 100%);
    display: grid;
    gap: 1.25rem;
  }
  .v3dl .col.wide {
    width: min(48rem, 100%);
  }
  .area {
    min-height: 0;
  }
  .away {
    display: none;
  }
  .modes {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .hint {
    margin: 0;
    font-size: 13px;
    line-height: 1.4;
    color: var(--t-ink-2, var(--t-ink));
    text-align: left;
  }
  .tiles {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 14px 12px;
  }
  .tiles li {
    min-width: 0;
    display: grid;
    align-content: start;
    gap: 6px;
  }
  .tile {
    position: relative;
    display: grid;
    place-items: center;
    width: 100%;
    aspect-ratio: 1;
    overflow: hidden;
    border-radius: 14px;
    background: var(--t-sink);
    will-change: transform;
  }
  .tile img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 400ms var(--t-move);
  }
  /* A page is shown whole, lying on the tile. */
  .tile.paper img {
    inset: 9%;
    width: 82%;
    height: 82%;
    object-fit: contain;
    filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.16));
  }
  .tile .ext {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.02em;
    text-transform: uppercase;
    color: var(--t-ink-2);
  }
  button.tile:focus-visible {
    outline: 2px solid var(--t-blue);
    outline-offset: 2px;
  }
  .tile .play {
    position: absolute;
    display: grid;
    place-items: center;
    width: 38px;
    height: 38px;
    border-radius: 11px;
    background: var(--t-blue);
    transition: transform 200ms var(--t-move);
  }
  .tile .play i {
    margin-left: 3px;
    border-left: 11px solid #fff;
    border-top: 7px solid transparent;
    border-bottom: 7px solid transparent;
  }
  .under-tile {
    display: flex;
    align-items: start;
    gap: 4px;
    animation: tile-in 260ms 160ms ease-out both;
  }
  .under-tile .who {
    flex: 1;
    min-width: 0;
    display: grid;
  }
  .under-tile b {
    font-size: 13px;
    font-weight: 520;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .under-tile small {
    font-size: 12px;
    color: var(--t-ink-2);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .under-tile small.sent {
    color: var(--t-green);
  }
  .under-tile small.stopped {
    color: var(--t-red);
  }
  @keyframes tile-in {
    from {
      opacity: 0;
    }
  }
  @media (hover: hover) {
    button.tile:hover img {
      transform: scale(1.05);
    }
    button.tile:hover .play {
      transform: scale(1.08);
    }
  }
  @media (max-width: 760px) {
    .tiles {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
  @media (max-width: 480px) {
    .tiles {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .under-tile {
      animation: none;
    }
  }
  .v3dl .gate {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px;
    align-items: start;
  }
  .v3dl .words {
    font-size: 13.5px;
    color: var(--t-ink);
  }
  .v3dl .foot {
    display: grid;
    gap: 8px;
    justify-items: center;
    padding-top: 2px;
  }
  .v3dl .foot.two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    justify-items: stretch;
  }
  .v3dl .cap {
    font-size: 12px;
    color: var(--t-ink-2);
  }
  .v3dl .under {
    font-size: 13px;
    color: var(--t-ink-2);
    text-align: center;
  }
  .v3dl .under a {
    color: var(--t-ink);
  }
  @media (max-width: 420px) {
    .v3dl .foot.two {
      grid-template-columns: 1fr;
    }
  }
</style>
