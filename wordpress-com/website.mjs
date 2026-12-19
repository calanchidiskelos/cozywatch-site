// Prepare the live Website page AFTER exporting the site. Never export this
// generated markup again: that would nest an entire previous export in the next.
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const website = read('pages/website.html');
const xml = read('cozywatch-pages.xml');

function replaceSlot(body, marker, replacement) {
  const match = body.match(marker);
  if (!match || body.indexOf(match[0]) !== body.lastIndexOf(match[0])) {
    throw new Error('Expected exactly one ' + marker);
  }
  return body.replace(marker, () => replacement);
}

function publishedPage(href) {
  // Protect nested scripts, Gutenberg delimiters and shortcodes from being
  // interpreted by WordPress or the browser. The textarea decodes them once.
  const entities = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '[':'&#91;', ']':'&#93;'};
  const escaped = xml.replace(/[&<>\[\]]/g, ch => entities[ch]);
  let body = replaceSlot(website, /id="website-download" href="[^"]+"/,
    'id="website-download" href="' + href + '" download="cozywatch-site.zip"');
  body = replaceSlot(body, /<p class="cw-xml-original">.*<\/p>\n/, '');
  body = replaceSlot(body, /<div class="cw-xml-reader" hidden>/, '<div class="cw-xml-reader">');
  return replaceSlot(body, /<\/textarea><\/pre>/, escaped + '</textarea></pre>');
}

const arg = process.argv[2];
if (!arg || process.argv.length !== 3) {
  throw new Error('Usage: node website.mjs --check | path/to/site.zip | https://your-site/path/site.zip');
}
if (arg === '--check') {
  const body = publishedPage('data:application/zip;base64,UEs=');
  const text = body.match(/<textarea\b[^>]*>([\s\S]*?)<\/textarea>/)?.[1];
  const decoded = text?.replaceAll('&#91;', '[').replaceAll('&#93;', ']')
    .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  if (decoded !== xml || /[<>\[\]]/.test(text) || !xml.startsWith('<?xml ')
    || !body.includes('download="cozywatch-site.zip"') || body.includes('<p class="cw-xml-original">')
    || /github(?:usercontent)?\.com/i.test(body)) {
    throw new Error('Check the embedded export, the ZIP link and the Website template');
  }
  console.log('Verified the full Website XML panel:', Buffer.byteLength(xml), 'bytes');
} else if (arg.startsWith('https://')) {
  const url = new URL(arg);
  if (url.origin !== new URL(JSON.parse(read('site.json')).origin).origin ||
    !/^\/[\w./%~-]+\.zip$/i.test(url.pathname) || url.username || url.password || url.search || url.hash) {
    throw new Error('Use a public ZIP on the site in site.json');
  }
  process.stdout.write(publishedPage(url.href));
} else {
  const zip = readFileSync(arg);
  if (extname(arg).toLowerCase() !== '.zip' || zip.readUInt32LE(0) !== 0x04034b50) {
    throw new Error('Expected a ZIP file with the public site source');
  }
  process.stdout.write(publishedPage('data:application/zip;base64,' + zip.toString('base64')));
}
