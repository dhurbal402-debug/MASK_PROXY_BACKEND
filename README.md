# Stream Backend Server (merged with URL Masker)

One Express server (default port 7200) replacing `Stream_Backend_Server` (7200) + `URL_Masker_Server_v4` (7100).

## Endpoints (unchanged)
- `GET /health`, `GET /video/:videoId`
- `GET /api/manifest/<masked-path>/<id>/<master|quality|mpd>` (Masker is now called in-process, no HTTP hop)
- `GET /play/<path>/<id>/<seg|dFile>` (Range supported)
- `GET /<original-path>/<id>/<master|mpd|quality>` (old Masker API 2, root path; `MASKER_BASE_URL` now points here)

## Run
```bash
npm install
cp .env.example .env
npm start
```

## .env changes
- Single `PORT`, `MASKER_BASE_URL` and `PUBLIC_BASE_URL` = this server, `STREAM_SERVER_BASE_URL` = `<this server>/play`.
- `MASKER_API_BASE_URL` no longer used.
- Masker's old `REQUEST_TIMEOUT_MS` (15000) is now `MASKER_REQUEST_TIMEOUT_MS`; `REQUEST_TIMEOUT_MS` stays the stream's (30000).

## Known carried-over behaviour
`/video/:id` (via the in-process mask step) ignores the video's own source and always masks the fixed source in `src/masker/services/mask.service.js` (`FIXED_SOURCE`), exactly like the old Masker.

## Route collisions
Registered first: `/health`, `/video/:id`, `/api/manifest/*`, `/play/*`. An origin path starting with `/api/manifest/` cannot be served as a Masker root URL.

## Origin requests (Vanta-style)
Origin fetches send the player's own User-Agent (fallback: fixed Chrome UA), the source's Referer/Origin/Cookie from `sourceMapping.json`, and forward `Range`. No extra Accept-Language/Accept.

## Adding a source
Every host that appears in a playlist (variants, segments, keys) needs an entry in `config/sourceMapping.json`. If one is missing the server log prints `HINT: no mapping for https://<host>`.
