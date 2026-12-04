const { fetchAndMaskManifest } = require("../services/fetch.service");

// GET /<original-path>/<identifier>/<master|mpd|quality>  (URL Masker API 2, served at root)
async function fetchAndMask(req, res) {
  const parts = (req.params[0] || "").split("/").filter(Boolean);
  const search = req.originalUrl.includes("?") ? req.originalUrl.slice(req.originalUrl.indexOf("?")) : "";
  const r = await fetchAndMaskManifest(parts, search, req.headers["user-agent"]);
  if (r.json) return res.status(r.status).json(r.json);
  res.type(r.contentType);
  res.set("Cache-Control", "no-store");
  return res.send(r.body);
}
module.exports = { fetchAndMask };
