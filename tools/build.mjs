// Optional step: writes the text of site-data.js into the HTML files.
//   node tools/build.mjs           write
//   node tools/build.mjs --check   only report, change nothing
// The site works without this step. It helps search engines, link previews and visitors without JavaScript.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), only = process.argv.includes('--check');
const file = f => path.join(root, f), read = f => readFileSync(file(f), 'utf8'), problems = [];

// the same scripts that run in the browser
const box = { window: {}, console }; box.globalThis = box; vm.createContext(box);
for (const f of ['site-data.js', 'assets/data/results.js', 'assets/js/render.js']) { try { vm.runInContext(read(f), box, { filename: f }); } catch (e) { console.error(`${f}: ${e.message}\nCheck the quotes and commas near the line shown above.`); process.exit(1); } }
const { SITE_DATA: D, RESULTS, SiteRender } = box.window, { esc, hash, parts } = SiteRender;

/* ---------- checks of the data file ---------- */
const site = D.site.url.replace(/\/?$/, '/'), ids = new Set([...D.projects.filter(p => p.enabled !== false).map(p => p.id), ...read('resume.html').matchAll(/ id="([^"]+)"/g)].map(m => (Array.isArray(m) ? m[1] : m)));
for (const z of D.zones) for (const l of [z.link, ...z.stops.map(s => s.link)]) { const [page, id] = l.href.split('#'); if (!existsSync(file(page))) problems.push(`link "${l.label}": no file ${page}`); else if (id && !ids.has(id)) problems.push(`link "${l.label}": there is no section or enabled project "${id}" in ${page}`); }
if (D.zones.length !== 3 || D.zones.some(z => z.stops.length !== 3)) problems.push('the 3D plant needs exactly three zones with three stops each');
for (const list of [D.contacts, D.learning, D.more]) for (const l of list) { if (l.enabled !== false && !/^(https:\/\/|mailto:)/.test(l.url)) problems.push(`link "${l.label}": the address must start with https:// or mailto:`); }

/* ---------- pre-rendered parts ---------- */
const OPEN = '<!--part-->', CLOSE = '<!--/part-->';
function fill(html, name) {
  return html.replace(/(<[a-z]+[^>]*?\sdata-part="([a-zA-Z0-9]+)")(?: data-hash="[a-z0-9]*")?([^>]*>)(?:<!--part-->[\s\S]*?<!--\/part-->)?/g, (all, a, part, b) => { if (!parts[part]) { problems.push(`${name}: unknown part ${part}`); return all; } const inner = parts[part](D, RESULTS); return `${a} data-hash="${hash(inner)}"${b}${OPEN}${inner}${CLOSE}`; });
}
const meta = (html, title, url) => html
  .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`)
  .replace(/(<meta name="description" content=")[^"]*/, (m, a) => a + esc(D.site.description))
  .replace(/(<link rel="canonical" href=")[^"]*/, (m, a) => a + esc(url))
  .replace(/(<meta property="og:title" content=")[^"]*/, (m, a) => a + esc(title))
  .replace(/(<meta property="og:description" content=")[^"]*/, (m, a) => a + esc(D.site.description))
  .replace(/(<meta property="og:url" content=")[^"]*/, (m, a) => a + esc(url))
  .replace(/(<meta property="og:image" content=")[^"]*/, (m, a) => a + esc(site + 'assets/img/preview.jpg'));

const out = {
  'index.html': meta(fill(read('index.html'), 'index.html'), D.site.title, site),
  'resume.html': meta(fill(read('resume.html'), 'resume.html'), `Résumé | ${D.person.name}`, site + 'resume.html'),
  '404.html': read('404.html').replace(/(<a data-home href=")[^"]*/, (m, a) => a + esc(site)).replace(/(<a data-resume href=")[^"]*/, (m, a) => a + esc(site + 'resume.html'))
};
for (const [name, html] of Object.entries(out)) { const same = html === read(name); if (!same && !only) writeFileSync(file(name), html); console.log(`${name}: ${same ? 'up to date' : only ? 'differs from site-data.js' : 'updated'}`); }
if (problems.length) { console.log('\nPlease check:\n- ' + problems.join('\n- ')); process.exitCode = 1; } else console.log('Links between the plant and the résumé: ok');
