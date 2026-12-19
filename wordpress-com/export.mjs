// Generate a local, pages-only WXR 1.2 file using the WordPress export format.
// https://developer.wordpress.org/reference/functions/export_wp/
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--check')) {
  throw new Error('Usage: node export.mjs [--check]');
}

const file = name => new URL(name, import.meta.url);
const read = name => readFileSync(file(name), 'utf8');
const site = JSON.parse(read('site.json'));
const forms = JSON.parse(read('forms.json'));
const formNames = new Map(forms.map(form => [form.id, form.title]));
const usedForms = new Set();
let placeholderCount = 0;
const pages = new Map(site.pages.map(page => [page.id, page]));
const output = 'cozywatch-pages.xml';

if (pages.size !== site.pages.length || !pages.has(site.page_on_front)) {
  throw new Error('Check the page IDs and home page in site.json.');
}
if (formNames.size !== forms.length) throw new Error('Duplicate form ID in forms.json.');

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const cdata = text => '<![CDATA[' + text.replaceAll(']]>', ']]]]><![CDATA[>') + ']]>';
const rssDate = date => new Date(date + 'Z').toUTCString().replace('GMT', '+0000');

function draftContent(page) {
  if (!/^pages\/[a-z0-9_-]+\.html$/i.test(page.file)) throw new Error('Invalid page path in site.json.');
  const body = read(page.file).replace(/<!--\s+wp:jetpack\/contact-form\s+(\{.*?\})\s+\/-->/g, (_, attrs) => {
    const { ref } = JSON.parse(attrs);
    const title = formNames.get(ref);
    if (!title) throw new Error('Unknown Jetpack form in ' + page.file);
    usedForms.add(ref);
    placeholderCount++;
    // A site-local Jetpack ID could point to a different form on the destination.
    return '<!-- wp:paragraph -->\n<p><strong>Form placeholder</strong> — ' + escape(title)
      + ' (original ID ' + ref + '). Replace this paragraph with your own Jetpack form.</p>\n<!-- /wp:paragraph -->';
  });
  if (/<!--\s*\/?wp:jetpack\/contact-form\b/.test(body)) {
    throw new Error('Unresolved Jetpack form in ' + page.file);
  }
  return body;
}

// Keep parents ahead of their children even if someone reorders the manifest.
const ordered = new Set();
const visiting = new Set();
function visit(page) {
  if (ordered.has(page)) return;
  if (!Number.isSafeInteger(page.id) || page.id < 1 || !Number.isSafeInteger(page.menu_order)
    || visiting.has(page) || (page.parent !== 0 && !pages.has(page.parent))) {
    throw new Error('Invalid page ID, parent or order for ' + page.file);
  }
  visiting.add(page);
  if (page.parent) visit(pages.get(page.parent));
  visiting.delete(page);
  ordered.add(page);
}
site.pages.forEach(visit);

function item(page) {
  // The snapshot records UTC modification times and has no separate creation times.
  const date = page.modified.replace('T', ' ');
  if (new Date(page.modified + 'Z').toISOString() !== page.modified + '.000Z') {
    throw new Error('Invalid modification date for ' + page.file);
  }
  return `    <item>
      <title>${cdata(page.title)}</title>
      <link>${escape(site.origin + page.path)}</link>
      <pubDate>${rssDate(page.modified)}</pubDate>
      <dc:creator>cozywatch-import</dc:creator>
      <guid isPermaLink="false">${escape(site.origin)}/?page_id=${page.id}</guid>
      <description></description>
      <content:encoded>${cdata(draftContent(page))}</content:encoded>
      <excerpt:encoded>${cdata(page.excerpt)}</excerpt:encoded>
      <wp:post_id>${page.id}</wp:post_id>
      <wp:post_date>${date}</wp:post_date>
      <wp:post_date_gmt>${date}</wp:post_date_gmt>
      <wp:post_modified>${date}</wp:post_modified>
      <wp:post_modified_gmt>${date}</wp:post_modified_gmt>
      <wp:comment_status>${cdata(page.comment_status)}</wp:comment_status>
      <wp:ping_status>closed</wp:ping_status>
      <wp:post_name>${cdata(page.slug)}</wp:post_name>
      <wp:status>draft</wp:status>
      <wp:post_parent>${page.parent}</wp:post_parent>
      <wp:menu_order>${page.menu_order}</wp:menu_order>
      <wp:post_type>page</wp:post_type>
      <wp:post_password></wp:post_password>
      <wp:is_sticky>0</wp:is_sticky>
    </item>`;
}

const items = Array.from(ordered, item);
if (usedForms.size !== forms.length) throw new Error('Missing form placeholder. Check forms.json.');
const lastModified = site.pages.map(page => page.modified).sort().at(-1);
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:excerpt="http://wordpress.org/export/1.2/excerpt/"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:wp="http://wordpress.org/export/1.2/">
  <channel>
    <title>${escape(site.blogname)}</title>
    <link>${escape(site.origin)}</link>
    <description>${escape(site.blogdescription)}</description>
    <pubDate>${rssDate(lastModified)}</pubDate>
    <language>${escape(site.language.replace('_', '-'))}</language>
    <wp:wxr_version>1.2</wp:wxr_version>
    <wp:base_site_url>${escape(site.origin)}</wp:base_site_url>
    <wp:base_blog_url>${escape(site.origin)}</wp:base_blog_url>
${items.join('\n')}
  </channel>
</rss>
`;

if (/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(xml)) {
  throw new Error('The snapshot contains characters that XML 1.0 cannot represent.');
}
if (args[0] === '--check') {
  if (read(output) !== xml) throw new Error('The export is out of date. Run export.mjs to regenerate it.');
} else {
  writeFileSync(file(output), xml);
}
console.log(args.length ? 'Verified' : 'Wrote', output, '—', items.length, 'draft pages and',
  placeholderCount, 'form placeholders for', usedForms.size, 'unique forms.');
