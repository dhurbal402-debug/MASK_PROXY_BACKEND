const { fetchAndMaskManifest } = require("../../masker/services/fetch.service");

// GET /api/manifest/<masked-path>/<identifier>/<master|quality|mpd>
// Previously an HTTP hop to the Masker; now an in-process call. The URL is still built and
// parsed the same way the HTTP hop did, so path/query handling stays identical.
async function proxyManifest(req, res) {
  try {
    const maskedPath = req.params[0] || "";
    const action = maskedPath.split("/").filter(Boolean).at(-1);
    if (!["master", "quality", "mpd"].includes(action)) {
      return res.status(400).json({ success: false, message: "Manifest action must be master, quality, or mpd" });
    }

    const query = req.originalUrl.includes("?") ? req.originalUrl.slice(req.originalUrl.indexOf("?")) : "";
    const target = new URL(`http://masker.internal/${maskedPath}${query}`);
    const parts = target.pathname.replace(/^\//, "").split("/").filter(Boolean);
    const r = await fetchAndMaskManifest(parts, target.search, req.headers["user-agent"]);

    // Same headers the old proxy forwarded: content-type, cache-control, content-length.
    let body, contentType;
    res.status(r.status);
    if (r.json) {
      body = JSON.stringify(r.json);
      contentType = "application/json; charset=utf-8";
    } else {
      body = r.body;
      contentType = `${r.contentType}; charset=utf-8`;
      res.setHeader("cache-control", "no-store");
    }
    res.setHeader("content-type", contentType);
    res.setHeader("content-length", Buffer.byteLength(body));
    return res.end(body);
  } catch (error) {
    if (!res.headersSent) return res.status(502).json({ success: false, message: error.message || "Manifest proxy failed" });
    res.destroy();
  }
}

module.exports = { proxyManifest };
