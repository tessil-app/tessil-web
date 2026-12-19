// Previews: a small picture of a file, made in the sender's browser and
// encrypted under the transfer's key before it leaves. The server stores
// ciphertext beside the file and cannot tell what it shows.

import { mediaKind, PDF_LIMIT } from "$lib/download/viewable";

export const THUMB_SIDE = 480;
/** What the server takes, encrypted. */
export const THUMB_MAX_BYTES = 64 * 1024;
// Sealed sizes come in steps, so the size says little about the picture.
const STEP = 4096;
const IV_BYTES = 12;
const TAG_BYTES = 16;
const MAX_PLAIN = Math.floor((THUMB_MAX_BYTES - IV_BYTES - TAG_BYTES) / STEP) * STEP;
/** A larger picture is not decoded just to make a preview. */
const PICTURE_LIMIT = 60 * 1024 * 1024;

function once(target: EventTarget, name: string, fail = "error"): Promise<void> {
  return new Promise((resolve, reject) => {
    target.addEventListener(name, () => resolve(), { once: true });
    target.addEventListener(fail, () => reject(new Error(fail)), { once: true });
  });
}

type Drawable = { source: CanvasImageSource; width: number; height: number; done: () => void };

async function pictureOf(file: File, type: string): Promise<Drawable> {
  if (type !== "image/svg+xml" && "createImageBitmap" in globalThis) {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { source: bitmap, width: bitmap.width, height: bitmap.height, done: () => bitmap.close() };
  }
  // An SVG in an <img> cannot run scripts or load anything.
  const url = URL.createObjectURL(new Blob([file], { type }));
  const img = new Image();
  img.src = url;
  await once(img, "load");
  return { source: img, width: img.naturalWidth || THUMB_SIDE, height: img.naturalHeight || THUMB_SIDE, done: () => URL.revokeObjectURL(url) };
}

async function frameOf(file: File, type: string): Promise<Drawable> {
  const url = URL.createObjectURL(new Blob([file], { type }));
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  const done = () => {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  };
  try {
    await once(video, "loadeddata");
    // A little way in: the very first frame is often black.
    video.currentTime = Math.min(1, (video.duration || 0) / 3);
    await once(video, "seeked");
  } catch (err) {
    done();
    throw err;
  }
  return { source: video, width: video.videoWidth, height: video.videoHeight, done };
}

// The first page. The reader is only fetched when a PDF is sent.
async function pageOf(file: File): Promise<Drawable> {
  const { openPdf } = await import("$lib/pdf/reader");
  const doc = await openPdf(file);
  try {
    const size = await doc.size(1);
    const width = Math.round((THUMB_SIDE * 2 * size.width) / Math.max(size.width, size.height));
    const canvas = await doc.render(1, { width, ratio: 1 });
    return { source: canvas, width: canvas.width, height: canvas.height, done: () => void doc.close() };
  } catch (err) {
    void doc.close();
    throw err;
  }
}

/** A JPEG of at most THUMB_SIDE on its long side, or null when none can be made. */
export async function makeThumb(file: File): Promise<Blob | null> {
  const kind = mediaKind(file.name);
  if (!kind || typeof document === "undefined") return null;
  // Sound and text have nothing to show.
  if (kind.kind !== "img" && kind.kind !== "vid" && kind.kind !== "pdf") return null;
  if (kind.kind === "img" && file.size > PICTURE_LIMIT) return null;
  if (kind.kind === "pdf" && file.size >= PDF_LIMIT) return null;
  let drawn: Drawable | null = null;
  try {
    drawn = kind.kind === "img" ? await pictureOf(file, kind.type) : kind.kind === "vid" ? await frameOf(file, kind.type) : await pageOf(file);
    if (!drawn.width || !drawn.height) return null;
    for (const [side, quality] of [
      [THUMB_SIDE, 0.72],
      [THUMB_SIDE, 0.5],
      [320, 0.5],
    ] as const) {
      const scale = Math.min(1, side / Math.max(drawn.width, drawn.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(drawn.width * scale));
      canvas.height = Math.max(1, Math.round(drawn.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      // JPEG has no see-through, so see-through pictures sit on white.
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(drawn.source, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
      if (blob && blob.size + 4 <= MAX_PLAIN) return blob;
    }
    return null;
  } catch {
    return null;
  } finally {
    drawn?.done();
  }
}

/** IV, then AES-GCM over: length (4 bytes), the picture, zeros up to the next step. */
export async function sealThumb(picture: Blob | Uint8Array, key: CryptoKey): Promise<Uint8Array> {
  const bytes = picture instanceof Uint8Array ? picture : new Uint8Array(await picture.arrayBuffer());
  const padded = Math.ceil((bytes.length + 4) / STEP) * STEP;
  if (padded > MAX_PLAIN) throw new Error("preview too large");
  const plain = new Uint8Array(padded);
  new DataView(plain.buffer).setUint32(0, bytes.length);
  plain.set(bytes, 4);
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
  const out = new Uint8Array(IV_BYTES + sealed.length);
  out.set(iv);
  out.set(sealed, IV_BYTES);
  return out;
}

export async function openThumb(sealed: Uint8Array, key: CryptoKey): Promise<Blob> {
  if (sealed.length > THUMB_MAX_BYTES || sealed.length <= IV_BYTES + TAG_BYTES) throw new Error("not a preview");
  const plain = new Uint8Array(
    await crypto.subtle.decrypt({ name: "AES-GCM", iv: sealed.slice(0, IV_BYTES) }, key, sealed.slice(IV_BYTES)),
  );
  const length = new DataView(plain.buffer).getUint32(0);
  if (length > plain.length - 4) throw new Error("not a preview");
  // Always shown as a JPEG in an <img>, whatever the bytes are.
  return new Blob([plain.slice(4, 4 + length)], { type: "image/jpeg" });
}

interface ThumbApi {
  initThumb(data: { transferId: string; fileId: string; size: number }): Promise<{ partUrls: { partNumber: number; url: string }[] }>;
  completeThumb(data: { transferId: string; fileId: string; parts: { partNumber: number; etag: string }[] }): Promise<unknown>;
}

/**
 * Makes, seals and stores a file's preview. Never throws and never takes
 * long: a transfer is whole without it, and an older server has no such route.
 */
export async function sendThumb(
  api: ThumbApi,
  opts: { transferId: string; fileId: string; file: File; key: CryptoKey; signal?: AbortSignal },
): Promise<boolean> {
  const work = (async () => {
    const picture = await makeThumb(opts.file);
    if (!picture || opts.signal?.aborted) return false;
    const sealed = await sealThumb(picture, opts.key);
    const init = await api.initThumb({ transferId: opts.transferId, fileId: opts.fileId, size: sealed.length });
    const part = init.partUrls[0];
    if (!part) return false;
    const put = await fetch(part.url, { method: "PUT", body: sealed as BodyInit, signal: opts.signal });
    const etag = put.headers.get("ETag");
    if (!put.ok || !etag) return false;
    await api.completeThumb({ transferId: opts.transferId, fileId: opts.fileId, parts: [{ partNumber: part.partNumber, etag }] });
    return true;
  })().catch(() => false);
  const giveUp = new Promise<boolean>((r) => setTimeout(() => r(false), 10_000));
  return Promise.race([work, giveUp]);
}
