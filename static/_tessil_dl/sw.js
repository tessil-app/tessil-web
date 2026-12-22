// Tessil streaming-download Service Worker (generic, no crypto).
//
// The page decrypts client-side and feeds plaintext chunks over a MessagePort;
// this worker exposes them as a streaming attachment Response so the browser
// writes the file straight to disk with bounded memory (and works on Safari).
// It holds no keys and does no caching.
//
// Scope is "/_tessil_dl/" (the directory this file lives in), so it can never
// intercept or cache the app's pages or assets.
//
// See docs/audit/32-streaming-download-service-worker.md.

const downloads = new Map(); // id -> { stream, meta }

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "init") return;
  const port = event.ports && event.ports[0];
  if (!port) return;

  let controller;
  const stream = new ReadableStream({
    start(c) {
      controller = c;
    },
    cancel() {
      downloads.delete(data.id);
      // Stopped by the browser: cancelled by the user, or the disk is full.
      port.postMessage({ type: "cancelled" });
    },
  });

  downloads.set(data.id, {
    stream,
    port,
    meta: { filename: data.filename, mimeType: data.mimeType, size: data.size },
  });

  port.onmessage = (ev) => {
    const msg = ev.data;
    if (!msg) return;
    try {
      if (msg.type === "chunk") {
        controller.enqueue(new Uint8Array(msg.chunk));
      } else if (msg.type === "end") {
        controller.close();
      } else if (msg.type === "abort") {
        controller.error(new Error("aborted"));
        downloads.delete(data.id);
      }
    } catch (_e) {
      // Controller already closed or errored (e.g. the download was cancelled
      // by the browser). Nothing to do.
    }
  };

  port.postMessage({ type: "ack" });
});

// A header takes no character above U+00FF, so the plain name is reduced to
// ASCII. Browsers use the encoded one, which holds the real name.
function downloadHeaders(meta) {
  const name = meta.filename || "download";
  const whole = name.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "_");
  const type = meta.mimeType || "";
  const headers = new Headers({
    "Content-Type": /^[\w.+-]+\/[\w.+-]+$/.test(type) ? type : "application/octet-stream",
    "Content-Disposition":
      'attachment; filename="' +
      whole.replace(/[^\x20-\x7e]|["\\]/g, "_") +
      "\"; filename*=UTF-8''" +
      encodeURIComponent(whole).replace(/['()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase()),
    "Cache-Control": "no-store",
  });
  if (typeof meta.size === "number" && meta.size >= 0) {
    headers.set("Content-Length", String(meta.size));
  }
  return headers;
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  const match = url.pathname.match(/^\/_tessil_dl\/([^/]+)$/);
  if (!match) return; // pass-through
  const id = match[1];
  if (id === "sw.js") return; // never intercept the worker file itself

  const entry = downloads.get(id);
  if (!entry) {
    event.respondWith(new Response("Not found", { status: 404 }));
    return;
  }
  downloads.delete(id); // one-shot

  const response = new Response(entry.stream, { headers: downloadHeaders(entry.meta) });

  // Tell the page the download genuinely started, so it can distinguish a real
  // start from a blocked/failed trigger and only then feed the stream. Said
  // last: when anything above fails, the page falls back to its other way.
  try {
    entry.port.postMessage({ type: "started" });
  } catch (_e) {
    /* port closed */
  }
  event.respondWith(response);
});
