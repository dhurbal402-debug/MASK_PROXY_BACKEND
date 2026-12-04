const { resolveVideoSource } = require("../services/video-source.service");
const { createMask, sourceToMask } = require("../../masker/services/mask.service");

// GET /video/:videoId  (also /api/video/:videoId)
// The URL Masker "API 1" is now called in-process instead of over HTTP.
async function resolveVideo(req, res) {
  try {
    const { videoId } = req.params;
    const video = resolveVideoSource(videoId);
    if (!video) {
      return res.status(404).json({ success: false, message: "videoId not found" });
    }

    let data;
    try {
      data = createMask(sourceToMask({ originalUrl: video.originalUrl, srcType: video.srcType }));
    } catch (e) {
      return res.status(400).json({
        success: false,
        message: e.message || "URL Masker failed to generate a masked URL"
      });
    }

    const publicBase = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
    if (!publicBase) {
      return res.status(500).json({ success: false, message: "PUBLIC_BASE_URL is not configured" });
    }

    const masked = new URL(data.maskedUrl);
    let playerUrl;
    // Decide by what the masker actually produced (data.srcType), not the hardcoded VIDEO_SOURCES entry.
    if (data.srcType === "dFile") {
      const playPath = masked.pathname.startsWith("/play/")
        ? masked.pathname
        : `/play${masked.pathname}`;
      playerUrl = `${publicBase}${playPath}${masked.search}`;
    } else {
      playerUrl = `${publicBase}/api/manifest${masked.pathname}${masked.search}`;
    }

    return res.json({ success: true, videoId, srcType: data.srcType, url: playerUrl });
  } catch (error) {
    return res.status(502).json({ success: false, message: error.message || "Video resolver failed" });
  }
}

module.exports = { resolveVideo };
