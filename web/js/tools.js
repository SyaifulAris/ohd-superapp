(function () {
  'use strict';
  const O = window.OHD, E = window.OHDEngine, t = O.t, fmt = O.fmt, esc = O.esc;
  const num = (el, n) => { const v = el.querySelector(`[name="${n}"]`).value.trim().replace(',', '.'); return v === '' ? NaN : Number(v); };
  const val = (el, n) => el.querySelector(`[name="${n}"]`).value.trim();
  const inp = (n, l, v = '', a = '') => `<label class="f">${l}<input name="${n}" inputmode="decimal" autocomplete="off" value="${v}" ${a}></label>`;
  const txt = (n, l, v = '') => `<label class="f">${l}<input name="${n}" autocomplete="off" value="${esc(v)}"></label>`;
  const sel = (n, l, o, s) => `<label class="f">${l}<select name="${n}">${o.map(([v, x]) => `<option value="${v}"${String(v) === String(s) ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
  const who = () => `<div class="card"><div class="row">${txt('_name', t('Nama pekerja (pilihan)', 'Worker name (optional)'))}${txt('_site', t('Majikan / lokasi', 'Employer / site'), O.LS.get('site', ''))}</div></div>`;
  const kpi = o => `<div class="kpi">${o.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('')}</div>`;
  /* Kad keputusan seragam: simpan, cetak, kongsi */
  function result(el, title, o) {
    let box = el.querySelector('.res'); if (!box) { box = document.createElement('div'); el.append(box); }
    box.className = 'card res ' + o.level;
    const rec = () => { const site = val(el, '_site'); O.LS.set('site', site); return { tool: el.dataset.tool, title, name: O.mask(val(el, '_name')), site, summary: o.summary, level: o.level, detail: O.mask(o.lines.map(l => l[1] === null ? '\n■ ' + l[0] : l.join(': ')).join('\n').trim() + (o.note ? '\n\n' + o.note : '')), foot: o.foot || '' }; };
    box.innerHTML = `<div class="big ${o.level}">${esc(o.summary)}</div><table>${o.lines.map(([a, b]) => b === null ? `<tr><th colspan="2" style="color:var(--pri);padding-top:14px">${esc(a)}</th></tr>` : `<tr><td>${esc(a)}</td><td><b>${esc(b)}</b></td></tr>`).join('')}</table>${o.note ? `<div class="note pre">${esc(o.note)}</div>` : ''}<div class="acts"><button class="btn" data-x="s">${t('Simpan', 'Save')}</button><button class="btn alt" data-x="p">${t('Hantar / Cetak', 'Send / Print')}</button></div>`;
    box.querySelector('[data-x=s]').onclick = () => O.rec.add(rec());
    box.querySelector('[data-x=p]').onclick = () => O.send(rec());
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  const bad = () => O.toast(t('Sila isi semua nombor dengan betul', 'Please fill in every number correctly'));
  function chart(cv, data, max) {
    const d = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== w * d) { cv.width = w * d; cv.height = h * d; }
    const g = cv.getContext('2d'), css = getComputedStyle(document.documentElement); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    g.strokeStyle = css.getPropertyValue('--pri'); g.lineWidth = 2; g.beginPath(); data.forEach((v, i) => { const x = i / 239 * w, y = h - 4 - Math.max(0, Math.min(1, v / max)) * (h - 8); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
  }

  /* ===== Meter bunyi ===== */
  function slm(el, title) {
    el.innerHTML = `<div class="card"><div class="live" id="lv">—<small> dB(A)</small></div><canvas class="ch"></canvas><div id="k"></div>
      <div class="acts"><button class="btn" id="go">${t('Mula ukur', 'Start')}</button><button class="btn alt" id="rs">${t('Set semula', 'Reset')}</button></div>
      <p class="mut">${t('Mikrofon telefon atau komputer bukan meter Kelas 1/2. Guna untuk saringan sahaja, bukan untuk pematuhan perundangan.', 'A phone or computer microphone is not a Class 1/2 meter. Use for screening only, not legal compliance.')}</p></div>
      <div class="card"><div class="row">${inp('cal', t('Tentukuran (dB) — laras sehingga sama dengan meter rujukan', 'Calibration (dB) — adjust to match a reference meter'), O.LS.get('slmCal', 94))}${inp('h', t('Tempoh dedahan sehari (jam)', 'Daily exposure (hours)'), 8)}</div><button class="btn" id="ok">${t('Kira keputusan', 'Get result')}</button></div>${who()}`;
    let ctx, stream, st, live = [], $ = s => el.querySelector(s);
    const reset = () => { st = { e: 0, n: 0, max: 0, min: 999, pk: 0, clip: false, fast: 0 }; live = []; $('#lv').innerHTML = '—<small> dB(A)</small>'; draw(); };
    const leq = () => st.n ? 10 * Math.log10(st.e / st.n) : NaN;
    function draw() { $('#k').innerHTML = kpi([['LAeq', fmt(leq())], ['LAmin', st.n ? fmt(st.min) : '—'], ['LAmax', st.n ? fmt(st.max) : '—'], ['LCpeak', st.n ? fmt(st.pk) : '—'], [t('Masa', 'Time'), Math.round(st.n / 8) + ' s']]) + (st.clip ? `<div class="note high">${t('Mikrofon tepu — bacaan sebenar lebih tinggi.', 'Microphone overloaded — the true level is higher.')}</div>` : ''); }
    const stop = () => { stream && stream.getTracks().forEach(x => x.stop()); ctx && ctx.close(); ctx = stream = null; const b = $('#go'); if (b) b.textContent = t('Mula ukur', 'Start'); };
    $('#go').onclick = async () => {
      if (ctx) return stop();
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume(); await ctx.audioWorklet.addModule('js/slm-worklet.js');
        const w = E.weighting(ctx.sampleRate), nd = new AudioWorkletNode(ctx, 'slm', { processorOptions: { A: w.A, C: w.C, gA: w.gA, gC: w.gC } });
        const mute = ctx.createGain(); mute.gain.value = 0; ctx.createMediaStreamSource(stream).connect(nd); nd.connect(mute).connect(ctx.destination);
        let skip = 4;
        nd.port.onmessage = ({ data: d }) => {
          if (!ctx || skip-- > 0) return; const cal = num(el, 'cal') || 0, db = 10 * Math.log10(Math.max(d.ms, 1e-12)) + cal, pk = 20 * Math.log10(Math.max(d.pk, 1e-6)) + cal;
          st.e += Math.pow(10, db / 10); st.n++; st.max = Math.max(st.max, db); st.min = Math.min(st.min, db); st.pk = Math.max(st.pk, pk); st.clip = st.clip || d.clip;
          live.push(db); if (live.length > 240) live.shift(); if (st.n % 2) { $('#lv').innerHTML = fmt(db) + '<small> dB(A)</small>'; draw(); chart($('canvas'), live, 120); }
        };
        $('#go').textContent = t('Berhenti', 'Stop');
      } catch (e) { stop(); O.toast(t('Mikrofon tidak dapat dibuka. Benarkan akses mikrofon.', 'Could not open the microphone. Allow microphone access.')); }
    };
    $('#rs').onclick = reset; $('[name=cal]').onchange = () => { const c = num(el, 'cal'); if (Number.isFinite(c)) O.LS.set('slmCal', c); reset(); };
    $('#ok').onclick = () => {
      const h = num(el, 'h'); if (!st.n) return O.toast(t('Mula ukur dahulu', 'Start measuring first')); if (!(h > 0 && h <= 24)) return bad();
      const L = leq(), r = E.noise([{ db: L, h }], st.pk, st.max); noiseResult(el, title, r, [['LAeq', fmt(L) + ' dB(A)'], ['LAmax', fmt(st.max) + ' dB(A)'], ['LCpeak', fmt(st.pk) + ' dB(C)'], [t('Tempoh ukur', 'Measured for'), Math.round(st.n / 8) + ' s'], [t('Dedahan sehari', 'Daily exposure'), h + ' h'], [t('Tentukuran', 'Calibration'), num(el, 'cal') + ' dB']], st.clip);
    };
    reset(); return stop;
  }
  function noiseResult(el, title, r, lines, clip) {
    result(el, title, { level: r.overNEL ? 'high' : r.excessive ? 'mid' : 'low', summary: `LEX,8h ${fmt(r.lex)} dB(A) — ${r.overNEL ? t('melebihi had pendedahan', 'above the exposure limit') : r.excessive ? t('bising berlebihan', 'excessive noise') : t('di bawah paras tindakan', 'below the action level')}`,
      lines: [...lines, [t('Dos harian', 'Daily dose'), fmt(r.dose, 0) + ' %']],
      note: (clip ? t('Mikrofon tepu semasa ukuran — ulang dengan meter sebenar.\n', 'Microphone overloaded — repeat with a real meter.\n') : '') + (r.overNEL ? t('Kawal punca bunyi, sediakan pelindung pendengaran, ujian audiometri dan zon perlindungan pendengaran.', 'Control the source, provide hearing protection, audiometry and a hearing protection zone.') : r.excessive ? t('Buat penilaian risiko bunyi oleh orang yang kompeten, beri maklumat dan latihan.', 'Arrange a noise risk assessment by a competent person, plus information and training.') : t('Pantau semula jika proses kerja berubah.', 'Re-check if the work process changes.')) + '\n' + t('Rujukan: Peraturan KKP (Pendedahan Bising) 2019 — had 85 dB(A) LEX,8h, 115 dB(A) maksimum, 140 dB(C) puncak; bising berlebihan >82 dB(A).', 'Reference: OSH (Noise Exposure) Regulations 2019 — 85 dB(A) LEX,8h, 115 dB(A) max, 140 dB(C) peak; excessive noise >82 dB(A).') });
  }

  /* ===== Baris berulang ===== */
  function rows(el, box, tpl, n, min = 1) {
    const w = el.querySelector(box); const add = () => { const d = document.createElement('div'); d.className = 'card'; d.dataset.row = ''; d.innerHTML = tpl(w.children.length + 1) + `<button class="btn bad" data-rm>${t('Buang', 'Remove')}</button>`; d.querySelector('[data-rm]').onclick = () => w.children.length > min ? d.remove() : O.toast(t('Sekurang-kurangnya satu diperlukan', 'At least one is needed')); w.append(d); };
    for (let i = 0; i < n; i++) add(); return { add, list: () => [...w.children] };
  }
  function dose(el, title) {
    el.innerHTML = `<div id="r"></div><button class="btn alt" id="a">+ ${t('Tambah tugas', 'Add task')}</button><div class="card" style="margin-top:14px"><div class="row">${inp('max', t('LAmax tertinggi, dB(A) (pilihan)', 'Highest LAmax, dB(A) (optional)'))}${inp('pk', t('LCpeak tertinggi, dB(C) (pilihan)', 'Highest LCpeak, dB(C) (optional)'))}</div><button class="btn" id="ok">${t('Kira', 'Calculate')}</button></div>${who()}`;
    const R = rows(el, '#r', i => `<h3>${t('Tugas', 'Task')} ${i}</h3><div class="row">${txt('n', t('Nama tugas', 'Task name'))}${inp('db', 'LAeq, dB(A)')}${inp('h', t('Jam', 'Hours'))}</div>`, 2);
    el.querySelector('#a').onclick = R.add;
    el.querySelector('#ok').onclick = () => { const T = R.list().map(x => ({ n: val(x, 'n'), db: num(x, 'db'), h: num(x, 'h') })).filter(x => !(isNaN(x.db) && isNaN(x.h))); if (!T.length || T.some(x => !(x.db > 0 && x.db < 160 && x.h > 0)) || T.reduce((a, x) => a + x.h, 0) > 24) return bad(); noiseResult(el, title, E.noise(T, num(el, 'pk'), num(el, 'max')), T.map((x, i) => [x.n || t('Tugas ', 'Task ') + (i + 1), `${x.db} dB(A) × ${x.h} h (${t('dibenarkan', 'allowed')} ${fmt(E.allowedHours(x.db))} h)`])); };
  }

  /* ===== Luxmeter ===== */
  function lux(el, title) {
    const has = O.native && O.native.hasLux();
    el.innerHTML = `<div class="card">${has ? `<div class="live" id="lv">—<small> lx</small></div><div class="acts"><button class="btn" id="cap">+ ${t('Rekod titik ini', 'Record this point')}</button></div>` : `<div class="note">${t('Sensor cahaya hanya boleh dibaca dalam app Android (APK). Di iPhone, Windows dan pelayar, masukkan bacaan daripada luxmeter sebenar.', 'The light sensor can only be read in the Android app (APK). On iPhone, Windows and browsers, enter readings from a real lux meter.')}</div>`}
      ${sel('pre', t('Jenis kawasan', 'Area type'), E.LUX.map((x, i) => [i, `${O.lang === 'en' ? x[1] : x[0]} (${x[2]}–${x[4]} lx)`]), 0)}
      <label class="f">${t('Bacaan setiap titik (lux), pisahkan dengan koma', 'Reading at each point (lux), separated by commas')}<textarea name="p" rows="3" inputmode="text" placeholder="320, 410, 385"></textarea></label><button class="btn" id="ok">${t('Kira', 'Calculate')}</button></div>${who()}`;
    let cur = null; const lv = el.querySelector('#lv');
    window.__ohdLux = v => { cur = v; if (lv) lv.innerHTML = Math.round(v) + '<small> lx</small>'; };
    if (has) { O.native.startLux(); el.querySelector('#cap').onclick = () => { if (cur == null) return; const p = el.querySelector('[name=p]'); p.value = (p.value.trim() ? p.value.trim().replace(/,$/, '') + ', ' : '') + Math.round(cur); }; }
    el.querySelector('#ok').onclick = () => { const P = val(el, 'p').split(/[,;\s]+/).filter(Boolean).map(Number); if (!P.length || P.some(x => !(x >= 0))) return bad(); const c = E.LUX[+val(el, 'pre')], r = E.lux(P, c[2], c[4]);
      result(el, title, { level: r.status === 'low' ? 'high' : r.status === 'high' ? 'mid' : 'low', summary: `${t('Purata', 'Average')} ${fmt(r.avg, 0)} lx — ${r.status === 'low' ? t('kurang terang', 'too dim') : r.status === 'high' ? t('melebihi julat', 'above range') : t('dalam julat', 'within range')}`, lines: [[t('Kawasan', 'Area'), O.lang === 'en' ? c[1] : c[0]], [t('Julat disyorkan', 'Recommended range'), `${c[2]}–${c[4]} lx`], ['Min / Max', `${r.min} / ${r.max} lx`], [t('Keseragaman (min ÷ purata)', 'Uniformity (min ÷ average)'), fmt(r.uniformity, 2)], [t('Titik', 'Points'), P.join(', ')]], note: t('Julat mengikut pratetap app asal (DOSH 2018). Sahkan dengan luxmeter yang ditentukur.', 'Ranges follow the original app presets (DOSH 2018). Confirm with a calibrated lux meter.') }); };
    return () => { window.__ohdLux = null; if (has) O.native.stopLux(); };
  }

  /* ===== WBGT ===== */
  function wbgt(el, title) {
    el.innerHTML = `<div class="card"><div class="row">${inp('tnwb', t('Bebuli basah semula jadi, Tnwb (°C)', 'Natural wet bulb, Tnwb (°C)'))}${inp('tg', t('Glob, Tg (°C)', 'Globe, Tg (°C)'))}${inp('tdb', t('Bebuli kering, Tdb (°C)', 'Dry bulb, Tdb (°C)'))}</div>
      ${sel('solar', t('Persekitaran', 'Environment'), [[0, t('Dalam bangunan / tiada matahari terus', 'Indoors / no direct sun')], [1, t('Luar dengan matahari terus', 'Outdoors in direct sun')]])}
      ${sel('rate', t('Beban kerja', 'Workload'), [[0, t('Ringan (180 W)', 'Light (180 W)')], [1, t('Sederhana (300 W)', 'Moderate (300 W)')], [2, t('Berat (415 W)', 'Heavy (415 W)')], [3, t('Sangat berat (520 W)', 'Very heavy (520 W)')]], 1)}
      ${sel('alloc', t('Peratus masa bekerja dalam setiap jam', 'Share of each hour spent working'), [[100, '75–100%'], [75, '50–75%'], [50, '25–50%'], [25, '0–25%']])}
      ${sel('caf', t('Pakaian', 'Clothing'), [[0, t('Pakaian kerja / coverall kain (0)', 'Work clothes / woven coverall (0)')], [.5, 'SMS polypropylene (+0.5)'], [1, 'Polyolefin (+1)'], [3, t('Kain dua lapis (+3)', 'Double-layer woven (+3)')], [11, t('Kalis wap (+11)', 'Vapour-barrier (+11)')]])}
      ${sel('acc', t('Penyesuaian haba pekerja', 'Worker acclimatisation'), [[1, t('Sudah menyesuaikan diri', 'Acclimatised')], [0, t('Belum (pekerja baru / lama bercuti)', 'Not yet (new / back from long leave)')]])}
      <button class="btn" id="ok">${t('Kira', 'Calculate')}</button></div>
      <div class="card"><h3>${t('Tiada meter WBGT? Anggaran cuaca', 'No WBGT meter? Weather estimate')}</h3><p class="mut">${t('Guna lokasi anda dan data Open-Meteo (perlu internet). Anggaran kasar untuk luar bangunan sahaja.', 'Uses your location and Open-Meteo data (needs internet). Rough outdoor estimate only.')}</p><button class="btn alt" id="wx">${t('Ambil cuaca semasa', 'Get current weather')}</button><div id="wo"></div></div>${who()}`;
    el.querySelector('#ok').onclick = () => {
      const o = { tnwb: num(el, 'tnwb'), tg: num(el, 'tg'), tdb: num(el, 'tdb'), solar: val(el, 'solar') === '1', rate: +val(el, 'rate'), alloc: +val(el, 'alloc'), caf: +val(el, 'caf') };
      if (isNaN(o.tnwb) || isNaN(o.tg) || (o.solar && isNaN(o.tdb))) return bad(); const r = E.wbgt(o), acc = val(el, 'acc') === '1';
      const lim = acc ? r.tlv : r.al, lvl = r.level === 'na' ? 'high' : r.level === 'mid' && !acc ? 'high' : r.level;
      result(el, title, { level: lvl, summary: `${t('WBGT berkesan', 'Effective WBGT')} ${fmt(r.eff)} °C — ${r.level === 'na' ? t('tiada had untuk kombinasi ini', 'no limit for this combination') : lvl === 'high' ? t('risiko tinggi', 'high risk') : lvl === 'mid' ? t('risiko sederhana', 'medium risk') : t('risiko rendah', 'low risk')}`,
        lines: [['WBGT', fmt(r.raw) + ' °C'], [t('Had pekerja menyesuaikan diri (TLV)', 'Limit, acclimatised (TLV)'), r.tlv == null ? '—' : r.tlv + ' °C'], [t('Paras tindakan (AL)', 'Action limit (AL)'), r.al == null ? '—' : r.al + ' °C'], [t('Had yang diguna', 'Limit applied'), lim == null ? '—' : lim + ' °C'], [t('Kerja maksimum setiap jam (TLV)', 'Maximum work per hour (TLV)'), r.best ? { 100: '75–100%', 75: '50–75%', 50: '25–50%', 25: '0–25%' }[r.best] : t('Melebihi semua had', 'Above every limit')]],
        note: (r.level === 'na' ? t('Kerja seberat ini tidak patut berterusan pada peruntukan masa ini. Kurangkan masa kerja atau buat pemantauan fisiologi.', 'Work this heavy should not continue at this allocation. Cut the work share or use physiological monitoring.') : lvl === 'high' ? t('Kawal haba, laksana jadual kerja–rehat, sediakan tempat teduh dan air, pantau gejala. Strok haba ialah kecemasan: sejukkan badan dan hubungi 999.', 'Control the heat, use a work–rest schedule, provide shade and water, watch for symptoms. Heat stroke is an emergency: cool the person and call 999.') : lvl === 'mid' ? t('Minum air setiap 15–20 minit, program penyesuaian haba dan pemantauan.', 'Drink every 15–20 minutes, run an acclimatisation programme and monitor.') : t('Teruskan pemantauan rutin.', 'Continue routine monitoring.')) + '\n' + t('Rujukan: jadual saringan ACGIH TLV/AL. Tidak terpakai untuk sut kedap penuh.', 'Reference: ACGIH TLV/AL screening table. Not valid for fully encapsulating suits.') });
    };
    el.querySelector('#wx').onclick = () => {
      const out = el.querySelector('#wo'); out.textContent = t('Mendapatkan lokasi…', 'Getting location…');
      navigator.geolocation.getCurrentPosition(async p => { try { const la = p.coords.latitude.toFixed(2), lo = p.coords.longitude.toFixed(2), j = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,relative_humidity_2m`)).json(), c = j.current; el.querySelector('[name=tdb]').value = c.temperature_2m; out.innerHTML = kpi([[t('Suhu', 'Temp'), c.temperature_2m + '°C'], [t('Kelembapan', 'Humidity'), c.relative_humidity_2m + '%'], [t('WBGT anggaran', 'Est. WBGT'), fmt(E.wbgtEstimate(c.temperature_2m, c.relative_humidity_2m)) + '°C']]) + `<p class="mut">${t('Formula ringkas Biro Meteorologi Australia; andaian matahari sederhana dan angin perlahan.', 'Simplified Australian Bureau of Meteorology formula; assumes moderate sun and light wind.')}</p>`; } catch (e) { out.textContent = t('Data cuaca tidak dapat diambil.', 'Could not get weather data.'); } }, () => { out.textContent = t('Lokasi tidak dibenarkan.', 'Location not allowed.'); }, { timeout: 15000 });
    };
  }

  /* ===== Audiometri ===== */
  function audio(el, title) {
    const F = [500, 1000, 2000, 3000, 4000, 6000, 8000];
    const tb = (id, h) => `<h3>${h}</h3><div class="scroll"><table id="${id}"><tr><th>Hz</th>${F.map(f => `<th>${f}</th>`).join('')}</tr>${[['R', t('Kanan', 'Right')], ['L', t('Kiri', 'Left')]].map(([e, n]) => `<tr><td>${n}</td>${F.map(f => `<td><input name="${id}${e}${f}" aria-label="${h} ${n} ${f} Hz" inputmode="numeric"></td>`).join('')}</tr>`).join('')}</table></div>`;
    el.innerHTML = `<div class="card">${tb('b', t('Audiogram garis pangkal (dB HL)', 'Baseline audiogram (dB HL)'))}<br>${tb('c', t('Audiogram semasa (dB HL)', 'Current audiogram (dB HL)'))}<div class="acts"><button class="btn" id="ok">${t('Banding', 'Compare')}</button></div></div>${who()}`;
    el.querySelector('#ok').onclick = () => {
      const g = (k, e) => Object.fromEntries(F.map(f => [f, num(el, k + e + f)])), out = [], S = {};
      for (const e of ['R', 'L']) { const b = g('b', e), c = g('c', e); if ([500, 1000, 2000, 3000, 4000].some(f => isNaN(b[f]) || isNaN(c[f]))) return O.toast(t('Isi 500–4000 Hz bagi kedua-dua telinga', 'Fill in 500–4000 Hz for both ears')); S[e] = E.audio(b, c); const n = e === 'R' ? t('Kanan', 'Right') : t('Kiri', 'Left'); out.push([n + ' — ' + t('anjakan purata 2/3/4 kHz', 'mean shift 2/3/4 kHz'), S[e].shift + ' dB' + (S[e].sts ? ' · STS' : '')], [n + ' — ' + t('purata 0.5/1/2/3 kHz', 'mean 0.5/1/2/3 kHz'), S[e].hiAvg + ' dB' + (S[e].impairment ? ' · ' + t('kecacatan', 'impairment') : '')]); }
      const sts = S.R.sts || S.L.sts, hi = S.R.impairment || S.L.impairment;
      result(el, title, { level: hi ? 'high' : sts ? 'mid' : 'low', summary: hi && sts ? t('STS dan kecacatan pendengaran', 'STS and hearing impairment') : hi ? t('Kecacatan pendengaran', 'Hearing impairment') : sts ? t('Anjakan ambang standard (STS)', 'Standard threshold shift (STS)') : t('Tiada STS atau kecacatan', 'No STS or impairment'), lines: out, note: (sts || hi ? t('Ulang ujian untuk mengesahkan perubahan kekal dan tolak sebab lain. Kes yang disahkan perlu dirujuk kepada doktor kesihatan pekerjaan dan dimaklumkan kepada JKKP.', 'Repeat the test to confirm a permanent change and rule out other causes. Confirmed cases go to an occupational health doctor and are notified to DOSH.') : t('Teruskan ujian mengikut jadual.', 'Continue scheduled testing.')) + '\n' + t('Takrif: Peraturan KKP (Pendedahan Bising) 2019 — STS ≥10 dB; kecacatan ≥25 dB.', 'Definitions: OSH (Noise Exposure) Regulations 2019 — STS ≥10 dB; impairment ≥25 dB.') });
    };
  }

  /* ===== HIRARC ===== */
  function hirarc(el, title) {
    const L = [t('1 Tidak mungkin', '1 Inconceivable'), t('2 Jarang', '2 Remote'), t('3 Boleh berlaku', '3 Conceivable'), t('4 Mungkin', '4 Possible'), t('5 Hampir pasti', '5 Most likely')], S = [t('1 Diabaikan', '1 Negligible'), t('2 Kecil', '2 Minor'), t('3 Serius', '3 Serious'), t('4 Maut', '4 Fatal'), t('5 Bencana', '5 Catastrophic')], op = a => a.map((x, i) => [i + 1, x]);
    el.innerHTML = `<div class="card">${txt('job', t('Aktiviti kerja', 'Work activity'))}</div><div id="r"></div><button class="btn alt" id="a">+ ${t('Tambah hazard', 'Add hazard')}</button><div class="acts"><button class="btn" id="ok">${t('Jana HIRARC', 'Build HIRARC')}</button></div><br>${who()}`;
    const R = rows(el, '#r', i => `<h3>Hazard ${i}</h3><div class="row">${txt('hz', 'Hazard')}${txt('ef', t('Kesan', 'Effect'))}</div>${txt('ex', t('Kawalan sedia ada', 'Existing control'))}<div class="row">${sel('l', t('Kebarangkalian', 'Likelihood'), op(L), 3)}${sel('s', t('Keterukan', 'Severity'), op(S), 3)}</div>${txt('rc', t('Cadangan kawalan', 'Recommended control'))}`, 1);
    el.querySelector('#a').onclick = R.add;
    el.querySelector('#ok').onclick = () => { const H = R.list().map(x => ({ hz: val(x, 'hz'), ef: val(x, 'ef'), ex: val(x, 'ex'), rc: val(x, 'rc'), l: +val(x, 'l'), s: +val(x, 's') })).filter(h => h.hz).map(h => ({ ...h, ...E.hirarc(h.l, h.s) })).sort((a, b) => b.r - a.r); if (!H.length) return O.toast(t('Isi sekurang-kurangnya satu hazard', 'Enter at least one hazard'));
      const nm = { high: t('Tinggi', 'High'), mid: t('Sederhana', 'Medium'), low: t('Rendah', 'Low') };
      result(el, title, { level: H[0].level, summary: `${t('Risiko tertinggi', 'Highest risk')}: ${H[0].r} (${nm[H[0].level]})`, lines: [[t('Aktiviti', 'Activity'), val(el, 'job') || '—'], ...H.map(h => [h.hz, `${h.l} × ${h.s} = ${h.r} (${nm[h.level]})${h.ef ? ' · ' + t('Kesan', 'Effect') + ': ' + h.ef : ''}${h.ex ? ' · ' + t('Sedia ada', 'Existing') + ': ' + h.ex : ''}${h.rc ? ' · ' + t('Cadangan', 'Recommend') + ': ' + h.rc : ''}`])], note: t('Tinggi (15–25): tindakan segera. Sederhana (5–12): rancang kawalan. Rendah (1–4): pantau.\nRujukan: Garis Panduan HIRARC, DOSH 2008.', 'High (15–25): act immediately. Medium (5–12): plan controls. Low (1–4): monitor.\nReference: DOSH HIRARC Guidelines 2008.') }); };
  }

  /* ===== NIOSH ===== */
  function niosh(el, title) {
    el.innerHTML = `<div class="card"><div class="row">${inp('L', t('Berat beban (kg)', 'Load weight (kg)'))}${inp('H', t('Jarak mendatar H (cm)', 'Horizontal distance H (cm)'), 30)}${inp('V', t('Tinggi tangan mula V (cm)', 'Starting hand height V (cm)'), 75)}${inp('D', t('Jarak angkat D (cm)', 'Lift travel D (cm)'), 40)}${inp('A', t('Sudut pusing A (°)', 'Twist angle A (°)'), 0)}${inp('F', t('Kekerapan (angkat/minit)', 'Frequency (lifts/min)'), 1)}</div><div class="row">${sel('dur', t('Tempoh', 'Duration'), [[1, '≤ 1 h'], [2, '1–2 h'], [8, '2–8 h']])}${sel('C', t('Pegangan', 'Grip'), [['good', t('Baik', 'Good')], ['fair', t('Sederhana', 'Fair')], ['poor', t('Lemah', 'Poor')]])}</div><button class="btn" id="ok">${t('Kira', 'Calculate')}</button></div>${who()}`;
    el.querySelector('#ok').onclick = () => { const o = {}; for (const k of 'LHVDAF') o[k] = num(el, k); if (Object.values(o).some(x => !(x >= 0)) || !o.L) return bad(); o.dur = +val(el, 'dur'); o.C = val(el, 'C'); const r = E.niosh(o), lv = r.li > 3 ? 'high' : r.li > 1 ? 'mid' : 'low';
      const M = [['H', r.HM], ['V', r.VM], ['D', r.DM], ['A', r.AM], ['F', r.FM], ['C', r.CM]].sort((a, b) => a[1] - b[1])[0];
      result(el, title, { level: lv, summary: `${t('Indeks angkat (LI)', 'Lifting index (LI)')} ${Number.isFinite(r.li) ? fmt(r.li, 2) : '∞'}`, lines: [[t('Berat disyorkan (RWL)', 'Recommended weight (RWL)'), fmt(r.rwl) + ' kg'], [t('Beban sebenar', 'Actual load'), o.L + ' kg'], [t('Pengganda H·V·D·A·F·C', 'Multipliers H·V·D·A·F·C'), [r.HM, r.VM, r.DM, r.AM, r.FM, r.CM].map(x => fmt(x, 2)).join(' · ')], [t('Baiki dahulu', 'Fix first'), { H: t('Rapatkan beban ke badan', 'Bring the load closer'), V: t('Ubah tinggi mula ke ±75 cm', 'Start nearer 75 cm height'), D: t('Pendekkan jarak angkat', 'Shorten the lift'), A: t('Kurangkan pusingan badan', 'Reduce twisting'), F: t('Kurangkan kekerapan', 'Reduce frequency'), C: t('Baiki pemegang', 'Improve the grip') }[M[0]]]], note: t('LI ≤1: risiko rendah. LI >1: meningkat bagi sebahagian pekerja. LI >3: reka semula kerja.\nPersamaan NIOSH 1991 (dua tangan, berdiri, permukaan tidak licin).', 'LI ≤1: low risk. LI >1: raised for some workers. LI >3: redesign the job.\nNIOSH 1991 equation (two hands, standing, non-slip floor).') }); };
  }

  /* ===== Kimia ===== */
  function chem(el, title) {
    el.innerHTML = `<div id="r"></div><button class="btn alt" id="a">+ ${t('Tambah bahan kimia', 'Add chemical')}</button><div class="acts"><button class="btn" id="ok">${t('Kira', 'Calculate')}</button></div><br>${who()}`;
    const R = rows(el, '#r', i => `<h3>${t('Bahan', 'Chemical')} ${i}</h3><div class="row">${txt('n', t('Nama', 'Name'))}${inp('pel', t('Had PEL 8 jam', '8-hour PEL'))}</div><label class="f">${t('Sampel: kepekatan x jam, pisahkan dengan koma', 'Samples: concentration x hours, separated by commas')}<input name="s" placeholder="50x4, 20x3.5"></label>`, 1);
    el.querySelector('#a').onclick = R.add;
    el.querySelector('#ok').onclick = () => { const C = R.list().map((x, i) => ({ name: val(x, 'n') || t('Bahan ', 'Chemical ') + (i + 1), pel: num(x, 'pel'), s: val(x, 's').split(',').map(q => q.trim().split(/\s*[x×*]\s*/i).map(Number)) })); if (C.some(c => !(c.pel > 0) || c.s.some(q => q.length !== 2 || q.some(v => !(v >= 0))) || c.s.reduce((a, q) => a + q[1], 0) > 24)) return bad(); const r = E.chem(C), mx = Math.max(...r.rows.map(x => x.ratio)), top = Math.max(mx, C.length > 1 ? r.index : 0);
      result(el, title, { level: top > 1 ? 'high' : top > .5 ? 'mid' : 'low', summary: C.length > 1 ? `${t('Indeks campuran', 'Mixture index')} ${fmt(r.index, 2)}` : `TWA ${fmt(r.rows[0].twa, 2)} (${fmt(mx * 100, 0)}% PEL)`, lines: r.rows.map(x => [x.name, `TWA ${fmt(x.twa, 2)} / PEL ${x.pel} = ${fmt(x.ratio * 100, 0)}%`]), note: t('Guna unit yang sama untuk kepekatan dan PEL. Masukkan PEL daripada Jadual Peraturan USECHH 2000. Indeks campuran hanya sah jika bahan memberi kesan pada organ yang sama. >1 melebihi had.', 'Use the same unit for concentration and PEL. Enter the PEL from the USECHH Regulations 2000 schedule. The mixture index is valid only for chemicals acting on the same organ. >1 is over the limit.') }); };
  }

  /* ===== Statistik ===== */
  function stats(el, title) {
    el.innerHTML = `<div class="card"><div class="row">${inp('emp', t('Purata bilangan pekerja', 'Average number of employees'))}${inp('hrs', t('Jumlah jam bekerja', 'Total man-hours worked'))}${inp('acc', t('Bilangan kemalangan', 'Number of accidents'))}${inp('days', t('Hari kerja hilang', 'Lost workdays'))}${inp('fatal', t('Kematian', 'Fatalities'), 0)}</div><button class="btn" id="ok">${t('Kira', 'Calculate')}</button></div>${who()}`;
    el.querySelector('#ok').onclick = () => { const o = {}; for (const k of ['emp', 'hrs', 'acc', 'days', 'fatal']) o[k] = num(el, k); if (Object.values(o).some(x => !(x >= 0)) || !o.emp || !o.hrs) return bad(); const r = E.stats(o);
      result(el, title, { level: o.fatal ? 'high' : 'na', summary: `${t('Kadar kemalangan', 'Incident rate')} ${fmt(r.ir, 2)} / 1,000`, lines: [[t('Kadar kemalangan (setiap 1,000 pekerja)', 'Incident rate (per 1,000 employees)'), fmt(r.ir, 2)], [t('Kadar kekerapan (setiap 1 juta jam)', 'Frequency rate (per 1 million hours)'), fmt(r.fr, 2)], [t('Kadar keterukan (hari hilang setiap 1 juta jam)', 'Severity rate (lost days per 1 million hours)'), fmt(r.sr, 2)], [t('Kadar kematian (setiap 100,000 pekerja)', 'Fatality rate (per 100,000 employees)'), fmt(r.fat, 2)]], note: '' }); };
  }

  /* ===== Laporan Kecergasan Bekerja (Fitness for Work) kepada majikan ===== */
  function ffw(el, title) {
    const P = O.LS.get('ffwDoc', {}), today = (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)(new Date());
    const date = (n, l, v = '') => `<label class="f">${l}<input type="date" name="${n}" value="${v}"></label>`, area = (n, l, h = '') => `<label class="f">${l}<textarea name="${n}" rows="3" placeholder="${esc(h)}"></textarea></label>`;
    const chk = (n, l) => `<label class="ck"><input type="checkbox" name="${n}"><span>${l}</span></label>`, h = x => `<h3>${x}</h3>`;
    const OUT = { fit: [t('Fit untuk Bekerja', 'Fit for Work'), 'low'], adj: [t('Fit dengan Penyesuaian dan/atau Sekatan Kerja', 'Fit for Work with Workplace Adjustments and/or Work Restrictions'), 'mid'], temp: [t('Tidak Fit Sementara bagi Peranan Ini', 'Temporarily Unfit for the Specific Role'), 'high'], perm: [t('Tidak Fit Kekal bagi Peranan Ini', 'Permanently Unfit for the Specific Role'), 'high'], more: [t('Penilaian Lanjut Diperlukan (status sementara)', 'Further Assessment Required (interim status)'), 'na'] };
    const WHY = [t('Sebelum penempatan', 'Pre-placement'), t('Kembali bekerja', 'Return to work'), t('Perubahan kesihatan', 'Change in health'), t('Perubahan kerja atau tugas', 'Change in job or duties'), t('Kerja kritikal keselamatan', 'Safety-critical work'), t('Semakan penilaian terdahulu', 'Review of previous assessment'), t('Rujukan pengurusan', 'Management referral')];
    const INT = [t('Boleh meneruskan tugas biasa sementara menunggu', 'May continue usual duties meanwhile'), t('Boleh bekerja dengan langkah sementara di bawah', 'May work with the interim measures below'), t('Keluarkan daripada tugas kritikal keselamatan yang dinyatakan', 'Remove from the stated safety-critical task'), t('Perlu penilaian klinikal segera', 'Needs urgent clinical assessment')];
    const RTW = [t('Kerja sama, majikan sama, dengan penyesuaian', 'Same job, same employer, with adjustments'), t('Kerja lain, majikan sama', 'Different job, same employer'), t('Kerja sama, majikan lain', 'Same job, different employer'), t('Kerja lain, majikan lain (latihan semula)', 'Different job, different employer (retraining)')], JK = [t('Telah dihantar', 'Sent'), t('Tidak diperlukan atas penemuan semasa', 'Not required on current findings'), t('Sedang dinilai', 'Under assessment')];
    const WR = { od: t('Keadaan ini dinilai sebagai penyakit pekerjaan', 'The condition is assessed as an occupational disease'), wr: t('Berkaitan kerja: kerja menyumbang tetapi bukan punca utama', 'Work-related: work contributes but is not the main cause'), agg: t('Keadaan sedia ada yang diburukkan oleh kerja', 'Existing condition aggravated by work'), not: t('Tidak dinilai sebagai penyakit pekerjaan', 'Not assessed as an occupational disease'), ind: t('Belum dapat ditentukan; maklumat lanjut diperlukan', 'Not yet determined; more information needed') };
    const FN = [['mob', t('Bergerak, berdiri, memanjat', 'Mobility, standing, climbing')], ['lift', t('Mengangkat, membawa, kekuatan', 'Lifting, carrying, strength')], ['bal', t('Imbangan, koordinasi, ketangkasan', 'Balance, coordination, dexterity')], ['sen', t('Penglihatan, pendengaran, komunikasi', 'Vision, hearing, communication')], ['cog', t('Tumpuan, pertimbangan, membuat keputusan', 'Attention, judgement, decisions')], ['end', t('Ketahanan, waktu kerja dan syif', 'Endurance, hours and shifts')]];
    el.innerHTML = `<div class="note">${t('Untuk doktor yang menilai. Laporan ini pergi kepada majikan: nyatakan fungsi dan kesan pada kerja, bukan diagnosis.', 'For the assessing doctor. This report goes to the employer: state function and effect on work, not the diagnosis.')}</div>
      <div class="card">${h('1. ' + t('Pekerja dan penilaian', 'Worker and assessment'))}<div class="row">${txt('_name', t('Nama pekerja', 'Worker name'))}${txt('eid', t('No. pekerja', 'Employee ID'))}${txt('job', t('Jawatan', 'Job title'))}${txt('_site', t('Majikan, jabatan / lokasi', 'Employer, department / location'), O.LS.get('site', ''))}${txt('ref', t('Dirujuk oleh', 'Referred by'))}${txt('to', t('Laporan kepada (nama, jawatan)', 'Report to (name, position)'))}${date('da', t('Tarikh penilaian', 'Date of assessment'), today)}${date('dr', t('Tarikh laporan', 'Date of report'), today)}</div></div>
      <div class="card">${h('2. ' + t('Soalan rujukan', 'Referral question'))}${sel('why', t('Sebab penilaian', 'Reason for assessment'), WHY.map((x, i) => [i, x]), 1)}${area('q', t('Soalan khusus yang perlu dijawab', 'Specific question to answer'), t('Contoh: Bolehkah pekerja kembali memandu lori 10 tan syif malam?', 'e.g. Can the worker resume driving a 10-tonne lorry on night shift?'))}</div>
      <div class="card">${h('3. ' + t('Kerja yang dinilai', 'Job assessed'))}${area('ess', t('Tugas utama dan tuntutannya', 'Essential tasks and demands'), t('Contoh: angkat kotak 15 kg, 40 kali sehari; berdiri 6 jam', 'e.g. lifts 15 kg boxes 40 times a day; stands 6 hours'))}${txt('haz', t('Hazard berkaitan', 'Relevant hazards'))}${txt('crit', t('Tugas kritikal keselamatan (jika ada)', 'Safety-critical tasks (if any)'))}</div>
      <div class="card">${h('4. ' + t('Keputusan', 'Outcome'))}${sel('out', t('Kecergasan bagi peranan di atas', 'Fitness for the role above'), [['', t('Pilih keputusan', 'Choose an outcome')], ...Object.entries(OUT).map(([k, v]) => [k, v[0]])])}${area('ans', t('Jawapan ringkas kepada soalan rujukan', 'Short answer to the referral question'))}
        <div id="more" hidden>${sel('int', t('Nasihat kerja sementara', 'Interim work advice'), INT.map((x, i) => [i, x]), 1)}${txt('need', t('Maklumat atau penilaian yang diperlukan', 'Information or assessment needed'))}<div class="row">${txt('by', t('Siapa akan dapatkannya', 'Who will obtain it'))}${date('byd', t('Sebelum tarikh', 'By date'))}</div></div>
        <div id="perm" hidden>${chk('pchk', t('Saya telah menimbang rawatan dan pemulihan, prognosis, penyesuaian munasabah, tugas alternatif dan input pakar. Keputusan ini hanya bagi peranan yang dinilai, bukan semua pekerjaan.', 'I have considered treatment and rehabilitation, prognosis, practicable adjustments, alternative duties and specialist input. This applies only to the role assessed, not to all work.'))}${txt('alt', t('Peranan atau tugas lain yang mungkin sesuai', 'Other roles or duties that may suit'))}</div></div>
      <div class="card">${h('5. ' + t('Keupayaan fungsi berkaitan kerja', 'Function relevant to the job'))}<p class="mut">${t('Isi yang berkaitan sahaja. Nyatakan berapa banyak, berapa kerap dan berapa lama.', 'Fill in only what is relevant. State how much, how often and how long.')}</p>${FN.map(([k, l]) => txt('f_' + k, l)).join('')}</div>
      <div class="card">${h('6. ' + t('Penyesuaian dan sekatan kerja', 'Adjustments and restrictions'))}<div id="ms"></div><button class="btn alt" id="am">+ ${t('Tambah langkah', 'Add measure')}</button></div>
      <div class="card">${h('7. ' + t('Pelan kembali bekerja (jika berkaitan)', 'Return-to-work plan (if relevant)'))}<div id="st"></div><button class="btn alt" id="as">+ ${t('Tambah peringkat', 'Add stage')}</button></div>
      <div class="card">${area('can', t('Tugas yang boleh dibuat sekarang', 'Duties the worker can do now'), t('Contoh: semakan kualiti, dokumentasi, latih staf baharu', 'e.g. quality checks, documentation, training juniors'))}${sel('rtw', t('Pilihan kembali bekerja (ikut keutamaan)', 'Return-to-work option (in order of preference)'), [['', t('Tidak berkaitan', 'Not relevant')], ...RTW.map((x, i) => [i, `${i + 1}. ${x}`])])}</div>
      <div class="card">${h(t('Kaitan dengan kerja (hanya jika ditanya)', 'Work-relatedness (only if asked)'))}${sel('wr', t('Pendapat doktor', 'Doctor’s opinion'), [['', t('Tidak dinyatakan', 'Not stated')], ...Object.entries(WR)])}<div id="wrx" hidden>${sel('jk', t('Pelaporan JKKP 7', 'JKKP 7 notification'), [['', t('Tidak dinyatakan', 'Not stated')], ...JK.map((x, i) => [i, x])])}${chk('wrc', t('Pekerja bersetuju pendapat kaitan kerja ini dikongsi dengan majikan.', 'The worker agrees to this work-relatedness opinion being shared with the employer.'))}</div>${area('ctl', t('Kawalan tempat kerja yang disyorkan (tanpa diagnosis)', 'Recommended workplace controls (no diagnosis)'), t('Contoh: ganti alat bergetar dalam 2 minggu; ukur semula A(8); periksa pekerja lain', 'e.g. replace the vibrating tool in 2 weeks; re-measure A(8); check co-workers'))}</div>
      <div class="card">${h('8. ' + t('Semakan', 'Review'))}${date('rev', t('Tarikh semakan', 'Review date'))}${txt('trig', t('Semak lebih awal jika', 'Review earlier if'), t('gejala bertambah teruk, tugas berubah, atau langkah di atas tidak dapat dilaksanakan', 'symptoms worsen, duties change, or the measures above cannot be put in place'))}</div>
      <div class="card">${h('9. ' + t('Pengamal perubatan', 'Medical practitioner'))}<div class="row">${txt('dn', t('Nama', 'Name'), P.dn || '')}${txt('mmc', t('No. pendaftaran MMC', 'MMC registration no.'), P.mmc || '')}${txt('dq', t('Kelayakan', 'Qualifications'), P.dq || '')}${txt('dd', t('Jawatan dan alamat amalan', 'Designation and practice'), P.dd || '')}</div>${chk('cons', t('Pekerja telah diterangkan kandungan laporan dan bersetuju ia dihantar kepada majikan, atau pendedahan dibenarkan oleh undang-undang.', 'The worker has been told what this report says and consents to it going to the employer, or disclosure is authorised by law.'))}<button class="btn" id="ok">${t('Jana laporan', 'Create report')}</button></div>`;
    const M = rows(el, '#ms', i => `<h3>${t('Langkah', 'Measure')} ${i}</h3>${sel('mk', t('Jenis', 'Type'), [[0, t('Penyesuaian tempat kerja', 'Workplace adjustment')], [1, t('Sekatan kerja', 'Work restriction')]])}${txt('mt', t('Tugas atau pendedahan', 'Task or exposure'))}${txt('mw', t('Apa yang disyorkan (khusus)', 'What is recommended (specific)'))}${txt('md', t('Tempoh', 'Duration'))}`, 0, 0);
    const S = rows(el, '#st', i => `<h3>${t('Peringkat', 'Stage')} ${i}</h3><div class="row">${txt('sw', t('Minggu / tarikh', 'Week / dates'))}${txt('sh', t('Jam sehari, hari seminggu', 'Hours a day, days a week'))}</div>${txt('sd', t('Tugas', 'Duties'))}${txt('sc', t('Syarat naik ke peringkat seterusnya', 'Condition to move on'))}`, 0, 0);
    el.querySelector('#am').onclick = M.add; el.querySelector('#as').onclick = S.add;
    el.querySelector('[name=out]').onchange = e => { const v = e.target.value; el.querySelector('#more').hidden = v !== 'more'; el.querySelector('#perm').hidden = v !== 'perm'; if (v === 'adj' && !M.list().length) M.add(); };
    el.querySelector('[name=wr]').onchange = e => { el.querySelector('#wrx').hidden = !e.target.value; };
    if (O.ffwPre) { // daripada penilaian pekerja: tanpa maklumat klinikal
      const pre = O.ffwPre; O.ffwPre = null; Object.entries(pre.f).forEach(([n, x]) => { const f = el.querySelector(`[name=${n}]`); if (f) f.value = x; });
      pre.ms.forEach(x => { M.add(); const r = M.list().at(-1); r.querySelector('[name=mk]').value = x.k; r.querySelector('[name=mt]').value = x.t; r.querySelector('[name=mw]').value = x.w; r.querySelector('[name=md]').value = x.d; });
      el.querySelector('#more').hidden = pre.f.out !== 'more'; el.querySelector('#perm').hidden = pre.f.out !== 'perm'; el.querySelector('#wrx').hidden = !pre.f.wr;
    }
    el.querySelector('#ok').onclick = () => {
      const v = n => val(el, n), on = n => el.querySelector(`[name=${n}]`).checked, stop = (n, m) => { const x = el.querySelector(`[name=${n}]`); x.scrollIntoView({ block: 'center' }); x.focus({ preventScroll: true }); O.toast(m); };
      for (const [n, m] of [['_name', t('Isi nama pekerja', 'Enter the worker name')], ['job', t('Isi jawatan', 'Enter the job title')], ['q', t('Isi soalan rujukan', 'Enter the referral question')], ['ess', t('Isi tugas utama', 'Enter the essential tasks')], ['out', t('Pilih keputusan', 'Choose an outcome')], ['dn', t('Isi nama doktor', 'Enter the doctor name')], ['mmc', t('Isi no. MMC', 'Enter the MMC number')]]) if (!v(n)) return stop(n, m);
      const o = v('out'), ms = M.list().map(x => ({ k: +val(x, 'mk'), t: val(x, 'mt'), w: val(x, 'mw'), d: val(x, 'md') })).filter(x => x.t || x.w), st = S.list().map(x => ['sw', 'sh', 'sd', 'sc'].map(n => val(x, n))).filter(x => x.some(Boolean));
      if (o === 'adj' && !ms.some(x => x.w)) return O.toast(t('Nyatakan sekurang-kurangnya satu penyesuaian atau sekatan', 'State at least one adjustment or restriction'));
      if (o === 'fit' && ms.length) return stop('out', t('Fit untuk Bekerja tidak memerlukan langkah. Tukar keputusan atau buang langkah.', 'Fit for Work needs no measures. Change the outcome or remove them.'));
      const vague = ms.find(x => /light dut|kerja ringan|tugas ringan|avoid heavy|elak(kan)? (kerja|beban) berat|heavy work/i.test(x.w)); if (vague) return O.toast(t('Terlalu umum: "' + vague.w + '". Nyatakan tugas, berat, kekerapan dan tempoh.', 'Too vague: "' + vague.w + '". State the task, weight, frequency and duration.'));
      if (o === 'more' && !v('need')) return stop('need', t('Nyatakan maklumat yang diperlukan', 'State what is needed'));
      if (o === 'perm' && !on('pchk')) return stop('pchk', t('Sahkan pertimbangan sebelum keputusan kekal', 'Confirm the considerations before a permanent outcome'));
      if ((o === 'adj' || o === 'temp') && !v('rev')) return stop('rev', t('Isi tarikh semakan', 'Enter a review date'));
      if (v('wr') && !on('wrc')) return stop('wrc', t('Sahkan pekerja bersetuju, atau pilih "Tidak dinyatakan"', 'Confirm the worker agrees, or choose "Not stated"'));
      if (!on('cons')) return stop('cons', t('Sahkan persetujuan pekerja dahulu', 'Confirm the worker’s consent first'));
      O.LS.set('ffwDoc', { dn: v('dn'), mmc: v('mmc'), dq: v('dq'), dd: v('dd') });
      const D = x => x ? new Date(x + 'T00:00').toLocaleDateString(O.lang === 'en' ? 'en-MY' : 'ms-MY', { day: 'numeric', month: 'long', year: 'numeric' }) : '', L = [], add = (a, b) => b && L.push([a, b]), H = x => L.push([x, null]);
      H(t('Pekerja dan penilaian', 'Worker and assessment')); add(t('No. pekerja', 'Employee ID'), v('eid')); add(t('Jawatan', 'Job title'), v('job')); add(t('Dirujuk oleh', 'Referred by'), v('ref')); add(t('Laporan kepada', 'Report to'), v('to')); add(t('Tarikh penilaian', 'Date of assessment'), D(v('da'))); add(t('Tarikh laporan', 'Date of report'), D(v('dr')));
      H(t('Soalan rujukan', 'Referral question')); add(t('Sebab', 'Reason'), WHY[+v('why')]); add(t('Soalan', 'Question'), v('q'));
      H(t('Kerja yang dinilai', 'Job assessed')); add(t('Tugas utama', 'Essential tasks'), v('ess')); add(t('Hazard', 'Hazards'), v('haz')); add(t('Tugas kritikal keselamatan', 'Safety-critical tasks'), v('crit') || t('Tiada dinyatakan', 'None stated'));
      H(t('Keputusan', 'Outcome')); add(t('Kecergasan bagi peranan ini', 'Fitness for this role'), OUT[o][0]); add(t('Jawapan', 'Answer'), v('ans'));
      if (o === 'more') { add(t('Nasihat kerja sementara', 'Interim work advice'), INT[+v('int')]); add(t('Maklumat diperlukan', 'Information needed'), v('need')); add(t('Tanggungjawab', 'Responsible'), [v('by'), D(v('byd'))].filter(Boolean).join(', ')); }
      if (o === 'perm') add(t('Peranan lain yang mungkin sesuai', 'Other roles that may suit'), v('alt'));
      if (FN.some(([k]) => v('f_' + k))) { H(t('Keupayaan fungsi', 'Function')); FN.forEach(([k, l]) => add(l, v('f_' + k))); }
      if (ms.length) { H(t('Penyesuaian dan sekatan kerja', 'Adjustments and restrictions')); ms.forEach((x, i) => L.push([`${i + 1}. ${x.k ? t('Sekatan', 'Restriction') : t('Penyesuaian', 'Adjustment')}${x.t ? ' (' + x.t + ')' : ''}`, [x.w, x.d && t('Tempoh', 'Duration') + ': ' + x.d].filter(Boolean).join('. ')])); }
      if (st.length) { H(t('Pelan kembali bekerja', 'Return-to-work plan')); st.forEach((x, i) => L.push([`${t('Peringkat', 'Stage')} ${i + 1}${x[0] ? ' (' + x[0] + ')' : ''}`, [x[1], x[2], x[3] && t('Syarat', 'Condition') + ': ' + x[3]].filter(Boolean).join('; ')])); }
      if (v('can') || v('rtw')) { H(t('Tugas sesuai', 'Suitable duties')); add(t('Boleh dibuat sekarang', 'Can do now'), v('can')); add(t('Kembali bekerja', 'Return to work'), RTW[v('rtw')] || ''); }
      if (v('wr') || v('ctl')) { H(t('Kaitan kerja dan kawalan', 'Work-relatedness and controls')); add(t('Pendapat', 'Opinion'), WR[v('wr')] || ''); if (v('wr')) add('JKKP 7', JK[v('jk')] || ''); add(t('Kawalan disyorkan', 'Recommended controls'), v('ctl')); }
      H(t('Semakan', 'Review')); add(t('Tarikh', 'Date'), D(v('rev')) || t('Tidak dijadualkan', 'Not scheduled')); add(t('Semak lebih awal jika', 'Review earlier if'), v('trig'));
      H(t('Pengamal perubatan', 'Medical practitioner')); add(t('Nama', 'Name'), v('dn')); add(t('No. MMC', 'MMC no.'), v('mmc')); add(t('Kelayakan', 'Qualifications'), v('dq')); add(t('Jawatan', 'Designation'), v('dd'));
      result(el, title, { level: OUT[o][1], summary: OUT[o][0], lines: L, foot: t('SULIT. Untuk penerima yang dinamakan sahaja; kongsi atas dasar perlu tahu.', 'CONFIDENTIAL. For the named recipient only; share on a need-to-know basis.'), note: t('Pendapat ini hanya bagi peranan dan maklumat pada tarikh penilaian. Majikan menentukan sama ada langkah yang disyorkan praktikal. Jika tidak dapat dilaksanakan, maklumkan doktor sebelum pekerja memulakan tugas supaya pendapat ini disemak semula. Diagnosis tidak dinyatakan. Pekerja telah diterangkan kandungan laporan dan bersetuju, atau pendedahan dibenarkan oleh undang-undang.', 'This opinion covers only the role and information at the date of assessment. The employer decides whether the recommended measures are practicable. If they cannot be put in place, tell the doctor before the worker starts the duties so the opinion can be reconsidered. The diagnosis is not stated. The worker has been told what this report says and consents, or disclosure is authorised by law.') });
    };
  }

  O.ui = { val, inp, txt, sel, rows, result, esc }; O.tool = x => ({ id: x[0], cat: x[1], code: x[2], ms: x[3], en: x[4], dms: x[5], den: x[6], run: x[7] });
  O.TOOLS = [
    ['slm', 'env', 'dB', 'Meter bunyi', 'Sound level meter', 'LAeq, LAmax, LCpeak secara langsung', 'Live LAeq, LAmax, LCpeak', slm],
    ['lux', 'env', 'lx', 'Luxmeter', 'Lux meter', 'Purata, keseragaman, julat kawasan', 'Average, uniformity, area range', lux],
    ['wbgt', 'env', '°C', 'Tekanan haba (WBGT)', 'Heat stress (WBGT)', 'Had TLV/AL dan jadual kerja–rehat', 'TLV/AL limits and work–rest', wbgt],
    ['dose', 'env', 'LEX', 'Dos bunyi harian', 'Daily noise dose', 'Gabung beberapa tugas dalam sehari', 'Combine several tasks in a day', dose],
    ['chem', 'env', 'PEL', 'Pendedahan kimia (TWA)', 'Chemical exposure (TWA)', 'TWA 8 jam dan indeks campuran', '8-hour TWA and mixture index', chem],
    ['apims', 'env', 'IPU', 'APIMS kualiti udara', 'APIMS air quality', 'Laman rasmi JAS (internet)', 'Official DOE site (internet)', 'https://eqms.doe.gov.my/APIMS/main'],
    ['IERA_Screening_Tool', 'ergo', 'ERA', 'Saringan ERA', 'Initial ERA', 'Penilaian awal risiko ergonomik', 'Initial ergonomic risk assessment'],
    ['REBA', 'ergo', 'REBA', 'REBA', 'REBA', 'Postur seluruh badan', 'Whole-body posture'],
    ['RULA', 'ergo', 'RULA', 'RULA', 'RULA', 'Anggota atas, leher, badan', 'Upper limb, neck, trunk'],
    ['ROSA', 'ergo', 'ROSA', 'ROSA', 'ROSA', 'Stesen kerja pejabat', 'Office workstation'],
    ['Cornell_Musculoskeletal_Questionnaire', 'ergo', 'CMDQ', 'Soal selidik Cornell', 'Cornell questionnaire', 'Ketidakselesaan otot dan rangka', 'Musculoskeletal discomfort'],
    ['niosh', 'ergo', 'LI', 'Angkat beban NIOSH', 'NIOSH lifting', 'Berat disyorkan dan indeks angkat', 'Recommended weight and lifting index', niosh],
    ['LEO26_participants', 'psy', 'LEO', 'LEO26 (pekerja)', 'LEO26 (employee)', 'Risiko psikososial PRisMA 2024', 'PRisMA 2024 psychosocial risk'],
    ['LEO26_Admin', 'psy', 'QR', 'LEO26 (admin)', 'LEO26 (admin)', 'Imbas QR dan status organisasi', 'Scan QR and organisation status'],
    ['EPC23', 'psy', 'EPC', 'EPC23', 'EPC23', 'Amalan majikan dan pelan PRiMA', 'Employer practice and PRiMA plan'],
    ['JSLI', 'psy', 'JSLI', 'Tahap stres kerja', 'Job stress inventory', '20 soalan, BM dan BI', '20 items, BM and EN'],
    ['PHQ9', 'psy', 'PHQ', 'PHQ-9', 'PHQ-9', 'Saringan kemurungan', 'Depression screening'],
    ['ffw', 'ffw', 'FFW', 'Fitness for Work (majikan)', 'Fitness for Work (employer)', 'Laporan kecergasan bekerja kepada majikan', 'Fitness report to the employer', ffw],
    ['audio', 'clin', 'STS', 'Audiometri: STS', 'Audiometry: STS', 'Banding audiogram, kesan STS', 'Compare audiograms, detect STS', audio],
    ['Snellen', 'clin', 'E', 'Carta Snellen 1 meter', 'Snellen chart 1 metre', 'Ketajaman penglihatan', 'Visual acuity'],
    ['BMI', 'clin', 'BMI', 'BMI', 'BMI', 'Had WHO dan Asia', 'WHO and Asian cut-offs'],
    ['Framingham_score', 'clin', 'FRS', 'Framingham', 'Framingham', 'Risiko kardiovaskular 10 tahun', '10-year cardiovascular risk'],
    ['Stopbang', 'clin', 'OSA', 'STOP-Bang', 'STOP-Bang', 'Risiko apnea tidur', 'Sleep apnoea risk'],
    ['Epworth', 'clin', 'ESS', 'Epworth', 'Epworth', 'Mengantuk waktu siang', 'Daytime sleepiness'],
    ['WHODAS2', 'clin', 'WHO', 'WHODAS 2.0', 'WHODAS 2.0', 'Tahap ketidakupayaan', 'Disability level'],
    ['MMSE', 'clin', 'MMSE', 'MMSE', 'MMSE', 'Saringan kognitif', 'Cognitive screening'],
    ['IPSS', 'clin', 'IPSS', 'IPSS', 'IPSS', 'Gejala prostat', 'Prostate symptoms'],
    ['Alvarado', 'clin', 'ALV', 'Alvarado', 'Alvarado', 'Risiko apendisitis akut', 'Acute appendicitis risk'],
    ['hirarc', 'saf', '5×5', 'HIRARC', 'HIRARC', 'Kenal pasti hazard, nilai risiko', 'Identify hazards, rate risk', hirarc],
    ['stats', 'saf', 'FR', 'Statistik kemalangan', 'Accident statistics', 'Kadar kemalangan, kekerapan, keterukan', 'Incident, frequency, severity rates', stats]
  ].map(O.tool);
  O.CATS = [['ffw', 'Penyakit pekerjaan dan Fitness for Work', 'Occupational disease and Fitness for Work', '#0b6e69'], ['env', 'Persekitaran kerja', 'Work environment', '#0b6e69'], ['ergo', 'Ergonomik', 'Ergonomics', '#a85b00'], ['psy', 'Psikososial', 'Psychosocial', '#7a4b9c'], ['clin', 'Saringan klinikal', 'Clinical screening', '#2561a8'], ['saf', 'Keselamatan', 'Safety', '#b3261e']];
})();
