const { createMask, sourceToMask } = require("../services/mask.service");

// POST /api/fetch/uri/mask  (URL Masker API 1)
function maskMaster(req, res) {
  try {
    const result = createMask(sourceToMask(req.body || {}));
    return res.json({ success: true, ...result });
  } catch (e) {
    return res.status(400).json({ success: false, message: e.message });
  }
}
module.exports = { maskMaster };
