import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const location = file => new URL(file, import.meta.url);
const read = (file, binary = false) => readFileSync(location(file), binary ? null : 'utf8');
const sha256 = value => createHash('sha256').update(value).digest('hex');

function verify(read, hash, byteLength, assets) {
  function check(condition, message) {
    if (!condition) throw new Error(message);
  }
  const parse = file => JSON.parse(read(file));
  const site = parse('site.json');
  const pages = new Map(site.pages.map(p => [p.path, p]));
  const forms = parse('forms.json');
  const modes = parse('workshop.json');
  const retiredMode = /cozy[\s_-]*chaos/i;
  for (const [source, data] of Object.entries({site, forms, modes, assets})) {
    check(!retiredMode.test(JSON.stringify(data)), 'Retired Workshop mode in ' + source);
  }
  for (const directory of ['pages', 'downloads', 'images']) {
    check(!readdirSync(location(directory)).some(name => retiredMode.test(name)),
      'Retired Workshop file in ' + directory);
  }
  const byId = id => site.pages.find(p => p.id === id);
  const label = item => {
    const date = new Date(item.release_date + 'T00:00:00Z');
    check(Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === item.release_date,
      'Invalid release date for ' + item.file);
    return 'Version ' + item.version + ' · ' + date.toLocaleDateString('en-GB', {
      day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
    });
  };
  check(new Set(assets.map(a => a.id)).size === assets.length, 'Duplicate media ID');
  check(new Set(assets.map(a => a.file)).size === assets.length, 'Duplicate media filename');
  check(pages.size === site.pages.length && new Set(site.pages.map(p => p.id)).size === pages.size, 'Duplicate page');
  check(pages.get('/')?.id === site.page_on_front, 'Front page mismatch');
  const bodies = new Map();
  const usedForms = new Set();
  const supportForms = new Map();
  const formRefs = body => Array.from(
    body.matchAll(/<!--\s+wp:jetpack\/contact-form\s+(\{.*?\})\s+\/-->/g),
    m => JSON.parse(m[1]).ref
  );
  for (const page of site.pages) {
    const parent = page.parent ? byId(page.parent)?.path : '/';
    if (page.path !== '/') check(page.path === parent + page.slug + '/', 'Unexpected permalink ' + page.slug);
    const body = read(page.file);
    check(body.startsWith('<!-- wp:'), page.file + ' has no blocks');
    bodies.set(page.path, body);
    for (const id of formRefs(body)) {
      check(forms.some(f => f.id === id && f.fields.length), 'Missing form ' + id);
      usedForms.add(id);
      supportForms.set(page.id, id);
    }
  }
  check(forms.length === usedForms.size, 'Unreferenced form');
  const nav = read(site.navigation.file);
  const links = [...nav.matchAll(/<!-- wp:navigation-link (\{.*?\}) \/-->/g)].map(m => JSON.parse(m[1]));
  check(links.length && links.every(l => pages.get(l.url)?.id === l.id), 'Check menu IDs');
  const templates = site.templates.map(t => read(t.file)).join('\n');
  check(templates.includes('"ref":' + site.navigation.id + '}') || templates.includes('"ref":' + site.navigation.id + ','), 'Check header menu');
  check(parse('global-styles.json').settings.layout.contentSize, 'Missing layout');
  check(read('additional.css').includes('#get-code textarea.cw-code-source'), 'Missing script layout');
  const menus = templates + '\n' + nav;
  for (const [path, body] of [...bodies, ['/', menus]]) {
    check(!retiredMode.test(body), 'Retired Workshop reference in ' + path);
    const html = body.replace(/<(textarea|script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
    for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const href = m[1];
      check(!/(?:twitch|kick)-switcher/i.test(href), 'Old app link in ' + path);
      if (assets.some(a => a.url === href || a.url === site.origin + href)) continue;
      if (!href.startsWith('/') && !href.startsWith('#') && !href.startsWith(site.origin + '/')) continue;
      const [dest, anchor] = href.replace(site.origin, '').split('#');
      const target = bodies.get(dest || path);
      check(target, 'Missing page ' + href);
      if (anchor) check((target + menus).includes('id="' + anchor + '"'), 'Missing anchor ' + href);
    }
  }
  const hub = bodies.get('/overwatch/') || '';
  const cards = [...hub.matchAll(/<a\b[^>]*\shref\s*=\s*["']([^"']+)["']/gi)];
  const modePath = '/overwatch/cozywatch/';
  check(cards.length === 1 && [modePath, site.origin + modePath].includes(cards[0][1]),
    'Overwatch must link only to Cozywatch');
  check(modes.length === 1 && byId(modes[0].page_id)?.path === modePath, 'Expected only the Cozywatch Workshop mode');
  for (const mode of modes) {
    const page = byId(mode.page_id);
    check(page, 'Missing Workshop page for ' + mode.file);
    const body = bodies.get(page.path);
    const media = assets.find(a => a.id === mode.media_id);
    const name = page.slug + '.txt';
    check(page.slug === 'cozywatch' && mode.file === 'downloads/' + name,
      'Unexpected Workshop path ' + mode.file);
    check(media?.file === mode.file && media.mime_type === 'text/plain' && media.origin === 'repository' &&
      media.sha256 === mode.sha256 && media.bytes === mode.bytes, 'Workshop metadata mismatch for ' + name);
    check(body.includes('<code>' + mode.code + '</code>') && body.includes(label(mode)), 'Wrong code or version for ' + name);
    check(body.split('id="get-code"').length === 2 && body.includes('id="workshop-support"'), 'Workshop layout mismatch');
    check(body.includes('href="' + media.url + '" download="' + name + '"'), 'Missing direct download for ' + name);
    const fields = forms.find(f => f.id === mode.form_id)?.fields;
    const value = key => fields?.find(f => f.type === 'hidden' && f.name === key)?.value;
    check(supportForms.get(page.id) === mode.form_id && value('Workshop mode') === page.title &&
      value('Workshop version') === mode.version, 'Wrong Workshop support form for ' + name);
    const match = body.match(/<pre\b[^>]*><textarea class="cw-code-source"[^>]*>([\s\S]*?)<\/textarea><\/pre>/);
    check(match, 'Missing protected script in ' + name);
    // Decode the entities written by Cozywatch Downloads once, preserving literal entity-like text in the source.
    const entities = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#039': "'", '#39': "'", '#91': '[', '#93': ']'};
    let code = match[1].replace(/&(amp|lt|gt|quot|apos|#039|#39|#91|#93);/g, (_, key) => entities[key]);
    const crlf = mode.line_endings === 'CRLF';
    check((crlf || mode.line_endings === 'LF') && body.includes('})("' + page.slug + '-script-panel","' + name + '",' + crlf + ');'),
      'Check line endings for ' + name);
    code = code.replace(/\r?\n/g, crlf ? '\r\n' : '\n');
    check(byteLength(code) === mode.bytes && hash(code) === mode.sha256, 'Embedded script differs from ' + mode.file);
  }
  check(bodies.get('/chrome-extensions/').includes('url=' + site.origin + '/app/'), 'Old URL mismatch');
  // The publisher embeds the current export and supplies the ZIP after packaging.
  const website = bodies.get('/website/');
  check(website && bodies.get('/app/')?.includes('href="/website/"'), 'Missing Cozywatch Website page or app card');
  check(!/github(?:usercontent)?\.com/i.test(website) && website.includes('id="website-download"'),
    'Website downloads must stay on the site');
  check(website.includes('id="get-code"') && website.includes('data-copy="xml"') &&
    website.includes('download="cozywatch-pages.xml"') &&
    /<pre\b[^>]*><textarea class="cw-code-source"[^>]*readonly wrap="off"[^>]*><\/textarea><\/pre>/.test(website),
    'Missing Workshop-style XML panel or recursive copy of the export');
  const support = website.match(/<details\b[^>]*>\s*<summary\b[^>]*>\s*Support\s*<\/summary>([\s\S]*?)<\/details>/i);
  const feedback = supportForms.get(pages.get('/feedback/')?.id);
  check(feedback !== undefined && support && formRefs(support[1]).includes(feedback),
    'Website Support must use the Feedback form');
  const appSlugs = new Set(['streamturn', 'cozymusiccleaner']);
  for (const entry of assets) {
    if (entry.origin === 'wordpress-download') {
      const page = byId(entry.page_id);
      check(page && appSlugs.delete(page.slug) && entry.mime_type === 'application/zip', 'Unexpected app: ' + entry.file);
      const app = bodies.get(page.path);
      check(website.includes(page.title + ' ' + entry.version), 'Update the bundled app version for ' + page.slug);
      const filename = page.slug === 'streamturn' ? 'streamturn-' + entry.version + '-linux-x64.zip'
        : 'CozyMusicCleaner-' + entry.version + '-English.zip';
      check(/^\d+\.\d+\.\d+$/.test(entry.version) && entry.file === 'downloads/' + filename &&
        /^https:\/\/cozywatch\.org\/wp-content\/uploads\/\d{4}\/\d{2}\/[^/]+$/.test(entry.url) && entry.url.endsWith('/' + filename),
        'Unexpected package URL for ' + page.slug);
      check(bodies.get('/app/').includes('href="' + page.path + '"'), 'Missing app card for ' + page.slug);
      check(app.includes('href="' + entry.url + '" download="' + filename + '"') &&
        app.includes(entry.sha256) && app.includes(label(entry)), 'Check app download for ' + page.slug);
      check(supportForms.get(page.id) === entry.form_id && app.includes('id="' + page.slug + '-support"'),
        'Check app support for ' + page.slug);
    } else {
      const bytes = read(entry.file, true);
      check(byteLength(bytes) === entry.bytes && hash(bytes) === entry.sha256, 'Media mismatch ' + entry.file);
    }
  }
  check(!appSlugs.size, 'Missing app download ' + [...appSlugs].join(', '));
  return {pages: pages.size, forms: usedForms.size, scripts: modes.length, media: assets.length};
}

const assets = JSON.parse(read('media.json'));
console.log('Snapshot:', verify(read, sha256, Buffer.byteLength, assets));

const checkLive = process.argv.includes('--downloads');
for (const asset of assets) {
  if (asset.origin !== 'wordpress-download') continue;
  const url = new URL(asset.url);
  const filename = url.pathname.split('/').pop();
  const present = existsSync(location(asset.file));
  function verifyZip(bytes) {
    if (bytes.length !== asset.bytes || sha256(bytes) !== asset.sha256 ||
      bytes.readUInt32LE(0) !== 0x04034b50) throw new Error('Invalid archive: ' + filename);
  }
  if (present) {
    verifyZip(read(asset.file, true));
    console.log('Verified bundled app:', filename, asset.bytes, asset.sha256);
  } else if (!checkLive) {
    throw new Error('Missing bundled app: ' + filename + '. Restore it with --downloads before packaging.');
  }
  if (checkLive) {
    const response = await fetch(url, {redirect: 'error', signal: AbortSignal.timeout(180000)});
    if (!response.ok) throw new Error('Download failed: HTTP ' + response.status);
    const bytes = Buffer.from(await response.arrayBuffer());
    verifyZip(bytes);
    if (!present) writeFileSync(location(asset.file), bytes, {flag: 'wx'});
    console.log(present ? 'Verified live app:' : 'Restored verified app:', filename);
  }
}
