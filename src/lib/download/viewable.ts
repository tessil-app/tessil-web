// Which files the page can show without saving them, and as what.
// The type comes from this list, never from the sender, and a picture is
// only ever shown in an <img>, where an SVG cannot run scripts.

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

export const PICTURE_LIMIT = 25 * 1024 * 1024;
// Below the size at which a download streams to disk instead of memory.
export const FILM_LIMIT = 50 * 1024 * 1024;

export interface ViewKind {
  kind: "img" | "vid";
  type: string;
}

/** A picture or film by its ending, whatever its size. */
export function mediaKind(name: string): ViewKind | null {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  if (PICTURES[ext]) return { kind: "img", type: PICTURES[ext] };
  if (FILMS[ext]) return { kind: "vid", type: FILMS[ext] };
  return null;
}

/** As mediaKind, but only what is small enough to show without saving. */
export function viewKind(name: string, mimeType: string | null, size: number): ViewKind | null {
  const kind = mediaKind(name);
  if (!kind) return null;
  return size < (kind.kind === "img" ? PICTURE_LIMIT + 1 : FILM_LIMIT) ? kind : null;
}
