// Reading PDFs in the browser. The only file that knows which library does
// it (pdf.js), loaded on first use. Nothing here fetches from another site,
// and scripts, forms and links inside a PDF are never run or followed.

import type { PDFDocumentProxy } from "pdfjs-dist";

export interface PdfSize {
  /** In points, as the page lies when shown. */
  width: number;
  height: number;
}
export interface PdfDoc {
  pages: number;
  size(page: number): Promise<PdfSize>;
  /** A page drawn on a new canvas, `width` CSS pixels wide. Pages count from 1. */
  render(page: number, opts: { width: number; ratio?: number; signal?: AbortSignal }): Promise<HTMLCanvasElement>;
  close(): Promise<void>;
}

// Phones refuse canvases much larger than this.
const MAX_PIXELS = 12_000_000;
// A picture inside a PDF larger than this is left out, not decoded.
const MAX_IMAGE_PIXELS = 80_000_000;

type Engine = typeof import("pdfjs-dist");
let engine: Promise<Engine> | null = null;

function load(): Promise<Engine> {
  engine ??= (async () => {
    const [lib, worker] = await Promise.all([
      // The build for browsers a few years old as well.
      import("pdfjs-dist/legacy/build/pdf.mjs") as unknown as Promise<Engine>,
      // Built as a .js file: not every server knows what an .mjs is.
      import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?worker&url"),
    ]);
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    return lib;
  })();
  engine.catch(() => (engine = null));
  return engine;
}

export async function openPdf(source: Blob | Uint8Array): Promise<PdfDoc> {
  const lib = await load();
  const data = source instanceof Uint8Array ? source.slice() : new Uint8Array(await source.arrayBuffer());
  // Put there by scripts/pdf-assets.ts.
  const assets = `/_app/immutable/pdfjs-${lib.version}/`;
  const task = lib.getDocument({
    data,
    cMapUrl: `${assets}cmaps/`,
    standardFontDataUrl: `${assets}standard_fonts/`,
    wasmUrl: `${assets}wasm/`,
    iccUrl: `${assets}iccs/`,
    enableXfa: false,
    maxImageSize: MAX_IMAGE_PIXELS,
    verbosity: lib.VerbosityLevel.ERRORS,
  });
  let doc: PDFDocumentProxy;
  try {
    doc = await task.promise;
  } catch (err) {
    void task.destroy();
    throw err;
  }
  const upright = async (n: number) => {
    const page = await doc.getPage(n);
    return { page, view: page.getViewport({ scale: 1 }) };
  };
  return {
    pages: doc.numPages,
    async size(n) {
      const { view } = await upright(n);
      return { width: view.width, height: view.height };
    },
    async render(n, { width, ratio = Math.min(globalThis.devicePixelRatio || 1, 2), signal }) {
      const { page, view } = await upright(n);
      let scale = (width * ratio) / view.width;
      const pixels = view.width * view.height * scale * scale;
      if (pixels > MAX_PIXELS) scale *= Math.sqrt(MAX_PIXELS / pixels);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      // Notes and filled-in fields are drawn as they look; nothing can be clicked.
      const drawing = page.render({ canvas, viewport, annotationMode: lib.AnnotationMode.ENABLE });
      const stop = () => drawing.cancel();
      signal?.addEventListener("abort", stop, { once: true });
      try {
        if (signal?.aborted) stop();
        await drawing.promise;
      } finally {
        signal?.removeEventListener("abort", stop);
      }
      return canvas;
    },
    close: () => task.destroy(),
  };
}
