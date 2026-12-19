// A transfer that people with the link can add files to. See ADR-0018.

const encoder = new TextEncoder();
const TOKEN_CONTEXT = "tessil/transfer/add-token/v1";

function base64Url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Shown to the server when adding files, to prove the caller holds the
 * link and not just the transfer's ID. Derived one-way from the transfer
 * key, so the server learning it does not reveal the key.
 */
export async function addTokenFor(transferKey: ArrayBuffer | Uint8Array): Promise<string> {
  const raw = transferKey instanceof Uint8Array ? new Uint8Array(transferKey) : new Uint8Array(transferKey);
  const master = await crypto.subtle.importKey("raw", raw, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: encoder.encode(TOKEN_CONTEXT) },
    master,
    256,
  );
  return base64Url(new Uint8Array(bits));
}

export interface AddedUpload {
  id: string;
  name: string;
  /** Size as stored, the same number the server lists. */
  size: number;
  mimeType: string | null;
  fileIv: string;
}

export class AddRefused extends Error {
  constructor(
    public readonly reason: "type" | "too_large",
    public readonly fileName: string,
    public readonly detail = "",
  ) {
    super(reason);
  }
}

/**
 * Adds files to a transfer the caller holds the link of, or owns. They are
 * encrypted with the transfer's own key, so everyone with the link can
 * open them. Nothing is kept when any file fails.
 */
export async function sendAddition(opts: {
  transferId: string;
  rawKey: Uint8Array;
  files: File[];
  /** From the password check, on a protected transfer. */
  accessToken?: string;
  /** The caller owns the transfer and is signed in. */
  own?: boolean;
  signal?: AbortSignal;
  onProgress?: (index: number, percent: number) => void;
}): Promise<AddedUpload[]> {
  const { api } = await import("$lib/api/client");
  const { encryptFilename } = await import("$lib/crypto/encrypt");
  const { encryptFileStream } = await import("$lib/crypto/streaming");
  const { checkFileType } = await import("$lib/upload/fileTypeCheck");
  const { uploadEncryptedStreamMultipart } = await import("$lib/upload/multipart");
  const { runFiles } = await import("$lib/upload/pool");
  const { sendThumb } = await import("$lib/media/thumb");

  for (const file of opts.files) {
    const blocked = await checkFileType(file);
    if (blocked) throw new AddRefused("type", file.name, blocked);
  }

  const key = await crypto.subtle.importKey("raw", new Uint8Array(opts.rawKey), { name: "AES-GCM", length: 256 }, false, [
    "encrypt",
    "decrypt",
  ]);
  const started = opts.own
    ? await api.startOwnAddition(opts.transferId)
    : await api.startAddition(opts.transferId, await addTokenFor(opts.rawKey), opts.accessToken);
  const tooLarge = opts.files.find((f) => f.size > started.maxFileSize);
  if (tooLarge) {
    api.abortTransfer(started.transferId).catch(() => {});
    throw new AddRefused("too_large", tooLarge.name);
  }

  const done: AddedUpload[] = new Array(opts.files.length);
  try {
    await runFiles(
      opts.files,
      (file) => file.size,
      async (file, i, signal) => {
        const { encryptedName, iv } = await encryptFilename(file.name, key);
        const encryptor = encryptFileStream(file, key);
        const init = await api.initMultipartUpload({
          transferId: started.transferId,
          contentType: file.type || "application/octet-stream",
          encryptedName,
          encryptedNameIv: iv,
          fileIv: encryptor.ivB64,
          size: encryptor.size,
        });
        const thumb = sendThumb(api, { transferId: started.transferId, fileId: init.fileId, file, key, signal });
        await uploadEncryptedStreamMultipart({
          uploadId: init.uploadId,
          fileId: init.fileId,
          transferId: started.transferId,
          r2Key: init.r2Key,
          source: encryptor.stream,
          partUrls: init.partUrls,
          signal,
          onProgress: (p) => opts.onProgress?.(i, p.percent),
        });
        await thumb;
        opts.onProgress?.(i, 100);
        done[i] = {
          id: init.fileId,
          name: file.name,
          size: encryptor.size,
          mimeType: file.type || "application/octet-stream",
          fileIv: encryptor.ivB64,
        };
      },
      opts.signal,
    );
    await api.completeTransfer(started.transferId);
  } catch (err) {
    api.abortTransfer(started.transferId).catch(() => {});
    throw err;
  }
  return done;
}
