const fs = require("fs");
const path = require("path");
const file = path.join(__dirname, "../../../config/sourceMapping.json");

const DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
function loadMappings() {
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid sourceMapping.json");
  return data;
}
function normalizeBase(mapping, id) {
  if (!mapping || typeof mapping.baseUrl !== "string") throw new Error(`Missing baseUrl for ${id}`);
  const base = new URL(mapping.baseUrl);
  if (!["http:", "https:"].includes(base.protocol)) throw new Error(`Invalid baseUrl protocol for ${id}`);
  if (!base.pathname.endsWith("/")) base.pathname += "/";
  return base;
}
function findMapping(originalUrl) {
  const target = new URL(originalUrl);
  const matches = Object.entries(loadMappings())
      .map(([id, mapping]) => ({ id, mapping, base: normalizeBase(mapping, id) }))
      .filter(x => x.base.origin === target.origin && target.pathname.startsWith(x.base.pathname))
      .sort((a, b) => b.base.pathname.length - a.base.pathname.length);
  if (!matches.length) { const err = new Error("No matching sourceMapping.json baseUrl"); err.url = originalUrl; throw err; }
  return matches[0];
}
function getMapping(id) {
  const mapping = loadMappings()[id];
  if (!mapping) throw new Error(`Unknown identifier: ${id}`);
  return { id, mapping, base: normalizeBase(mapping, id) };
}
// Mirrors what the Vanta proxy sends: the player's own User-Agent, no extra Accept-Language,
// default Accept (*/*), and only the Referer/Origin/Cookie configured for the source.
function originHeaders(mapping, clientUserAgent) {
  const envMap = { Referer: "DYNAMIC_REFERER", Origin: "DYNAMIC_ORIGIN", Cookie: "DYNAMIC_COOKIE" };
  const headers = {
    "User-Agent": mapping["User-Agent"] || clientUserAgent || process.env.ORIGIN_USER_AGENT || DEFAULT_UA
  };
  for (const [name, envName] of Object.entries(envMap)) {
    const value = mapping[name];
    if (value === undefined || value === "") continue;
    if (value === "dynamic") {
      if (!process.env[envName]) throw new Error(`${envName} is required for dynamic ${name}`);
      headers[name] = process.env[envName];
    } else headers[name] = value;
  }
  return headers;
}
module.exports = { loadMappings, findMapping, getMapping, originHeaders };