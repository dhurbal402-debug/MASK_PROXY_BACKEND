const { resolveMaskedResource, buildOriginHeaders } = require("../services/url.service");
const { once } = require("events");
const { fetchWithTimeout, pipeWebBody } = require("../services/http.service");

const DEBUG = process.env.DEBUG_PLAY !== "0";
const log = (...a) => DEBUG && console.log(new Date().toISOString(), "[play]", ...a);

const MIME = {
  mp4: "video/mp4", m4v: "video/mp4", mkv: "video/x-matroska", webm: "video/webm", mov: "video/quicktime",
  avi: "video/x-msvideo", wmv: "video/x-ms-wmv", asf: "video/x-ms-asf", "3gp": "video/3gpp", mpg: "video/mpeg", mpeg: "video/mpeg", m2ts: "video/mp2t", mts: "video/mp2t", ogm: "video/ogg", ts: "video/mp2t", flv: "video/x-flv", ogv: "video/ogg", mp3: "audio/mpeg",
  m4a: "audio/mp4", aac: "audio/aac", ogg: "audio/ogg", opus: "audio/ogg", wav: "audio/wav", flac: "audio/flac"
};
// Origins often serve direct files as application/octet-stream; fix it from the file extension.
function fixContentType(res, targetUrl, action) {
  if (action !== "dFile") return;
  const cur = (res.getHeader("content-type") || "").toString().toLowerCase();
  if (cur && !/^(application\/octet-stream|binary\/octet-stream|text\/plain|application\/x-)/.test(cur)) return;
  const ext = new URL(targetUrl).pathname.split(".").pop().toLowerCase();
  if (MIME[ext]) res.setHeader("content-type", MIME[ext]);
}

// Single "bytes=a-b" / "bytes=a-" / "bytes=-n" range. Returns null if absent/unsupported (multi-range etc.).
function parseRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/i.exec((header || "").trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start, end;
  if (m[1] === "") { start = Math.max(size - Number(m[2]), 0); end = size - 1; }
  else { start = Number(m[1]); end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1); }
  return { start, end };
}

// Origin ignored our Range and sent the whole file (200): serve the requested slice ourselves as 206.
async function pipeSlice(upstream, res, start, end, ac) {
  let pos = 0;
  try {
    for await (const chunk of upstream.body) {
      const next = pos + chunk.length;
      if (next > start) {
        const part = chunk.subarray(Math.max(start - pos, 0), Math.min(end + 1 - pos, chunk.length));
        if (part.length && !res.write(part)) await Promise.race([once(res, "drain"), once(res, "close")]);
      }
      pos = next;
      if (pos > end || res.destroyed) break;
    }
    res.end();
  } catch { res.destroy(); } finally { ac.abort(); }
}

async function playResource(req, res) {
  try {
    log("IN  ", req.originalUrl, "| range:", req.headers.range || "-");
    // Use the RAW (still percent-encoded) path: Express already decodes req.params,
    // which breaks parts containing %2F, %3F, %23, %25 etc.
    const rawPath = req.originalUrl.split("?")[0].replace(/^\/play\//, "");
    const pathParts = rawPath.split("/").filter(Boolean);
    const query = req.originalUrl.includes("?") ? req.originalUrl.slice(req.originalUrl.indexOf("?") + 1) : "";
    const { targetUrl, mapping, identifier, action } = resolveMaskedResource(pathParts, query);
    const headers = await buildOriginHeaders(mapping, req.headers, { identifier, targetUrl });
    log("TGT ", targetUrl, "| action:", action, "| headers:", JSON.stringify({ ...headers, Cookie: headers.Cookie ? "<set>" : undefined }));

    const ac = new AbortController();
    res.on("close", () => { if (!res.writableFinished) ac.abort(); });
    const upstream = await fetchWithTimeout(targetUrl, {
      method: "GET",
      headers,
      signal: ac.signal
    });

    log("UP  ", upstream.status, upstream.headers.get("content-type") || "-", upstream.headers.get("content-length") || "-");
    // Preserve upstream status (including 206 Partial Content for seeking).
    res.status(upstream.status);
    for (const name of [
      "content-type",
      "content-length",
      "content-range",
      "accept-ranges",
      "last-modified",
      "etag",
      "content-disposition"
    ]) {
      const value = upstream.headers.get(name);
      if (value) res.setHeader(name, value);
    }

    if (!upstream.ok && upstream.status !== 206 && upstream.status !== 416) {
      const message = `Origin returned HTTP ${upstream.status}`;
      const snippet = await upstream.clone().text().then(t => t.slice(0, 300)).catch(() => "");
      log("FAIL", upstream.status, targetUrl, "| body:", snippet);
      if (!res.headersSent) return res.status(upstream.status).json({ success: false, message });
      return res.end();
    }

    fixContentType(res, targetUrl, action);

    // HEAD: headers only, never download the body.
    if (req.method === "HEAD") {
      if (!res.hasHeader("Accept-Ranges")) res.setHeader("Accept-Ranges", "bytes");
      ac.abort();
      return res.end();
    }

    // Direct file + Range request but origin answered 200: emulate 206 so seeking/playback works.
    const size = Number(upstream.headers.get("content-length"));
    if (action === "dFile" && req.headers.range && upstream.status === 200 && size > 0 && upstream.body) {
      const r = parseRange(req.headers.range, size);
      if (r) {
        if (r.start >= size || r.start > r.end) {
          ac.abort();
          res.removeHeader("content-length");
          res.status(416).setHeader("Content-Range", `bytes */${size}`);
          return res.end();
        }
        log("EMU ", `206 bytes ${r.start}-${r.end}/${size} (origin ignored Range)`);
        res.status(206);
        res.setHeader("Content-Range", `bytes ${r.start}-${r.end}/${size}`);
        res.setHeader("Content-Length", String(r.end - r.start + 1));
        res.setHeader("Accept-Ranges", "bytes");
        res.setHeader("X-Stream-Action", action);
        return pipeSlice(upstream, res, r.start, r.end, ac);
      }
    }
    if (!res.hasHeader("Accept-Ranges")) res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("X-Stream-Action", action);
    return pipeWebBody(upstream, res);
  } catch (error) {
    log("ERR ", req.originalUrl, "|", error.status || "", error.message);
    if (!res.headersSent) return res.status(error.status || 502).json({
      success: false,
      message: error.message || "Media streaming failed"
    });
    res.destroy();
  }
}

module.exports = { playResource };