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
