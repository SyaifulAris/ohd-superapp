// Bina dist/ : web + alat asal (dari zip) yang telah dibetulkan + ikon + service worker
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { patch, patches } from './patches.mjs'; import { Resvg } from '@resvg/resvg-js'; import subsetFont from 'subset-font';
const root = path.resolve(import.meta.dirname, '..'), dist = path.join(root, 'dist'), tmp = path.join(root, '.src');
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json')));
fs.rmSync(dist, { recursive: true, force: true }); fs.rmSync(tmp, { recursive: true, force: true });
fs.cpSync(path.join(root, 'web'), dist, { recursive: true });
execFileSync('unzip', ['-q', path.join(root, 'ohd-superapp-v2.zip'), 'app/src/main/assets/web/*', '-d', tmp]);
const src = path.join(tmp, 'app/src/main/assets/web'), names = fs.readdirSync(src).filter(f => f.endsWith('.html'));
for (const n of Object.keys(patches)) if (!names.includes(n)) throw new Error('fail asal hilang: ' + n);
fs.mkdirSync(path.join(dist, 'tools')); for (const n of names) fs.writeFileSync(path.join(dist, 'tools', n), patch(n, fs.readFileSync(path.join(src, n), 'utf8')));
fs.mkdirSync(path.join(dist, 'vendor')); fs.copyFileSync(path.join(root, 'node_modules/html5-qrcode/html5-qrcode.min.js'), path.join(dist, 'vendor/html5-qrcode.min.js'));
fs.copyFileSync(path.join(root, 'node_modules/jspdf/dist/jspdf.umd.min.js'), path.join(dist, 'vendor/jspdf.umd.min.js'));
fs.mkdirSync(path.join(dist, 'fonts')); let chars = '–—‘’“”•…≤≥≈≠±×÷°²³µ√∞→←↑↓✓✔✗★☆●■−′″№₂€'; for (let i = 32; i < 384; i++) if (i < 127 || i > 159) chars += String.fromCharCode(i);
for (const [f, o] of [['DejaVuSans', 'ohd'], ['DejaVuSans-Bold', 'ohd-b']]) fs.writeFileSync(path.join(dist, 'fonts', o + '.ttf'), await subsetFont(fs.readFileSync(path.join(root, 'node_modules/dejavu-fonts-ttf/ttf', f + '.ttf')), chars, { targetFormat: 'sfnt' }));
fs.mkdirSync(path.join(dist, 'icons')); const svg = fs.readFileSync(path.join(root, 'build/icon.svg'), 'utf8');
const png = (f, w, r, s) => fs.writeFileSync(f, new Resvg(svg.replace('__R__', r).replace('__S__', s), { fitTo: { mode: 'width', value: w } }).render().asPng());
for (const [f, w, r, s] of [['icon-192', 192, 96, 1], ['icon-512', 512, 96, 1], ['maskable-512', 512, 0, .8], ['icon-180', 180, 0, .95]]) png(path.join(dist, 'icons', f + '.png'), w, r, s);
fs.mkdirSync(path.join(root, 'desktop/build'), { recursive: true }); png(path.join(root, 'desktop/build/icon.png'), 512, 96, 1);
const mip = path.join(root, 'android/app/src/main/res/mipmap-xxxhdpi'); fs.mkdirSync(mip, { recursive: true }); png(path.join(mip, 'ic_launcher.png'), 192, 36, 1); png(path.join(mip, 'ic_fg.png'), 432, 0, .62);
// Ikon Lucide (lesen ISC) yang digunakan sahaja
const ICONS = {"slm": "audio-lines", "lux": "lightbulb", "wbgt": "thermometer-sun", "dose": "ear", "chem": "flask-conical", "apims": "wind", "IERA_Screening_Tool": "clipboard-check", "REBA": "person-standing", "RULA": "biceps-flexed", "ROSA": "armchair", "Cornell_Musculoskeletal_Questionnaire": "bone", "niosh": "package", "LEO26_participants": "brain", "LEO26_Admin": "qr-code", "EPC23": "building-2", "JSLI": "gauge", "PHQ9": "heart-handshake", "gad7": "annoyed", "audio": "audio-waveform", "Snellen": "eye", "BMI": "scale", "Framingham_score": "heart-pulse", "Stopbang": "moon", "Epworth": "bed", "WHODAS2": "accessibility", "MMSE": "puzzle", "IPSS": "droplets", "Alvarado": "stethoscope", "hirarc": "triangle-alert", "stats": "chart-column", "_tools": "layout-grid", "_records": "folder-open", "_settings": "settings", "ffw": "briefcase-medical", "ffwe": "user-check", "od": "microscope", "_wa": "message-circle", "_share": "share-2", "_pdf": "file-down", "_print": "printer", "_mail": "mail"};
fs.writeFileSync(path.join(dist, 'js/icons.js'), 'window.OHDIcons=' + JSON.stringify(Object.fromEntries(Object.entries(ICONS).map(([k, f]) => [k, fs.readFileSync(path.join(root, 'node_modules/lucide-static/icons', f + '.svg'), 'utf8').replace(/<!--[\s\S]*?-->/, '').replace(/[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>[\s\S]*/, '').replace(/\s+/g, ' ').trim()]))) + ';');
const core = path.join(dist, 'js/core.js'); fs.writeFileSync(core, fs.readFileSync(core, 'utf8').replace('__VERSION__', version));
const files = fs.readdirSync(dist, { recursive: true, withFileTypes: true }).filter(d => d.isFile() && d.name !== 'sw.js').map(d => path.relative(dist, path.join(d.parentPath, d.name)).replaceAll('\\', '/')).sort();
const h = createHash('sha256'); files.forEach(f => h.update(fs.readFileSync(path.join(dist, f))));
const sw = path.join(dist, 'sw.js'); fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace('__VERSION__', version).replace('__HASH__', h.digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(['./', ...files])));
fs.writeFileSync(path.join(dist, '.nojekyll'), ''); fs.rmSync(tmp, { recursive: true, force: true }); console.log(`dist/ siap: ${files.length} fail, v${version}`);
