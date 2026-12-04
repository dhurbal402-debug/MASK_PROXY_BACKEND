const { getSource } = require("../config/files");

function decodePart(part) {
  try { return decodeURIComponent(part); } catch { return part; }
}

function resolveMaskedResource(pathParts, queryString = "") {
  if (!Array.isArray(pathParts) || pathParts.length < 3) {
    const err = new Error("Expected /<source-path>/<identifier>/<seg|dFile>");
    err.status = 400;
    throw err;
  }

  const action = decodePart(pathParts[pathParts.length - 1]);
  const identifier = decodePart(pathParts[pathParts.length - 2]);
  if (!["seg", "dFile"].includes(action)) {
    const err = new Error("Media action must be seg or dFile");
    err.status = 400;
    throw err;
  }

  const mapping = getSource(identifier);
  if (!mapping || !mapping.baseUrl) {
    const err = new Error(`Unknown source identifier: ${identifier}`);
    err.status = 404;
    throw err;
  }

  const base = new URL(mapping.baseUrl);
  const basePath = base.pathname.endsWith("/") ? base.pathname : `${base.pathname}/`;

  // pathParts are raw percent-encoded segments; keep them encoded (never decode
  // then re-parse, or %2F / %3F / %23 would change the URL structure).
  const parts = pathParts.slice(0, -2);
  if (parts.some(p => /^(\.|%2e){1,2}$/i.test(p))) {
    const err = new Error("Invalid path");
    err.status = 400;
    throw err;
  }
  const maskedPath = "/" + parts.join("/");
  const relative = maskedPath.startsWith(basePath)
      ? maskedPath.slice(basePath.length)
      : maskedPath.slice(1);
  const target = new URL("./" + relative, base.origin + basePath);
  if (target.origin !== base.origin || !target.pathname.startsWith(basePath)) {
    const err = new Error("Requested path is outside the configured source mapping");
    err.status = 403;
    throw err;
  }
  target.search = queryString;
  return { targetUrl: target.toString(), mapping, identifier, action };
}

const { resolveDynamic } = require("./dynamic.service");

// Same as Vanta: only Referer / Origin / Cookie (from sourceMapping.json, only when they have a value),
// plus the client's User-Agent and Range. Nothing else is added.
async function buildOriginHeaders(mapping, incomingHeaders = {}, ctx = {}) {
  const headers = {};

  for (const field of ["Referer", "Origin", "Cookie"]) {
    let value = mapping[field];
    if (value === undefined || value === null || value === "") continue;
    if (value === "dynamic") value = await resolveDynamic(field, { ...ctx, mapping });
    if (value) headers[field.toLowerCase()] = String(value);
  }

  if (incomingHeaders["user-agent"]) headers["user-agent"] = incomingHeaders["user-agent"];
  headers["accept-encoding"] = "identity";
  if (incomingHeaders.range) headers.range = incomingHeaders.range;
  return headers;
}

module.exports = { resolveMaskedResource, buildOriginHeaders };