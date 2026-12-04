const { DOMParser, XMLSerializer } = require("@xmldom/xmldom");
const { makeMaskedUrl, segmentUrl, isManifest } = require("./url.service");

// Signed CDNs (e=expiry, s=signature, ...) put the token on the playlist URL only;
// relative segment/variant URIs carry no query, so inherit it from the parent
// URL (same origin only, and never override a query the URI already has).
function inheritQuery(absolute, parentUrl) {
  const u = new URL(absolute);
  const parent = new URL(parentUrl);
  if (!u.search && parent.search && u.origin === parent.origin) u.search = parent.search;
  return u.toString();
}

function rewriteHls(text, playlistUrl, action) {
  return text.split(/\r?\n/).map(line => {
    const value = line.trim();
    if (!value) return line;
    if (value.startsWith("#")) {
      return line.replace(/URI="([^"]+)"/g, (_m, uri) => {
        const absolute = inheritQuery(new URL(uri, playlistUrl).toString(), playlistUrl);
        const target = isManifest(absolute) ? makeMaskedUrl(absolute, "quality") : segmentUrl(absolute);
        return `URI="${target}"`;
      });
    }
    const absolute = inheritQuery(new URL(value, playlistUrl).toString(), playlistUrl);
    return isManifest(absolute) ? makeMaskedUrl(absolute, "quality") : segmentUrl(absolute);
  }).join("\n");
}

function rewriteDash(xml, mpdUrl) {
  const errors = [];
  const doc = new DOMParser({ errorHandler: {
      warning: () => {}, error: e => errors.push(e), fatalError: e => errors.push(e)
    }}).parseFromString(xml, "application/xml");
  if (errors.length || !doc.documentElement || doc.documentElement.localName !== "MPD") {
    throw new Error("Invalid DASH MPD manifest");
  }
  function walk(el, inheritedBase) {
    let effectiveBase = inheritedBase;
    for (let c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 1 && c.localName === "BaseURL" && c.textContent.trim()) {
        const absolute = inheritQuery(new URL(c.textContent.trim(), inheritedBase).toString(), mpdUrl);
        const masked = isManifest(absolute) ? makeMaskedUrl(absolute, "quality") : segmentUrl(absolute);
        while (c.firstChild) c.removeChild(c.firstChild);
        c.appendChild(doc.createTextNode(masked));
        effectiveBase = absolute;
      }
    }
    for (const attr of ["media", "initialization", "sourceURL", "href"]) {
      if (el.hasAttribute(attr)) {
        const raw = el.getAttribute(attr);
        if (raw && !raw.startsWith("data:")) {
          const absolute = inheritQuery(new URL(raw, effectiveBase).toString(), mpdUrl);
          el.setAttribute(attr, segmentUrl(absolute));
        }
      }
    }
    for (let c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1) walk(c, effectiveBase);
  }
  walk(doc.documentElement, mpdUrl);
  return new XMLSerializer().serializeToString(doc);
}
module.exports = { rewriteHls, rewriteDash };