// Which files the page can show without saving them, and as what.
// The type comes from this list, never from the sender. A picture is only
// ever shown in an <img>, where an SVG cannot run scripts, and a PDF is
// drawn on a canvas by our own reader, never handed to the browser as a page.

const PICTURES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  svg: "image/svg+xml",
};
const FILMS: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
};

const PAPERS: Record<string, string> = {
  pdf: "application/pdf",
};
const SOUNDS: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  wav: "audio/wav",
  ogg: "audio/ogg",
  oga: "audio/ogg",
  opus: "audio/ogg",
  flac: "audio/flac",
};
// Shown as plain text whatever is in them. No .html: one rule fewer to get wrong.
const TEXTS = ["txt", "md", "csv", "tsv", "json", "log", "xml", "yml", "yaml", "ini", "srt"];

export const PICTURE_LIMIT = 25 * 1024 * 1024;
// Below the size at which a download streams to disk instead of memory.
export const FILM_LIMIT = 50 * 1024 * 1024;
export const PDF_LIMIT = FILM_LIMIT;
export const SOUND_LIMIT = FILM_LIMIT;
// More than this is slow to lay out as one page of text.
export const TEXT_LIMIT = 2 * 1024 * 1024;

export interface ViewKind {
  kind: "img" | "vid" | "pdf" | "snd" | "txt";
  type: string;
}

/** What a file can be shown as, by its ending, whatever its size. */
export function mediaKind(name: string): ViewKind | null {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  if (PICTURES[ext]) return { kind: "img", type: PICTURES[ext] };
  if (FILMS[ext]) return { kind: "vid", type: FILMS[ext] };
  if (PAPERS[ext]) return { kind: "pdf", type: PAPERS[ext] };
  if (SOUNDS[ext]) return { kind: "snd", type: SOUNDS[ext] };
  if (TEXTS.includes(ext)) return { kind: "txt", type: "text/plain" };
  return null;
}

/** As mediaKind, but only what is small enough to show without saving. */
export function viewKind(name: string, mimeType: string | null, size: number): ViewKind | null {
  const kind = mediaKind(name);
  if (!kind) return null;
  const limit = { img: PICTURE_LIMIT + 1, vid: FILM_LIMIT, pdf: PDF_LIMIT, snd: SOUND_LIMIT, txt: TEXT_LIMIT }[kind.kind];
  return size < limit ? kind : null;
}
