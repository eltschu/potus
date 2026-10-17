const { pathToFileURL } = require('node:url');
function isTrustedRenderer(url, entryPath) {
  try { const candidate = new URL(url); candidate.hash = ''; return candidate.href === pathToFileURL(entryPath).href; }
  catch { return false; }
}
function isSafeExternalUrl(value) {
  try { const url = new URL(value); return ['https:', 'http:', 'mailto:'].includes(url.protocol) && !url.username && !url.password; }
  catch { return false; }
}
module.exports = { isTrustedRenderer, isSafeExternalUrl };