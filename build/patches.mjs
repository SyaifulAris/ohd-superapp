/* Pembetulan ke atas alat asal (ohd-superapp-v2.zip). Setiap pembetulan WAJIB sepadan, jika tidak binaan gagal. */
const T = rows => JSON.stringify(rows);
function edit(html, name) {
  const api = {
    rep(a, b, n = 1) { const c = html.split(a).length - 1; if (c !== n) throw new Error(`${name}: jangka ${n} padanan, jumpa ${c}: ${String(a).slice(0, 80)}`); html = html.split(a).join(b); return api; },
    rx(re, b) { if (!re.test(html)) throw new Error(`${name}: tiada padanan ${re}`); re.lastIndex = 0; html = html.replace(re, b); return api; },
    get html() { return html; }
  };
  return api;
}
const note = t => `<div class="ohd-note" style="margin-top:12px;padding:10px 12px;border-radius:10px;background:#fff7e0;color:#5c4300;font-size:.82rem;font-weight:500;text-align:left">${t}</div>`;

export const patches = {
  'Alvarado.html': e => e.rep('if (total < 4)', 'if (total <= 4)'),
  'BMI.html': e => e.rep('bmi < 24.9', 'bmi < 25').rep('bmi < 29.9', 'bmi < 30')
    .rep('<div class="category">${category}</div>', '<div class="category">${category} (WHO)</div><div class="category" style="font-size:.95rem">Asia: ${bmi < 18.5 ? "Underweight" : bmi < 23 ? "Normal" : bmi < 27.5 ? "Overweight (23.0–27.4)" : "Obese (≥27.5)"}</div>'),
  'Epworth.html': e => e.rx(/if \(total >= 0 && total <= 6\)[\s\S]*?else interpretation = '[^']*';/,
    "if (total <= 10) interpretation = 'Normal daytime sleepiness (0–10)'; else if (total <= 12) interpretation = 'Mild excessive daytime sleepiness (11–12)'; else if (total <= 15) interpretation = 'Moderate excessive daytime sleepiness (13–15)'; else interpretation = 'Severe excessive daytime sleepiness (16–24)';"),
  'Framingham_score.html': e => e.rx(/window\.addEventListener\('load', function \(\) \{\s*renderResult\(\);\s*\}\);/, ''),
  'PHQ9.html': e => e
    .rep('"Feeling bad about yourself or that you are a failure"', '"Feeling bad about yourself — or that you are a failure or have let yourself or your family down"')
    .rep('"Trouble concentrating on things"', '"Trouble concentrating on things, such as reading the newspaper or watching television"')
    .rep('"Moving or speaking so slowly or being fidgety"', '"Moving or speaking so slowly that other people could have noticed? Or the opposite — being so fidgety or restless that you have been moving around a lot more than usual"')
    .rep('"Thoughts of being better off dead or hurting yourself"', '"Thoughts that you would be better off dead or of hurting yourself in some way"')
    .rep('<span class="severity">${severity}</span>`;', '<span class="severity">${severity}</span>` + (parseInt(document.querySelector(\'input[name="q8"]:checked\').value, 10) > 0 ? `' +
      note('<strong>Item 9 is positive — assess safety today, whatever the total score.</strong> Talk to the person in private, do not leave them alone if risk is immediate, and refer urgently. Malaysia: 999 · Talian HEAL 15555 · Befrienders KL 03-7627 2929.') + '` : "");'),
  'JSLI.html': e => e.rep('total >= 62 && total <= 85', 'total >= 62')
    .rx(/<span class="severity">\$\{severity\}<\/span>\s*<\/div>/, m => m + note('Cut-offs were published for a 17–85 range, but this form has 20 items (20–100). Treat the band as indicative only.')),
  'WHODAS2.html': e => e.rx(/<span class="severity">\$\{interpretation\}<\/span>\s*<\/div>/, m => m + note('Simple score converted to 0–100: <strong>${((total - 12) / 48 * 100).toFixed(0)}%</strong>. WHO sets no official severity cut-offs for this score, so the band above is indicative only.')),
  'REBA.html': e => e
    .rep('1: [2,3,4,5],\n', '1: [1,2,3,4],\n', count(e, '1: [2,3,4,5],\n'))
    .rep('1: [3,4,5,6],\n', '1: [3,3,5,6],\n', count(e, '1: [3,4,5,6],\n'))
    .rep('8:  { 1:8, 2:8, 3:8, 4:9, 5:9,', '8:  { 1:8, 2:8, 3:8, 4:9, 5:10,', count(e, '8:  { 1:8, 2:8, 3:8, 4:9, 5:9,'))
    .rep('10–20° flexion', '0–20° flexion')
    .rx(/name="upperArm" value="2">(\s*<span class="tile-body">\s*<span class="tile-score">)\+2(<\/span>\s*<span class="tile-label">45–90°)/, 'name="upperArm" value="3">$1+3$2')
    .rx(/name="upperArm" value="3">(\s*<span class="tile-body">\s*<span class="tile-score">)\+3(<\/span>\s*<span class="tile-label">&gt;90°)/, 'name="upperArm" value="4">$1+4$2')
    .rx(/name="legs" value="3">(\s*<span class="tile-body">\s*<span class="tile-score">)\+3/, 'name="legs" value="2">$1+2')
    .rx(/<label class="tile">\s*<input type="radio" name="wrist" value="3">[\s\S]*?<\/label>/, '')
    .rx(/<input type="radio" name="forceA" value="3">(\s*<span class="tile-body">\s*<span class="tile-score">)\+3/, '<input type="checkbox" id="shockA">$1+1')
    .rep("const forceA = getRadio('forceA');", "const forceA = getRadio('forceA') === null ? null : getRadio('forceA') + (getCheck('shockA') ? 1 : 0);")
    .rep('One or more parts held &gt;1 min (static)', 'One condition applies: static &gt;1 min, repeated &gt;4×/min, or rapid large posture changes'),
  'RULA.html': e => e
    .rx(/const tableA = \{[\s\S]*?\n\s*\};/, 'const tableA = (' + (() => {
      const A = ['12222333 22223333 23333344', '23333444 33333444 34444455', '33444455 34444455 44444555', '44444555 44444555 44455566', '55555667 56666777 66677778', '77777889 88888999 99999999'];
      return `r=>{const o={};r.forEach((u,i)=>{o[i+1]={};u.split(" ").forEach((l,j)=>{o[i+1][j+1]={};for(let w=0;w<4;w++)o[i+1][j+1][w+1]=[+l[w*2],+l[w*2+1]];});});return o;})(${T(A)});`;
    })())
    .rx(/const tableB = \{[\s\S]*?\n\s*\};/, 'const tableB = (r=>{const o={};r.forEach((n,i)=>{o[i+1]={};for(let t=0;t<6;t++)o[i+1][t+1]=[+n[t*2],+n[t*2+1]];});return o;})(' +
      T(['132334556677', '232345556777', '333445566777', '555667777788', '777778888888', '888888899999']) + ');'),
  'ROSA.html': e => {
    // Item "+1/+2" ialah tambahan (boleh dipilih serentak), bukan pilihan tunggal
    const add = [['chairHeight', 'Insufficient space under desk', 1], ['chairHeight', 'Non-adjustable', 1], ['panDepth', 'Non-adjustable', 1], ['armrests', 'Hard / damaged surface', 1], ['armrests', 'Too wide', 1], ['armrests', 'Non-adjustable', 1],
      ['backSupport', 'Work surface too high', 1], ['backSupport', 'Back rest non-adjustable', 1], ['monitor', 'Neck twist greater', 1], ['monitor', 'Glare on screen', 1], ['monitor', 'Documents', 1],
      ['telephone', 'Neck and shoulder hold', 2], ['telephone', 'No hands-free', 1], ['mouse', 'Mouse/keyboard on different', 2], ['mouse', 'Pinch grip', 1], ['mouse', 'Palm rest', 1],
      ['keyboard', 'Deviation while', 1], ['keyboard', 'Keyboard too high', 1], ['keyboard', 'Reaching to overhead', 1], ['keyboard', 'Platform non-adjustable', 1]];
    for (const [n, t, v] of add) e.rx(new RegExp(`<input type="radio" name="${n}" value="\\d">(\\s*<span class="option-body">\\s*<span class="option-score">)\\+\\d(</span>\\s*<span class="option-text">${t.replace(/[/]/g, '\\/')})`),
      (_, a, b) => `<input type="checkbox" data-add="${n}" value="${v}">${a}+${v}${b}`);
    e.rep('Too low (below 30°) — too far', 'Too low (below 30°)');
    e.rx(/(<label class="option">\s*<input type="checkbox" data-add="monitor")/, '<label class="option"><input type="checkbox" data-add="monitor" value="1"><span class="option-body"><span class="option-score">+1</span><span class="option-text">Too far (add-on)</span></span></label>\n$1');
    e.rx(/const chairTable = \{[\s\S]*?\/\* =+ HELPERS =+ \*\//, `const G=(rows,r0,c0)=>{const o={};rows.forEach((r,i)=>{o[i+r0]={};[...r].forEach((v,j)=>o[i+r0][j+c0]=+v);});return o;};
      const chairTable = G(['22345678','22345678','33345678','44445678','55556789','66677889','77788999'],2,2);
      // [telefon][monitor]
      const phoneMonitor = G(['11123456','11223456','12233467','22334568','33445678','44556789','55678899'],0,0);
      // [tetikus][papan kekunci]
      const mouseKeyboard = G(['11123456','11234567','12234567','23335678','34455678','45566789','56677889','67788999'],0,0);
      const flip=t=>{const o={};Object.keys(t).forEach(r=>Object.keys(t[r]).forEach(c=>{(o[c]=o[c]||{})[r]=t[r][c];}));return o;};
      const sectionBTable = flip(phoneMonitor), sectionCTable = flip(mouseKeyboard);
      const maxT={};for(let r=0;r<=10;r++){maxT[r]={};for(let c=0;c<=10;c++)maxT[r][c]=Math.max(r,c,1);}
      const peripheralsTable = maxT, finalTable = maxT;
      /* HELPERS */`);
    e.rx(/return el \? parseInt\(el\.value, 10\) : null;/, `if (!el) return null;
      let v = parseInt(el.value, 10); document.querySelectorAll('input[data-add="' + name + '"]:checked').forEach(x => v += parseInt(x.value, 10)); return v;`);
    e.rx(/const r = Math\.max\(0, Math\.min\(10, row\)\);\s*const c = Math\.max\(0, Math\.min\(10, col\)\);/, `const rk = Object.keys(table).map(Number), ck = Object.keys(table[rk[0]]).map(Number);
      const r = Math.max(Math.min(...rk), Math.min(Math.max(...rk), row)), c = Math.max(Math.min(...ck), Math.min(Math.max(...ck), col));`);
    e.rx(/if \(d\.rosaFinal <= 2\) \{[\s\S]*?\} else if \(d\.rosaFinal <= 4\) \{\s*action = '[^']*';\s*cls = '[^']*';\s*\} else if \(d\.rosaFinal <= 6\) \{\s*action = '[^']*';\s*cls = '[^']*';\s*\} else \{\s*action = '[^']*';/,
      `if (d.rosaFinal <= 2) { action = 'Low risk — no immediate action'; cls = 'low'; } else if (d.rosaFinal <= 4) { action = 'Below action level (5) — improve where practical'; cls = 'medium'; } else if (d.rosaFinal <= 6) { action = 'Action level reached (≥5) — assess further as soon as possible'; cls = 'high'; } else { action = 'Well above action level — assess and change immediately';`);
    return e;
  },
  'MMSE.html': e => e
    .rep("scoreBadge.textContent = field.value.trim() !== '' ? '1' : '0';", '')
    .rep("scoreBadge.textContent = '0';", "scoreBadge.textContent = '0'; scoreBadge.setAttribute('role','button'); scoreBadge.tabIndex = 0; scoreBadge.title = 'Tap: 1 = correct, 0 = incorrect'; scoreBadge.style.cssText = 'cursor:pointer;user-select:none;min-width:44px;min-height:44px;display:flex;align-items:center;justify-content:center;border:2px solid #2b6cb0;border-radius:10px'; const flipScore = () => { const on = scoreBadge.textContent !== '1'; scoreBadge.textContent = on ? '1' : '0'; scoreBadge.style.background = on ? '#0b6e69' : ''; scoreBadge.style.color = on ? '#fff' : ''; updateTotal(); }; scoreBadge.addEventListener('click', flipScore); scoreBadge.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); flipScore(); } });")
    .rep("const el = document.getElementById(inp.id);", "const el = document.getElementById('score_' + inp.id);", count(e, "const el = document.getElementById(inp.id);"))
    .rep("if (el && el.value.trim() !== '') count++;", "if (el && el.textContent === '1') count++;")
    .rx(/<div id="sectionsContainer">/, note('Type the answer if you wish, then <strong>tap the score box</strong>: 1 = correct, 0 = incorrect. Typing alone gives no marks.') + '<div id="sectionsContainer">'),
  'IERA_Screening_Tool.html': e => e
    .rx(/(<div class="field">\s*<label for="taskName">)/, '<div class="field"><label for="workerSex">Sex (sets the weight limits)</label><select id="workerSex" style="width:100%;padding:13px;border:1.5px solid #d1d9e6;border-radius:12px;font-size:1rem;background:#fafbfc"><option value="male">Male</option><option value="female">Female</option></select></div>$1')
    .rep('const ex = w > row.male;', "const ex = w > row[document.getElementById('workerSex').value];")
    .rx(/const base = 20;[^\n]*/g, "const base = document.getElementById('workerSex').value === 'female' ? 13 : 20;"),
  'EPC23.html': e => e.rep('jcItems: [5, 9, 3, 12]', 'jcItems: [5, 9, 12]'),
  'LEO26_participants.html': e => e
    .rx(/<span class="summary-label">Risk Band<\/span>\s*<span class="summary-value">\$\{band\}<\/span>/, '<span class="summary-label">Risk status (PRisMA 2024)</span><span class="summary-value">${comp.any ? "HIGH in at least one component" : "LOW"}</span>')
    .rx(/<div class="score-total">\s*<span>Total Score<\/span>\s*<span class="val">\$\{total\} \/ 130<\/span>\s*<\/div>/, '${["JC","WD","JS"].map(k => `<div class="summary-row"><span class="summary-label">${{JC:"Job Control (≥15.5 = high)",WD:"Work Demand (≥7.5 = high)",JS:"Job Support (≤38.5 = high)"}[k]}</span><span class="summary-value">${comp[k]} · ${comp[k + "h"] ? "HIGH" : "LOW"}</span></div>`).join("")}')
    .rx(/const band = riskBand\(total\);/, 'const comp = leoComponents();')
    .rx(/riskBand: riskBand\(total\),/, 'components: leoComponents(),')
    .rx(/function riskBand\(total\) \{/, `function leoComponents() {
      const s = a => a.reduce((t, i) => t + (getAnswer(i) || 0), 0);
      const JC = s([1,2,3,7,8,9,10,11,12,14,16]), WD = s([4,5,6,25,26]), JS = s([13,15,17,18,19,20,21,22,23,24]);
      const o = { JC, WD, JS, JCh: JC >= 15.5, WDh: WD >= 7.5, JSh: JS <= 38.5 }; o.any = o.JCh || o.WDh || o.JSh; return o;
    }
    function riskBand(total) {`),
  'LEO26_Admin.html': e => e
    .rx(/https:\/\/unpkg\.com\/html5-qrcode@2\.3\.8\/html5-qrcode\.min\.js/, '../vendor/html5-qrcode.min.js')
    .rx(/JC: \[1, 2, 3, 12, 13, 14, 15\],[^\n]*/, 'JC: [1,2,3,7,8,9,10,11,12,14,16], // Job Control (11 item)')
    .rx(/WD: \[4, 5, 6, 7, 8, 9, 10, 11, 16, 25, 26\],[^\n]*/, 'WD: [4,5,6,25,26], // Work Demand (5 item)')
    .rx(/JS: \[17, 18, 19, 20, 21, 22, 23, 24\][^\n]*/, 'JS: [13,15,17,18,19,20,21,22,23,24] // Job Support (10 item)'),
  'Cornell_Musculoskeletal_Questionnaire.html': e => e
    .rx(/const score = \(q1 !== null && q2 !== null && q3 !== null\) \? q1 \* q2 \* q3 : 0;/, 'const score = (q1 > 1 && q2 !== null && q3 !== null) ? [0, 0, 1.5, 3.5, 5, 10][q1] * q2 * q3 : 0;')
    .rx(/if \(q1 === null \|\| q2 === null \|\| q3 === null\) \{/, 'if (q1 === null || (q1 > 1 && (q2 === null || q3 === null))) {')
    .rx(/if \(totalScore === 0\) \{\s*riskLabel[\s\S]*?riskClass = 'veryhigh';\s*\}/, "riskClass = 'low'; riskLabel = totalScore === 0 ? 'No reported discomfort' : 'No validated cut-off — act first on the highest-scoring part';"),
  'Snellen.html': e => e
    // Ruang merekod keputusan supaya boleh disimpan dan dihantar
    .rx(/<script>/, '<div class="panel"><div class="panel-title">Step 3 — Record Result / Rekod keputusan</div><div class="opt-label"><label for="patientName">Name / Nama</label></div><input id="patientName" style="width:100%;padding:12px;border:1px solid #cbd5e0;border-radius:10px;font-size:1rem">' + ['vaR|Right eye / Mata kanan', 'vaL|Left eye / Mata kiri', 'vaB|Both eyes / Kedua-dua mata'].map(x => { const [i, l] = x.split('|'); return `<div class="opt-label"><label for="${i}">${l}</label></div><select id="${i}" class="va" style="width:100%;padding:12px;border:1px solid #cbd5e0;border-radius:10px;font-size:1rem;background:#fff"><option value="">—</option>${['6/3 (20/10)', '6/4.5 (20/15)', '6/6 (20/20)', '6/7.5 (20/25)', '6/9 (20/30)', '6/12 (20/40)', '6/15 (20/50)', '6/18 (20/60)', '6/24 (20/80)', '6/30 (20/100)', '6/60 (20/200)', '< 6/60'].map(o => `<option>${o}</option>`).join('')}</select>`; }).join('') + '<div class="opt-label"><label for="vaC">Correction / Pembetulan</label></div><select id="vaC" class="va" style="width:100%;padding:12px;border:1px solid #cbd5e0;border-radius:10px;font-size:1rem;background:#fff"><option>Without glasses / Tanpa cermin mata</option><option>With glasses or lenses / Dengan cermin mata</option></select><div class="result" id="vaResult" style="margin-top:12px;font-weight:600"></div></div><script>document.querySelectorAll(".va").forEach(s => s.addEventListener("change", () => { const v = i => document.getElementById(i).value, r = document.getElementById("vaResult"), a = [["Right / Kanan", v("vaR")], ["Left / Kiri", v("vaL")], ["Both / Kedua-dua", v("vaB")]].filter(x => x[1]); r.classList.toggle("show", a.length > 0); r.innerHTML = a.length ? "<div class=\\"score-line\\">" + a.map(x => x.join(": ").replace("<", "&lt;")).join(" · ") + "</div><div>" + v("vaC") + "</div>" : ""; }));</script>\n<script>')
    .rep('const fontSizePx = Math.max(8, Math.min(heightPx, 200));', "const cap = (() => { const c = document.createElement('canvas').getContext('2d'); c.font = '700 200px Arial, Helvetica, sans-serif'; const m = c.measureText('E').actualBoundingBoxAscent; return m ? m / 200 : 0.716; })(); const fontSizePx = (type === 'alphabet' || type === 'numbers') ? heightPx / cap : heightPx;")
    .rep('<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">', '<svg viewBox="10 10 80 80" xmlns="http://www.w3.org/2000/svg">')
    .rep("span.className = 'optotype';", "span.className = 'optotype'; span.style.fontFamily = 'Arial, Helvetica, sans-serif'; span.style.fontWeight = '700';", 2)
    // Kad 85.6 mm lebih lebar daripada skrin telefon: guna sisi pendek (53.98 mm)
    .rx(/<strong>standard credit card<\/strong>[^<]*/, '<strong>standard bank card, short side</strong> (53.98 mm) against the bar below, left edge to left edge. ')
    .rep('const targetPx = 85.6 * pxPerMm;', 'const targetPx = 53.98 * pxPerMm;')
    .rep('<div class="cal-labels">', '<div class="cal-labels" style="display:none">').rep('<div class="cal-ticks">', '<div class="cal-ticks" style="display:none">')
    .rep('Math.abs(beta) > 10 || Math.abs(gamma) > 10', 'Math.abs(Math.abs(beta) - 90) > 15 && Math.min(Math.abs(gamma), Math.abs(90 - Math.abs(gamma))) > 15')
};
function count(e, s) { const n = e.html.split(s).length - 1; if (!n) throw new Error('tiada padanan: ' + s); return n; }
export function patch(name, html) {
  html = html.replace(/\r\n/g, '\n');
  const e = edit(html, name); if (patches[name]) patches[name](e);
  return e.html.replace('</head>', '<style>@media screen{body{padding-bottom:96px!important}}</style></head>');
}
