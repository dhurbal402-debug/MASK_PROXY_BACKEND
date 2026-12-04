const { findMapping, getMapping } = require("../config/mapping");

function isManifest(url) {
  const p = new URL(url).pathname.toLowerCase();
  return p.endsWith(".m3u8") || p.endsWith(".m3u") || p.endsWith(".mpd");
}
function encodePath(pathname) {
  return pathname.split("/").map(part => {
    if (!part) return "";
    if (/^\$[^/]+\$$/.test(part)) return part;
    try { return encodeURIComponent(decodeURIComponent(part)); }
    catch { return encodeURIComponent(part); }
  }).join("/");
}
function makeMaskedUrl(originalUrl, action) {
  const source = new URL(originalUrl);
  const match = findMapping(source.toString());
  const masker = new URL(process.env.MASKER_BASE_URL);
  const path = `${masker.pathname.replace(/\/$/, "")}/${encodePath(source.pathname)}/${match.id}/${action}`.replace(/\/{2,}/g, "/");
  const out = new URL(path, masker.origin);
  out.search = source.search;
  return out.toString();
}
function resolveMaskedPath(pathParts, search) {
  if (pathParts.length < 3) throw new Error("Expected /<original-path>/<identifier>/<master|quality>");
  const action = pathParts.at(-1);
  const id = pathParts.at(-2);
  if (!["master", "mpd", "quality"].includes(action)) throw new Error("Action must be master, mpd or quality");
  const { mapping, base } = getMapping(id);
  const originalPath = "/" + pathParts.slice(0, -2).map(p => {
    try { return decodeURIComponent(p); } catch { return p; }
  }).join("/");
  if (!originalPath.startsWith(base.pathname)) throw new Error("Path is outside the mapping baseUrl");
  const target = new URL(originalPath.slice(base.pathname.length), base);
  target.search = search || "";
  return { targetUrl: target.toString(), mapping, action };
}
function segmentUrl(originalUrl, action = "seg") {
  const source = new URL(originalUrl);
  const match = findMapping(source.toString());
  const relative = source.pathname.slice(match.base.pathname.length); // raw, keeps original %XX
  const stream = new URL(process.env.STREAM_SERVER_BASE_URL);
  const path = `${stream.pathname.replace(/\/$/, "")}/${action === "dFile" ? relative.replace(/[?#]/g, encodeURIComponent) : encodePath(relative)}/${match.id}/${action}`.replace(/\/{2,}/g, "/");
  const out = new URL(path, stream.origin);
  out.search = source.search;
  return out.toString();
}
module.exports = { isManifest, makeMaskedUrl, resolveMaskedPath, segmentUrl };