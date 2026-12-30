import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
(0, eval)(fs.readFileSync(new URL('../web/js/engines.js', import.meta.url), 'utf8')); const E = globalThis.OHDEngine;
const near = (a, b, t = .05) => assert.ok(Math.abs(a - b) <= t, `${a} != ${b}`);
test('bunyi: 85 dB 8 jam = 100%, 88 dB 4 jam = 100%', () => {
  near(E.noise([{ db: 85, h: 8 }]).dose, 100); near(E.noise([{ db: 85, h: 8 }]).lex, 85, .001);
  near(E.noise([{ db: 88, h: 4 }]).dose, 100); near(E.noise([{ db: 88, h: 4 }]).lex, 85, .02);
  assert.equal(E.noise([{ db: 85, h: 8 }]).overNEL, false); assert.equal(E.noise([{ db: 86, h: 8 }]).overNEL, true);
  assert.equal(E.noise([{ db: 83, h: 8 }]).excessive, true); assert.equal(E.noise([{ db: 70, h: 8 }], 141).overNEL, true); near(E.allowedHours(94), 1, .001);
});
test('audiometri STS & kecacatan pendengaran', () => {
  const b = { 500: 5, 1000: 5, 2000: 5, 3000: 10, 4000: 10 }, c = { 500: 5, 1000: 10, 2000: 15, 3000: 20, 4000: 20 };
  assert.deepEqual(E.audio(b, c), { shift: 10, sts: true, hiAvg: 12.5, impairment: false });
  assert.equal(E.audio(b, { 500: 25, 1000: 25, 2000: 25, 3000: 25, 4000: 30 }).impairment, true);
});
test('WBGT', () => {
  const o = { tnwb: 26.5, tg: 33, tdb: 32, caf: 0, rate: 1, alloc: 100 };
  const r = E.wbgt(o); near(r.raw, 28.45, .001); assert.equal(r.level, 'high'); assert.equal(r.best, 75);
  near(E.wbgt({ ...o, solar: true }).raw, 28.35, .001); assert.equal(E.wbgt({ ...o, rate: 2 }).level, 'na');
  near(E.wbgtEstimate(30, 70), 32.6, .3);
});
test('HIRARC', () => { assert.equal(E.hirarc(3, 5).level, 'high'); assert.equal(E.hirarc(1, 5).level, 'mid'); assert.equal(E.hirarc(2, 2).level, 'low'); });
test('NIOSH: keadaan ideal = 23 kg', () => {
  near(E.niosh({ L: 23, H: 25, V: 75, D: 25, A: 0, F: .2, dur: 1, C: 'good' }).rwl, 23, .001);
  const r = E.niosh({ L: 20, H: 50, V: 75, D: 25, A: 45, F: 1, dur: 8, C: 'poor' }); near(r.rwl, 23 * .5 * .856 * .75 * .9, .001);
  assert.equal(E.niosh({ L: 5, H: 30, V: 50, D: 30, A: 0, F: 16, dur: 1, C: 'good' }).li, Infinity);
});
test('kimia & statistik', () => {
  const c = E.chem([{ name: 'a', pel: 50, s: [[100, 2], [25, 6]] }, { name: 'b', pel: 100, s: [[20, 8]] }]);
  near(c.rows[0].twa, 43.75, .001); near(c.index, 1.075, .001);
  const s = E.stats({ acc: 4, emp: 200, hrs: 400000, days: 30, fatal: 0 }); near(s.ir, 20); near(s.fr, 10); near(s.sr, 75);
});
test('penapis pemberat A/C ikut IEC 61672', () => {
  for (const fs of [44100, 48000]) { const w = E.weighting(fs), dA = f => 20 * Math.log10(w.mag(w.A, f) * w.gA), dC = f => 20 * Math.log10(w.mag(w.C, f) * w.gC);
    for (const [f, a, t] of [[63, -26.2, .3], [125, -16.1, .3], [250, -8.6, .3], [500, -3.2, .3], [1000, 0, .1], [2000, 1.2, .3], [4000, 1, .6], [8000, -1.1, 1.6]]) near(dA(f), a, t);
    near(dC(63), -.8, .2); near(dC(125), -.2, .2); }
});

