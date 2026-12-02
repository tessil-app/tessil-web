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
      });
    }
    files = decryptedFiles;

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

  async function downloadFile(index: number) {
    const file = files[index];
    if (!key || file.status === "downloading") return;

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

      const url = URL.createObjectURL(decryptedBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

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

  // The header and page ground take the v3 paper colour while this page is open.
  $effect(() => {
    document.documentElement.classList.add("v3-page");
    return () => document.documentElement.classList.remove("v3-page");
  });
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
    return { state: "ready" as const, mark: "", meta: size };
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

<div class="v3dl">
    <main>
      <div class="col">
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
            <V3FileGroup>
              {#each files as file, index (file.id)}
                {@const row = v3Row(file)}
                <V3FileRow name={file.name} meta={row.meta} state={row.state} mark={row.mark} progress={file.progress / 100}>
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
