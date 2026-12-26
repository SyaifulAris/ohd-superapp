/* Formula tulen (tiada DOM) — diuji dalam test/engines.test.mjs */
(function (root) {
  'use strict';
  const r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100;

  /* ---------- Cahaya ---------- */
  const LUX = [
    ['Pejabat (menulis/membaca)', 'Office (writing/reading)', 300, 500, 750],
    ['Pejabat (memfail)', 'Office (filing)', 200, 300, 500],
    ['Koridor / lobi', 'Corridor / lobby', 75, 100, 200],
    ['Tangga', 'Staircase', 100, 150, 250],
    ['Bilik mesyuarat', 'Meeting room', 300, 500, 750],
    ['Stesen kerja CAD', 'CAD workstation', 300, 500, 750],
    ['Klinik / bilik rawatan', 'Clinic / sick bay', 300, 500, 750],
    ['Bengkel am', 'General workshop', 200, 300, 500],
    ['Kerja teliti / pemeriksaan', 'Precision / inspection', 500, 750, 1000]
  ];
  function lux(points, min, max) {
    const n = points.length; if (!n) return null;
    const avg = points.reduce((a, b) => a + b, 0) / n, lo = Math.min(...points), hi = Math.max(...points);
    return { n, avg, min: lo, max: hi, uniformity: avg ? lo / avg : 0, status: avg < min ? 'low' : avg > max ? 'high' : 'ok' };
  }

  /* ---------- Bunyi: OSH (Noise Exposure) Regulations 2019 ---------- */
  function noise(tasks, peak, max) {
    // tasks: [{db, h}] ; kadar tukaran 3 dB, rujukan 85 dB(A) 8 jam
    const e = tasks.reduce((s, t) => s + t.h * Math.pow(10, t.db / 10), 0);
    const hours = tasks.reduce((s, t) => s + t.h, 0);
    const lex = e > 0 ? 10 * Math.log10(e / 8) : 0;
    const dose = 100 * tasks.reduce((s, t) => s + t.h / (8 / Math.pow(2, (t.db - 85) / 3)), 0);
    const overNEL = lex > 85 || (max || 0) > 115 || (peak || 0) > 140;
    const excessive = lex > 82 || (max || 0) > 115 || (peak || 0) > 140;
    return { hours, lex, dose, overNEL, excessive };
  }
  const allowedHours = db => 8 / Math.pow(2, (db - 85) / 3);

  /* ---------- Audiometri ---------- */
  function audio(base, cur) {
    const avg = (o, f) => f.reduce((s, k) => s + o[k], 0) / f.length;
    const shift = avg(cur, [2000, 3000, 4000]) - avg(base, [2000, 3000, 4000]);
    const hi = avg(cur, [500, 1000, 2000, 3000]);
    return { shift: r1(shift), sts: shift >= 10 - 1e-9, hiAvg: r1(hi), impairment: hi >= 25 - 1e-9 };
  }

  /* ---------- Haba: ACGIH TLV/AL (jadual saringan) ---------- */
  const WBGT = { // [ringan, sederhana, berat, sangat berat]
    TLV: { 100: [31, 28, null, null], 75: [31, 29, 27.5, null], 50: [32, 30, 29, 28], 25: [32.5, 31.5, 30.5, 30] },
    AL: { 100: [28, 25, null, null], 75: [28.5, 26, 24, null], 50: [29.5, 27, 25.5, 24.5], 25: [30, 29, 28, 27] }
  };
  function wbgt(o) {
    const raw = o.solar ? 0.7 * o.tnwb + 0.2 * o.tg + 0.1 * o.tdb : 0.7 * o.tnwb + 0.3 * o.tg;
    const eff = raw + (o.caf || 0), tlv = WBGT.TLV[o.alloc][o.rate], al = WBGT.AL[o.alloc][o.rate];
    const level = tlv == null ? 'na' : eff > tlv ? 'high' : eff > al ? 'mid' : 'low';
    // cadangan: peruntukan kerja paling tinggi yang masih di bawah TLV
    let best = null;
    for (const a of [100, 75, 50, 25]) { const t = WBGT.TLV[a][o.rate]; if (t != null && eff <= t) { best = a; break; } }
    return { raw, eff, tlv, al, level, best };
  }
  // Anggaran WBGT luar (Australian Bureau of Meteorology) — saringan sahaja
  function wbgtEstimate(t, rh) {
    const e = rh / 100 * 6.105 * Math.exp(17.27 * t / (237.7 + t));
    return 0.567 * t + 0.393 * e + 3.94;
  }

  /* ---------- HIRARC (DOSH 2008) ---------- */
  function hirarc(l, s) { const r = l * s; return { r, level: r >= 15 ? 'high' : r >= 5 ? 'mid' : 'low' }; }

  /* ---------- NIOSH Revised Lifting Equation ---------- */
  const FM = [ // F, <=1j(V<75,V>=75), <=2j, <=8j
    [0.2, 1, 1, .95, .95, .85, .85], [0.5, .97, .97, .92, .92, .81, .81], [1, .94, .94, .88, .88, .75, .75],
    [2, .91, .91, .84, .84, .65, .65], [3, .88, .88, .79, .79, .55, .55], [4, .84, .84, .72, .72, .45, .45],
    [5, .8, .8, .6, .6, .35, .35], [6, .75, .75, .5, .5, .27, .27], [7, .7, .7, .42, .42, .22, .22],
    [8, .6, .6, .35, .35, .18, .18], [9, .52, .52, .3, .3, 0, .15], [10, .45, .45, .26, .26, 0, .13],
    [11, .41, .41, 0, .23, 0, 0], [12, .37, .37, 0, .21, 0, 0], [13, 0, .34, 0, 0, 0, 0],
    [14, 0, .31, 0, 0, 0, 0], [15, 0, .28, 0, 0, 0, 0]];
  function niosh(o) {
    const HM = o.H > 63 ? 0 : 25 / Math.max(25, o.H);
    const VM = o.V > 175 || o.V < 0 ? 0 : 1 - 0.003 * Math.abs(o.V - 75);
    const DM = o.D > 175 ? 0 : Math.min(1, 0.82 + 4.5 / Math.max(25, o.D));
    const AM = o.A > 135 ? 0 : 1 - 0.0032 * o.A;
    const row = FM.find(x => o.F <= x[0]);           // bundar ke atas (konservatif)
    const col = 1 + { 1: 0, 2: 2, 8: 4 }[o.dur] + (o.V >= 75 ? 1 : 0);
    const FMv = row ? row[col] : 0;
    const CM = o.C === 'good' ? 1 : o.C === 'fair' ? (o.V >= 75 ? 1 : .95) : .9;
    const rwl = 23 * HM * VM * DM * AM * FMv * CM;
    return { HM, VM, DM, AM, FM: FMv, CM, rwl, li: rwl > 0 ? o.L / rwl : Infinity };
  }

  /* ---------- Kimia: TWA & campuran ---------- */
  function chem(list) {
    const rows = list.map(c => { const twa = c.s.reduce((a, x) => a + x[0] * x[1], 0) / 8; return { name: c.name, twa, pel: c.pel, ratio: twa / c.pel }; });
    return { rows, index: rows.reduce((a, x) => a + x.ratio, 0) };
  }

  /* ---------- Statistik kemalangan ---------- */
  function stats(o) {
    return { ir: o.acc / o.emp * 1000, fr: o.acc / o.hrs * 1e6, sr: o.days / o.hrs * 1e6, fat: o.fatal / o.emp * 1e5 };
  }

  /* ---------- Penapis pemberat A & C (bilinear) ---------- */
  function weighting(fs) {
    const w = f => 2 * Math.PI * f, K = 2 * fs;
    const hp = f => { const a = w(f), d = K + a; return [K / d, -K / d, (a - K) / d]; };
    const lp = f => { const a = K * Math.tan(Math.PI * Math.min(f, fs * .49) / fs), d = K + a; return [a / d, a / d, (a - K) / d]; };
    const A = [hp(20.598997), hp(20.598997), hp(107.65265), hp(737.86223), lp(12194.217), lp(12194.217)];
    const C = [hp(20.598997), hp(20.598997), lp(12194.217), lp(12194.217)];
    const mag = (S, f) => S.reduce((g, [b0, b1, a1]) => {
      const c = Math.cos(w(f) / fs), s = Math.sin(w(f) / fs);
      return g * Math.hypot(b0 + b1 * c, b1 * s) / Math.hypot(1 + a1 * c, a1 * s);
    }, 1);
    return { A, C, gA: 1 / mag(A, 1000), gC: 1 / mag(C, 1000), mag };
  }

  const api = { r1, r2, LUX, lux, noise, allowedHours, audio, WBGT, wbgt, wbgtEstimate, hirarc, niosh, chem, stats, weighting };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.OHDEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
