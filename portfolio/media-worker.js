const MEDIA_SIZE = 116699328;
const CHUNK_SIZE = 7340032;
const CHUNKS = [
  "balloon-fe1922f802175ab3-000.bin",
  "balloon-fe1922f802175ab3-001.bin",
  "balloon-fe1922f802175ab3-002.bin",
  "balloon-fe1922f802175ab3-003.bin",
  "balloon-fe1922f802175ab3-004.bin",
  "balloon-fe1922f802175ab3-005.bin",
  "balloon-fe1922f802175ab3-006.bin",
  "balloon-fe1922f802175ab3-007.bin",
  "balloon-fe1922f802175ab3-008.bin",
  "balloon-fe1922f802175ab3-009.bin",
  "balloon-fe1922f802175ab3-010.bin",
  "balloon-fe1922f802175ab3-011.bin",
  "balloon-fe1922f802175ab3-012.bin",
  "balloon-fe1922f802175ab3-013.bin",
  "balloon-fe1922f802175ab3-014.bin",
  "balloon-fe1922f802175ab3-015.bin"
];
const baseURL = new URL("./", self.location.href);
const videoURL = new URL("balloon.mp4", baseURL);

self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

function parseRange(value) {
  if (value === null) return { start: 0, end: MEDIA_SIZE - 1, partial: false };
  const match = /^bytes=(\d*)-(\d*)$/.exec(value.trim());
  if (!match || (!match[1] && !match[2])) return null;
  const first = match[1] ? Number(match[1]) : null;
  const last = match[2] ? Number(match[2]) : null;
  if ((first !== null && !Number.isSafeInteger(first)) ||
      (last !== null && !Number.isSafeInteger(last))) return null;
  if (first === null) {
    if (last === 0) return null;
    return { start: Math.max(0, MEDIA_SIZE - last), end: MEDIA_SIZE - 1, partial: true };
  }
  if (first >= MEDIA_SIZE || (last !== null && last < first)) return null;
  return { start: first, end: Math.min(last ?? MEDIA_SIZE - 1, MEDIA_SIZE - 1), partial: true };
}

function serveVideo(request) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  }
  const range = parseRange(request.headers.get("Range"));
  if (!range) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${MEDIA_SIZE}` } });
  }
  const headers = {
    "Content-Type": "video/mp4",
    "Accept-Ranges": "bytes",
    "Content-Length": String(range.end - range.start + 1),
    "X-Balloon-Media": "chunks"
  };
  if (range.partial) headers["Content-Range"] = `bytes ${range.start}-${range.end}/${MEDIA_SIZE}`;
  const responseOptions = { status: range.partial ? 206 : 200, headers };
  if (request.method === "HEAD") return new Response(null, responseOptions);

  let position = range.start;
  let cancelled = false;
  const abort = new AbortController();
  const onRequestAbort = () => abort.abort();
  request.signal.addEventListener("abort", onRequestAbort, { once: true });
  if (request.signal.aborted) abort.abort();
  const cleanup = () => request.signal.removeEventListener("abort", onRequestAbort);
  const body = new ReadableStream({
    async pull(controller) {
      try {
        const index = Math.floor(position / CHUNK_SIZE);
        const response = await fetch(new URL(`media/${CHUNKS[index]}`, baseURL), {
          signal: abort.signal
        });
        if (!response.ok) throw new Error("Video segment could not be loaded.");
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (cancelled) return;
        const expectedSize = Math.min(CHUNK_SIZE, MEDIA_SIZE - index * CHUNK_SIZE);
        if (bytes.byteLength !== expectedSize) throw new Error("Incomplete video segment.");
        const offset = position - index * CHUNK_SIZE;
        const length = Math.min(bytes.length - offset, range.end - position + 1);
        controller.enqueue(bytes.subarray(offset, offset + length));
        position += length;
        if (position > range.end) {
          cleanup();
          controller.close();
        }
      } catch (error) {
        cleanup();
        if (!cancelled) controller.error(error);
      }
    },
    cancel() {
      cancelled = true;
      cleanup();
      abort.abort();
    }
  }, { highWaterMark: 0 });
  return new Response(body, responseOptions);
}

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (url.origin === videoURL.origin && url.pathname === videoURL.pathname) {
    event.respondWith(serveVideo(event.request));
  }
});
