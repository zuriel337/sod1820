import React, { useEffect, useRef, useState } from "react";
import { getDocument, GlobalWorkerOptions, PDFDataRangeTransport } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import jbig2Url from "pdfjs-dist/wasm/jbig2.wasm?url";
import jbig2FallbackUrl from "pdfjs-dist/wasm/jbig2_nowasm_fallback.js?url";
import CanonicalProgress from "../CanonicalProgress.jsx";
import { readBookPdfBytes2029 } from "./bookPdfSource2029.js";
import { LARGEST_IMAGE, rangeSource, readByRange, readPdfMap, STEP } from "./bookPdfRange.js";
import "./bookPdfPage2029.css";

GlobalWorkerOptions.workerSrc = workerUrl;
const fontAssets = import.meta.glob("../../../node_modules/pdfjs-dist/standard_fonts/*.{ttf,pfb}", { eager: true, query: "?url", import: "default" });
const fonts = Object.fromEntries(Object.entries(fontAssets).map(([path, url]) => [path.split("/").at(-1), url]));
const wasm = { "jbig2.wasm": jbig2Url, "jbig2_nowasm_fallback.js": jbig2FallbackUrl };

class BookPdfBinaryDataFactory {
  async fetch({ kind, filename }) {
    const table = kind === "wasmUrl" ? wasm : kind === "standardFontDataUrl" ? fonts : null;
    const url = table && Object.hasOwn(table, filename) ? table[filename] : null;
    if (!url) throw new Error("book_pdf_unsupported_asset");
    const response = await fetch(url, { credentials: "same-origin" });
    if (!response.ok) throw new Error("book_pdf_asset_unavailable");
    return new Uint8Array(await response.arrayBuffer());
  }
}

/** How the file reaches pdf.js: a small one whole and checked, a large one by the bytes that the open page needs. */
async function openSource(manifest, { signal, onProgress, onFailure }) {
  if (!readByRange(manifest)) return { data: await readBookPdfBytes2029(manifest, { signal, onProgress }) };
  const read = rangeSource(manifest, await readPdfMap(manifest, { signal }), { signal });
  try { await read(0, STEP); } catch (error) { if (error.message !== "book_pdf_no_range") throw error; return { data: await readBookPdfBytes2029(manifest, { signal, onProgress }) }; }
  const range = new PDFDataRangeTransport(manifest.pdfBytes, null);
  range.requestDataRange = (begin, end) => { read(begin, end).then(bytes => range.onDataRange(begin, bytes), onFailure); };
  return { range, rangeChunkSize: STEP, disableAutoFetch: true, disableStream: true };
}

// One open file for all the pages of a book that stand on the screen: the first page opens it, and it closes a moment after the last one has left.
const held = new Map();
function holdDocument(manifest, listener) {
  const key = manifest.pdfSha256 || manifest.pdfUrl;
  let file = held.get(key);
  if (!file) {
    const abort = new AbortController(), listeners = new Set(); let task;
    const drop = () => { if (held.get(key) === file) held.delete(key); abort.abort(); void task?.destroy().catch(() => {}); };
    const fail = () => { for (const each of [...listeners]) each.onFailure(); drop(); };
    file = { listeners, drop, last: null, timer: 0 };
    file.ready = (async () => {
      const source = await openSource(manifest, { signal: abort.signal, onProgress: value => { file.last = value; for (const each of listeners) each.onProgress(value); }, onFailure: () => { if (!abort.signal.aborted) fail(); } });
      abort.signal.throwIfAborted(); file.last = null; for (const each of listeners) each.onProgress(null);
      task = getDocument({ ...source, isEvalSupported: false, enableXfa: false, enableHWA: false, useWorkerFetch: false, BinaryDataFactory: BookPdfBinaryDataFactory, stopAtErrors: true, maxImageSize: LARGEST_IMAGE });
      const document = await task.promise;
      if (document.numPages !== manifest.pdfPages) throw new Error("book_pdf_page_count");
      return document;
    })();
    file.ready.catch(() => { if (!abort.signal.aborted) fail(); });
    held.set(key, file);
  }
  clearTimeout(file.timer); file.listeners.add(listener); listener.onProgress(file.last);
  file.ready.then(document => { if (file.listeners.has(listener)) listener.onOpen(document); }, () => {});
  return () => { file.listeners.delete(listener); if (!file.listeners.size) file.timer = setTimeout(() => { if (!file.listeners.size) file.drop(); }, 4000); };
}

