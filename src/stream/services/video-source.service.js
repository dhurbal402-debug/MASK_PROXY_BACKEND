/**
 * Temporary hardcoded video source resolver.
 * Replace these values with your dynamic source provider later.
 * This is intentionally separate from sourceMapping.json, which is used only by /play/*.
 */
const VIDEO_SOURCES = {
  "video-001": {
    originalUrl: "https://origin-server.com/videos/movie/master.m3u8",
    srcType: "hls"
  },
  "video-002": {
    originalUrl: "https://origin-server.com/videos/movie/manifest.mpd",
    srcType: "dash"
  },
  "video-003": {
    originalUrl: "https://origin-server.com/videos/movie/video.mp4",
    srcType: "dFile"
  }
};

function resolveVideoSource(videoId) {
  return VIDEO_SOURCES[videoId] || null;
}

module.exports = { resolveVideoSource };