test('FFW pekerja: cadangan', () => {
  globalThis.window = globalThis; const O = globalThis.OHD = { ui: {}, t: a => a, tool: x => ({ id: x[0] }), TOOLS: [{ id: 'ffw' }] };
  (0, eval)(fs.readFileSync(new URL('../web/js/ffwe.js', import.meta.url), 'utf8'));
  const all = (T, s = 'n') => Object.fromEntries(O.ffwTests(T).map(k => [k, s])), base = { tasks: ['height'], cond: {}, sys: 120, dia: 80, fn: {}, test: all(['height']) }, ev = o => O.ffwEval({ ...base, ...o });
  assert.equal(ev({}).out, 'fit'); assert.equal(ev({ test: {} }).out, 'more');
  const a = ev({ cond: { loc: 'u' } }); assert.equal(a.out, 'more'); assert.deepEqual(a.hold, ['height']); assert.equal(a.mods[0].k, 1);
  assert.equal(ev({ sys: 180, dia: 100 }).hold.length, 1); assert.equal(ev({ sys: 179, dia: 109 }).hold.length, 0); assert.equal(ev({ sys: 150, dia: 110 }).hold.length, 1);
  assert.equal(ev({ ess: 11 }).out, 'more'); assert.equal(ev({ ess: 10 }).out, 'fit'); assert.equal(ev({ fn: { bal: 'no' } }).out, 'temp'); assert.equal(ev({ fn: { mob: 'lim' } }).out, 'adj');
  const m = O.ffwEval({ tasks: ['lift'], cond: { msk: 's' }, sys: 120, dia: 80, fn: { lift: 'lim' }, test: { lft: 'n' } }); assert.equal(m.out, 'adj'); assert.equal(new Set(m.mods.map(x => x.task + x.w[1])).size, m.mods.length);
  const D = O.ffwData, diag = /diabet|sawan|jantung|asma|kemurungan|kanser|mengandung|gula|seizure|cardiac|asthma|depress|cancer|pregnan|sugar|sleep apn/i;
  for (const x of [...Object.values(D.BANK).flat(), ...Object.values(D.FNBANK)]) { assert.ok(!diag.test(x.w.join(' ')), x.w[0]); assert.ok(!x.task || D.TASK[x.task], x.task); }
  for (const [, v] of Object.entries(D.COND)) for (const k of v[1].split(' ')) assert.ok(D.TASK[k], k); for (const x of D.PRE) for (const k of x[1].split(' ')) assert.ok(D.TASK[k], k);
  for (const v of Object.values(D.TASK)) for (const k of v[2].split(' ').filter(Boolean)) assert.ok(D.TEST[k], k); for (const k in D.TASK) if (D.TASK[k][1]) assert.ok(D.noTask(k).w[0] && D.noTask(k).w[1], k);
  assert.deepEqual(O.TOOLS.map(x => x.id), ['ffwe', 'ffw']);
});
test('Penyakit pekerjaan: carta keputusan', () => {
  const O = globalThis.OHD; (0, eval)(fs.readFileSync(new URL('../web/js/od.js', import.meta.url), 'utf8')); assert.deepEqual(O.TOOLS.map(x => x.id), ['od', 'ffwe', 'ffw']);
  const ok = { dx: 'y', crit: 'y', prior: 'n', ev: 'y', type: 'y', int: 'y', dur: 'y', time: 'y', cons: 'y', alone: 'n', main: 'y' }, r = o => O.odEval({ ...ok, ...o }).out;
  assert.equal(r({}), 'od'); assert.equal(r({ dx: 'n' }), 'dx'); assert.equal(r({ crit: 'n' }), 'dx');
  for (const k of ['type', 'int', 'dur', 'time']) { assert.equal(r({ [k]: 'n' }), 'not', k); assert.equal(r({ [k]: 'u' }), 'ind', k); assert.equal(r({ [k]: 'p' }), 'wr', k); }
  for (const o of [{ ev: 'n' }, { ev: 'u' }, { ev: 'n', int: 'n' }, { cons: 'n' }, { alone: 'y', cons: 'n' }, { alone: 'u' }, { main: 'u' }, { valid: false }, { valid: false, int: 'n' }, { prior: 'y', worse: 'u' }, { prior: 'u' }]) assert.equal(r(o), 'ind', JSON.stringify(o));
  assert.equal(r({ alone: 'y' }), 'not'); assert.equal(r({ main: 'n' }), 'wr'); assert.equal(r({ prior: 'y', worse: 'y' }), 'agg'); assert.equal(r({ prior: 'y', worse: 'n' }), 'not'); assert.equal(r({ prior: 'y', worse: 'y', type: 'n' }), 'not');
  const c = O.odCalc; near(c.a8(3, 8), 3, .001); near(c.a8(4, 2), 2, .001); near(c.nil(85, 30), 99.8, .05); near(c.nil(90, 10), 100, .001); near(c.hse('m', 2, 0, 1, 0, 0), 25, .001); near(c.hse('m', 2, 0, 2, 0, 0), 33.33, .01); near(c.hse('m', 2, 0, 3, 0, 0), 37.5, .001); near(c.hse('f', 4, 1, 1, 50, 20), 1.2, .001);
  const n = (id, o, m) => O.odNotify(id, o, m).map(x => x[1]).join(' '); assert.match(n('noise', 'od'), /item 35/); assert.match(n('havs', 'od', true), /WEHU form D1/); assert.match(n('back', 'od'), /Not named/); assert.doesNotMatch(n('cts', 'not'), /within 7 days/); assert.match(n('pest', 'ind'), /Pesticides Act/); assert.match(n('derm', 'ind'), /7-day limit/);
  const T = O.ffwData; for (const [k, d] of Object.entries(O.odData.D)) { for (const f of ['n', 'dx', 'ty', 'it', 'du', 'la', 'ct']) assert.equal(d[f] && d[f].length, 2, k + f); assert.ok(d.pf.every(x => x.length === 2)); if (d.f[0]) assert.ok(T.COND[d.f[0]], k); if (d.f[1]) assert.ok(T.TASK[d.f[1]], k); if (d.nad === '?') assert.ok(d.nq, k); }
});
test('GAD-7: skor', () => {
  const O = globalThis.OHD; O.TOOLS = [{ id: 'PHQ9' }, { id: 'ffw' }]; (0, eval)(fs.readFileSync(new URL('../web/js/gad.js', import.meta.url), 'utf8')); assert.deepEqual(O.TOOLS.map(x => x.id), ['PHQ9', 'gad7', 'ffw']);
  const g = n => O.gadScore(Array.from({ length: 7 }, (_, i) => Math.max(0, Math.min(3, n - 3 * i))));
  for (const [n, b, pos] of [[0, 0, false], [4, 0, false], [5, 1, false], [7, 1, false], [8, 1, true], [9, 1, true], [10, 2, true], [14, 2, true], [15, 3, true], [21, 3, true]]) { const x = g(n); assert.equal(x.s, n); assert.equal(x.b, b, n); assert.equal(x.pos, pos, n); }
  assert.equal(O.gadScore([0, 0, 0, 0, 0, 0, null]), null); assert.equal(O.gadScore([1, 2]), null); assert.equal(O.gadItems.length, 7);
});
test('Laporan FFW Word', async () => {
  const O = globalThis.OHD; O.TOOLS = [{ id: 'ffw', run() {} }]; (0, eval)(fs.readFileSync(new URL('../web/js/word.js', import.meta.url), 'utf8'));
  const x = async (l, d) => new TextDecoder().decode(await O.ffwDocx(l, d).arrayBuffer()), ms = await x('ms'), en = await x('en');
  assert.match(ms, /Templat ini draf kerja/); assert.match(en, /10\. Employer’s reply/); assert.doesNotMatch(ms + en, /undefined|NaN|\[object/);
  const f = await x('en', { name: 'A <b> & C', why: '1', out: 'adj', ms: [{ k: 1, t: 'Lifting', w: 'Max 10 kg', d: '4 weeks' }], st: [], fn: [] }); assert.match(f, /A &lt;b&gt; &amp; C/); assert.match(f, /1\. Lifting: Max 10 kg/); assert.doesNotMatch(f, /undefined|NaN|delete before sending|Work-relatedness/);
});