// A page renderer inside the canonical reader, not another reader/navigation surface.
export default function BookPdfPage2029({ manifest, page, selectionKey }) {
  const container = useRef(null), canvas = useRef(null);
  const [width, setWidth] = useState(0);
  const [documentState, setDocumentState] = useState(null);
  const [progress, setProgress] = useState(null);
  const [failure, setFailure] = useState(false);
  const [paint, setPaint] = useState(null);
  const source = manifest.pdfUrl;
  const documentReady = documentState?.source === source && documentState?.sha256 === manifest.pdfSha256;
  const painted = documentReady && paint?.source === source && paint?.sha256 === manifest.pdfSha256 && paint?.page === page && paint?.width === width;

  useEffect(() => {
    const element = container.current;
    const measure = () => setWidth(Math.max(0, Math.floor(element.clientWidth)));
    const observer = new ResizeObserver(measure);
    observer.observe(element); measure();
    const frame = element.closest("[data-book-pdf-frame]");
    return () => { observer.disconnect(); frame?.style.removeProperty("--book-pdf-page-ratio"); };
  }, []);

  useEffect(() => {
    setFailure(false); setProgress(null); setDocumentState(null); setPaint(null);
    return holdDocument(manifest, { onProgress: setProgress, onFailure: () => setFailure(true), onOpen: document => setDocumentState({ source, sha256: manifest.pdfSha256, document }) });
  }, [source, manifest.pdfSha256, manifest.pdfBytes, manifest.pdfPages, manifest.pdfMapUrl]);

  useEffect(() => {
    container.current.scrollTop = 0;
  }, [source, page, selectionKey]);

  useEffect(() => {
    if (!documentReady || width < 1) return;
    let active = true, renderTask, pdfPage;
    const buffer = document.createElement("canvas");
    setFailure(false);
    (async () => {
      if (!Number.isInteger(page) || page < 1 || page > manifest.pdfPages) throw new Error("book_pdf_page");
      pdfPage = await documentState.document.getPage(page);
      if (!active) return;
      const unit = pdfPage.getViewport({ scale: 1 });
      container.current.closest("[data-book-pdf-frame]")?.style.setProperty("--book-pdf-page-ratio", String(unit.width / unit.height));
      const cssHeight = width * unit.height / unit.width;
      const density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4_000_000 / (width * cssHeight)));
      const viewport = pdfPage.getViewport({ scale: width / unit.width * density });
      buffer.width = Math.ceil(viewport.width); buffer.height = Math.ceil(viewport.height);
      renderTask = pdfPage.render({ canvas: buffer, viewport });
      await renderTask.promise;
      if (!active) return;
      const target = canvas.current;
      target.width = buffer.width; target.height = buffer.height;
      target.getContext("2d", { alpha: false }).drawImage(buffer, 0, 0);
      setPaint({ source, sha256: manifest.pdfSha256, page: pdfPage.pageNumber, width });
    })().catch(error => { if (active && error.name !== "RenderingCancelledException") setFailure(true); }).finally(() => { buffer.width = 0; buffer.height = 0; pdfPage?.cleanup(); });
    return () => { active = false; renderTask?.cancel(); };
  }, [documentReady, documentState, width, page, source, manifest.pdfPages, manifest.pdfSha256]);

  // Keep this one display surface: remounting it on page change would discard
  // the raster while the last completed paint metadata could still match.
  return <div ref={container} className="book-pdf-page29" role="region" tabIndex={0} aria-label={`${manifest.title}, עמוד המקור ${page}`} data-book-pdf-renderer="controlled" data-book-pdf-source={source} data-book-requested-page={page} data-book-rendered-href={painted && !failure ? `${source}#page=${paint.page}&view=FitH` : undefined} data-book-source-sha256={manifest.pdfSha256} aria-busy={!painted && !failure}>
    <canvas ref={canvas} data-book-pdf-canvas="true" data-book-pdf-page={painted ? paint.page : undefined} data-book-pdf-page-count={documentReady ? documentState.document.numPages : undefined} data-book-pdf-painted={painted && !failure ? "true" : "false"} role="img" aria-label={`${manifest.title}, צילום עמוד PDF ${page}`} style={{ visibility: painted && !failure ? "visible" : "hidden" }} />
    {!painted && !failure ? <div className="book-pdf-page29-status"><CanonicalProgress compact title="טעינת עמוד המקור" detail={documentReady ? "הכנת צילום העמוד לקריאה" : "פתיחת קובץ הספר"} current={documentReady ? null : progress?.loaded} total={documentReady ? null : progress?.total} /></div> : null}
    {failure ? <div className="book-pdf-page29-status" role="status"><p>לא ניתן להציג כרגע את צילום העמוד.</p><a href={`${source}#page=${page}&view=FitH`} target="_blank" rel="noreferrer">פתח את ה־PDF המקורי · עמוד {page}</a></div> : null}
  </div>;
}
