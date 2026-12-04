const fs = require("fs");
const path = require("path");

function readJson(relativePath) {
  const fullPath = path.join(__dirname, "../../../", relativePath);
  return JSON.parse(fs.readFileSync(fullPath, "utf8"));
}

function getVideo(videoId) {
  const videos = readJson("config/videos.json");
  return videos[videoId] || null;
}

function getSource(identifier) {
  const mappings = readJson("config/sourceMapping.json");
  return mappings[identifier] || null;
}

module.exports = { getVideo, getSource };