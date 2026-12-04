/**
 * Called at request time whenever a sourceMapping.json field (Referer / Origin / Cookie)
 * has the value "dynamic". To be implemented later.
 *
 * @param {"Referer"|"Origin"|"Cookie"} field
 * @param {{ identifier: string, mapping: object, targetUrl: string }} ctx
 * @returns {Promise<string>|string} header value; return "" to skip the header.
 */
async function resolveDynamic(field, ctx) {
  // TODO: implement later.
  return "";
}

module.exports = { resolveDynamic };
