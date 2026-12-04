const { resolveMaskedPath } = require("./url.service");
const { originHeaders } = require("../config/mapping");
const { rewriteHls, rewriteDash } = require("./manifest.service");

/**
 * Logic of the old URL Masker "API 2", returned as data instead of written to `res`.
 * Result is either { status, json } or { status: 200, contentType, body }.
 */
async function fetchAndMaskManifest(parts, search, clientUserAgent) {
  try {
    const { targetUrl, mapping, action } = resolveMaskedPath(parts, search);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Number(process.env.MASKER_REQUEST_TIMEOUT_MS || 15000));
    let upstream;
    let headers = {};
    try {
      headers = originHeaders(mapping, clientUserAgent);
      upstream = await fetch(targetUrl, { headers, redirect: "follow", signal: controller.signal });
    } finally { clearTimeout(timeout); }

    if (!upstream.ok) {
      const snippet = (await upstream.text().catch(() => "")).slice(0, 300);
      console.error(`[${action}] origin ${upstream.status} for ${targetUrl} sent headers: ${Object.keys(headers).join(",")} body: ${snippet}`);
    }
    if (!upstream.ok) return { status: upstream.status, json: { success: false, message: `Origin returned HTTP ${upstream.status}` } };

    const body = await upstream.text();
    const pathname = new URL(targetUrl).pathname.toLowerCase();
    const type = upstream.headers.get("content-type") || "";
    let rewritten, contentType;

    if (action !== "mpd" && (body.trimStart().startsWith("#EXTM3U") || pathname.endsWith(".m3u8") || pathname.endsWith(".m3u"))) {
      rewritten = rewriteHls(body, targetUrl, action);
      contentType = "application/vnd.apple.mpegurl";
    } else if (pathname.endsWith(".mpd") || type.includes("dash+xml") || body.trimStart().startsWith("<MPD") || body.trimStart().startsWith("<?xml")) {
      rewritten = rewriteDash(body, targetUrl);
      contentType = "application/dash+xml";
    } else {
      return { status: 415, json: { success: false, message: "URL did not return an HLS or DASH manifest" } };
    }
    return { status: 200, contentType, body: rewritten };
  } catch (e) {
    if (e.url) console.error(`[masker] HINT: no mapping for ${new URL(e.url).origin} (found in a playlist) - add it to config/sourceMapping.json`);
    console.error("[masker] fetch failed:", e.message, e.cause ? `| cause: ${e.cause.code || e.cause.message}` : "");
    return { status: e.status || 502, json: { success: false, message: e.message } };
  }
}

module.exports = { fetchAndMaskManifest };
