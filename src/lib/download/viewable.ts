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

export const PICTURE_LIMIT = 25 * 1024 * 1024;
// Below the size at which a download streams to disk instead of memory.
export const FILM_LIMIT = 50 * 1024 * 1024;
export const PDF_LIMIT = FILM_LIMIT;

export interface ViewKind {
  kind: "img" | "vid" | "pdf";
  type: string;
}

/** A picture, film or PDF by its ending, whatever its size. */
export function mediaKind(name: string): ViewKind | null {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  if (PICTURES[ext]) return { kind: "img", type: PICTURES[ext] };
  if (FILMS[ext]) return { kind: "vid", type: FILMS[ext] };
  if (PAPERS[ext]) return { kind: "pdf", type: PAPERS[ext] };
  return null;
}

/** As mediaKind, but only what is small enough to show without saving. */
export function viewKind(name: string, mimeType: string | null, size: number): ViewKind | null {
  const kind = mediaKind(name);
  if (!kind) return null;
  const limit = kind.kind === "img" ? PICTURE_LIMIT + 1 : kind.kind === "vid" ? FILM_LIMIT : PDF_LIMIT;
  return size < limit ? kind : null;
}
