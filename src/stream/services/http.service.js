const { Readable } = require("stream");

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  if (options.signal) options.signal.addEventListener("abort", () => controller.abort(), { once: true });
  const timeoutMs = Number(process.env.REQUEST_TIMEOUT_MS || 30000);
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal, redirect: "follow" });
  } finally {
    clearTimeout(timer);
  }
}

function copyHeaders(upstream, res, allow = []) {
  for (const name of allow) {
    const value = upstream.headers.get(name);
    if (value !== null) res.setHeader(name, value);
  }
}

async function pipeWebBody(upstream, res) {
  if (!upstream.body) return res.end();
  const nodeStream = Readable.fromWeb(upstream.body);
  nodeStream.on("error", () => {
    if (!res.headersSent) res.status(502);
    res.destroy();
  });
  nodeStream.pipe(res);
}

module.exports = { fetchWithTimeout, copyHeaders, pipeWebBody };