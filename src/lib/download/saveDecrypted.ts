// Fetches one encrypted file, decrypts it in the browser and saves it.
// Large files stream to disk through the service worker; the rest are
// buffered. Mirrors what the download page does.

import { downloadAndDecrypt } from "$lib/crypto/decrypt";
import { canStreamToDisk, streamingDownloadToDisk, StreamInterruptedError } from "./streamDownload";

const STREAM_THRESHOLD = 50 * 1024 * 1024;

export async function saveDecrypted(opts: {
  downloadUrl: string;
  key: CryptoKey;
  /** Size as stored. */
  size: number;
  name: string;
  mimeType: string | null;
  fileIv: string;
  /** 0 to 1. */
  onProgress?: (fraction: number) => void;
}): Promise<void> {
  if (canStreamToDisk() && opts.size >= STREAM_THRESHOLD) {
    try {
      await streamingDownloadToDisk({
        downloadUrl: opts.downloadUrl,
        key: opts.key,
        ciphertextSize: opts.size,
        filename: opts.name,
        mimeType: opts.mimeType,
        onProgress: opts.onProgress,
      });
      return;
    } catch (err) {
      // A partial file is on disk already; buffering this much could exhaust memory.
      if (err instanceof StreamInterruptedError) throw err;
      opts.onProgress?.(0);
    }
  }
  const blob = await downloadAndDecrypt(opts.downloadUrl, opts.fileIv, opts.key, (p) =>
    opts.onProgress?.(p.percent / 100),
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = opts.name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
