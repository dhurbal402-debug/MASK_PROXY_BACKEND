const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const { resolveVideo } = require("./stream/controllers/video.controller");
const { proxyManifest } = require("./stream/controllers/manifest.controller");
const { playResource } = require("./stream/controllers/play.controller");
const { fetchAndMask } = require("./masker/controllers/fetch.controller");

const app = express();
app.use(express.json({ limit: "64kb" }));

const origins = (process.env.CORS_ORIGIN || "*").split(",").map(x => x.trim()).filter(Boolean);
const corsOrigin = origins.includes("*") ? "*" : origins;

// The two old servers used different helmet/CORS settings, so each route group keeps its own.
const streamSecurity = [
  helmet({ crossOriginResourcePolicy: false }),
  cors({ origin: corsOrigin, exposedHeaders: ["Content-Range", "Accept-Ranges", "Content-Length", "Content-Type", "Content-Disposition"] })
];
const maskerSecurity = [helmet(), cors({ origin: corsOrigin })];

// ---- Stream Backend routes -------------------------------------------------
app.get("/health", streamSecurity, (_req, res) => res.json({ success: true, service: "stream-backend-server", version: "1.0.0" }));
app.get("/video/:videoId", streamSecurity, resolveVideo);

const streamApi = express.Router();
streamApi.get(/^\/manifest\/(.+)$/, proxyManifest);
app.use("/api", streamSecurity, streamApi);

// /play/* is the media stream. A Masker URL whose original path happens to start with
// /play/ (…/<id>/master|mpd|quality) is handed on to the Masker catch-all instead.
const MASKER_ACTIONS = new Set(["master", "mpd", "quality"]);
app.options(/^\/play\/(.+)$/, streamSecurity); // CORS preflight for Range requests
app.get(
  /^\/play\/(.+)$/,
  (req, _res, next) => MASKER_ACTIONS.has(req.path.split("/").filter(Boolean).at(-1)) ? next("route") : next(),
  streamSecurity,
  playResource
);

// ---- URL Masker API 2: masked manifest URLs are served at the root path ----
app.get("*", maskerSecurity, (req, res) => {
  req.params[0] = req.path.replace(/^\//, "");
  return fetchAndMask(req, res);
});

app.use((_req, res) => res.status(404).json({ success: false, message: "Route not found" }));

module.exports = app;
