(function () {
  'use strict';
  const O = window.OHD, t = O.t, esc = O.esc, $ = s => document.querySelector(s), view = $('#view');
  let cleanup = null, prompt = null;
  const nm = x => O.lang === 'en' ? x.en : x.ms, desc = x => O.lang === 'en' ? x.den : x.dms;
  const LV = { low: () => t('Rendah', 'Low'), mid: () => t('Sederhana', 'Medium'), high: () => t('Tinggi', 'High'), na: () => '' };
  const isApp = O.native || window.OHDDesktop || matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const theme = m => { const d = m === 'dark' || (m === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.dataset.theme = d ? 'dark' : 'light'; };
  theme(O.LS.get('theme', 'auto'));

  const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${window.OHDIcons[k] || ''}</svg>`;
  /* Jam, tarikh dan ucapan langsung */
  function clock() {
    let last = ''; const loc = O.lang === 'en' ? 'en-MY' : 'ms-MY', two = n => String(n).padStart(2, '0');
    const tick = () => {
      const d = new Date(), h = d.getHours(), p = OHDHero.phase(h);
      $('#ck').innerHTML = `${two(h)}:${two(d.getMinutes())}<small>:${two(d.getSeconds())}</small>`;
      const key = d.toDateString() + h; if (key === last) return; last = key;
      $('#gr').textContent = h < 12 && h >= 5 ? t('Selamat pagi', 'Good morning') : h >= 12 && h < 14 ? t('Selamat tengah hari', 'Good afternoon') : h >= 14 && h < 19 ? t('Selamat petang', h < 18 ? 'Good afternoon' : 'Good evening') : t('Selamat malam', 'Good evening');
      $('#dt').textContent = d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      if ($('#pic').dataset.p !== p) { $('#pic').dataset.p = p; $('#pic').innerHTML = OHDHero.svg(h); }
    };
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }

  function home() {
    const fav = O.LS.get('fav', []);
    const tile = x => { const c = O.CATS.find(k => k[0] === x.cat)[3], on = fav.includes(x.id), ext = typeof x.run === 'string'; return `<div class="tile"><a href="${ext ? x.run : '#/t/' + x.id}"${ext ? ' target="_blank" rel="noopener"' : ''}><span class="ico" style="background:linear-gradient(145deg,color-mix(in srgb,${c} 78%,white),${c})">${icon(x.id)}</span><b>${esc(nm(x))}</b><small>${esc(desc(x))}</small></a><button class="star${on ? ' on' : ''}" data-f="${x.id}" aria-pressed="${on}" aria-label="${t('Kegemaran', 'Favourite')}: ${esc(nm(x))}">${on ? '★' : '☆'}</button></div>`; };
    view.innerHTML = `<div><section class="hero"><div id="pic"></div><div class="when"><p id="gr"></p><time id="ck"></time><p id="dt"></p></div></section><input class="search" type="search" placeholder="${t('Cari alat, contoh: bunyi, REBA, stres', 'Search tools, e.g. noise, REBA, stress')}" aria-label="${t('Cari', 'Search')}"><div id="ls"></div></div>`;
    const draw = q => { q = q.toLowerCase().trim(); const hit = x => !q || [x.id, x.code, x.ms, x.en, x.dms, x.den].join(' ').toLowerCase().includes(q); let h = '';
      if (!q && fav.length) h += `<h2>${t('Kegemaran', 'Favourites')}</h2><div class="grid">${O.TOOLS.filter(x => fav.includes(x.id)).map(tile).join('')}</div>`;
      for (const c of O.CATS) { const L = O.TOOLS.filter(x => x.cat === c[0] && hit(x)); if (L.length) h += `<h2 style="--c:${c[3]}">${t(c[1], c[2])}</h2><div class="grid">${L.map(tile).join('')}</div>`; }
      $('#ls').innerHTML = h || `<p class="mut">${t('Tiada alat sepadan. Cuba perkataan lain.', 'No matching tool. Try another word.')}</p>`;
      $('#ls').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const i = fav.indexOf(b.dataset.f); i < 0 ? fav.push(b.dataset.f) : fav.splice(i, 1); O.LS.set('fav', fav); draw(q); }); };
    view.querySelector('.search').oninput = e => draw(e.target.value); draw(''); cleanup = clock();
  }

  /* Senarai soalan dan jawapan daripada borang asal */
  function answers(d) {
    const out = [], seen = new Set(), tx = e => (e ? e.innerText || '' : '').replace(/\s+/g, ' ').trim(), lab = e => e.closest('label') || (e.id && d.querySelector(`label[for="${e.id}"]`));
    const bare = (c, own) => { const k = c.cloneNode(true); k.querySelectorAll('label:has(input),input,select,textarea,button,[role=button],svg,script,style,.ohd-note' + (own ? ',label' : '')).forEach(e => e.remove()); return k.textContent.replace(/\s+/g, ' ').trim(); };
    const question = (c, own) => { for (let i = 0; c && c !== d.body && i < 4; i++, c = c.parentElement) { const s = bare(c, own); if (s && s.length < 260) return s; const p = c.previousElementSibling; if (p && !p.querySelector('input') && tx(p) && tx(p).length < 260 && !/^\d+$/.test(tx(p))) return tx(p); } return ''; };
    for (const e of d.querySelectorAll('input,select,textarea')) {
      if (/^(ic|manualInput|searchInput)$/i.test(e.id) || ['hidden', 'button', 'file'].includes(e.type)) continue;
      if (e.type === 'radio') {
        if (seen.has(e.name)) continue; seen.add(e.name); const all = [...d.querySelectorAll(`input[type=radio][name="${e.name}"]`)], on = all.find(x => x.checked); if (!on) continue;
        let c = e.parentElement; while (c && !all.every(x => c.contains(x))) c = c.parentElement; if (c && c.closest('[hidden]')) continue;
        const part = /^([a-z]\w*?)_q\d$/i.exec(e.name); out.push([(part ? part[1].replace(/_/g, ' ') + ' – ' : '') + question(c, true), tx(lab(on)) || on.value]);
      } else if (e.type === 'checkbox') { if (e.checked) out.push([tx(lab(e)) || question(e.parentElement), '✓']); }
      else { const v = e.tagName === 'SELECT' ? (e.selectedOptions[0] ? e.selectedOptions[0].text : '') : e.value.trim(); if (!v || !(lab(e) || e).offsetParent) continue; const q = [tx(lab(e)) || question(e.parentElement), lab(e) ? '' : e.placeholder].filter(Boolean).join(' – ') || e.id, bd = d.getElementById('score_' + e.id); if (/^(ic|no\. ?kp|nric)\b/i.test(q)) continue; out.push([q, v + (bd ? ` (${tx(bd)})` : '')]); }
    }
    return out.map(([q, a]) => q ? `${q.replace(/^(\d{1,2})\s*(?=[A-Za-z])/, '$1. ').replace(/[:*\s]+$/, '')}: ${a}` : a).join('\n');
  }

  /* Alat asal dalam iframe + bar simpan/cetak */
  function framed(x) {
    view.className = 'frame'; view.innerHTML = `<iframe title="${esc(nm(x))}" src="tools/${x.id}.html" allow="camera"></iframe><div class="bar"><button class="btn" id="sv">${t('Simpan', 'Save')}</button><button class="btn alt" id="pr">${t('Hantar / Cetak', 'Send / Print')}</button></div>`;
    const f = view.querySelector('iframe');
    f.onload = () => { const w = f.contentWindow; if (!O.native) return; w.print = () => O.printHTML(nm(x), O.snapshot(f.contentDocument)); const ck = w.HTMLAnchorElement.prototype.click; w.HTMLAnchorElement.prototype.click = function () { if (this.download && /^(blob|data):/.test(this.href)) { const n = this.download; w.fetch(this.href).then(r => r.blob()).then(b => O.save(n, b)); } else ck.call(this); }; };
    const grab = () => {
      const d = f.contentDocument, v = ids => { for (const i of ids) { const e = d.getElementById(i); if (e && e.value && e.value.trim()) return e.value.trim(); } return ''; };
      const vis = s => [...d.querySelectorAll(s)].filter(e => e.offsetParent !== null && e.innerText.trim());
      const box = vis('.final-result.show, #verdict.show, .result.show, #resultCard.show, #overallVerdict'); if (!box.length) { O.toast(t('Lengkapkan borang dan kira keputusan dahulu', 'Complete the form and calculate a result first')); return null; }
      const clean = e => { const c = [...e.querySelectorAll('.json-preview,.qr-payload-preview,button,.qr-section')], old = c.map(b => b.style.display); c.forEach(b => b.style.display = 'none'); const s = e.innerText; c.forEach((b, i) => b.style.display = old[i]); return s.replace(/[ \t]*\t[ \t]*/g, ' – ').replace(/\n{2,}/g, '\n').trim(); };
      let txt = box.map(clean).join('\n'); const era = d.getElementById('eraSummaryBody'); if (era) txt += '\n' + [...era.rows].map(r => r.cells[0].innerText + ': ' + r.cells[1].innerText + ' (' + r.cells[3].innerText + ')').join('\n');
      const h = box.map(b => b.querySelector('.severity,.score-line,.bmi-value,.score-total,#rebaAction,#rulaAction,#rosaAction,#verdictText,#overallText')).find(Boolean);
      const big = d.querySelector('#rebaFinal,#rulaScore,#rosaScoreBig,.bmi-value'); let sum = ((big ? big.innerText.trim() + ' — ' : '') + ((h && h !== big && h.innerText) || d.querySelector('.category')?.innerText || '')).replace(/\s+/g, ' ').trim();
      const L = txt.split('\n').map(l => l.replace(/\s+/g, ' ').trim()), tot = L.find(l => /^(total|jumlah)\b.*\d/i.test(l));
      if (x.id === 'LEO26_participants') { const pick = k => { const i = L.findIndex(l => l.startsWith(k)); const m = i < 0 ? null : (L[i] + ' ' + (L[i + 1] || '')).match(/(\d+) · (HIGH|LOW)/); return m ? m[1] + ' ' + m[2] : '—'; }; sum = `JC ${pick('Job Control')} · WD ${pick('Work Demand')} · JS ${pick('Job Support')}`; }
      else if (tot && !sum.includes(tot)) sum = sum ? tot.replace(sum, '').trim() + ' — ' + sum : tot;
      if (!sum) sum = L.slice(0, 2).join(' ');
      return { tool: x.id, title: nm(x), name: O.mask(v(['name', 'patientName', 'participantName', 'userName', 'employeeName', x.id === 'REBA' || x.id === 'RULA' ? 'assessorName' : '_'])), site: v(['companyName', 'groupName', 'taskName']), summary: O.mask(sum).slice(0, 160), level: /very high|high risk|\bHIGH\b|severe|obese|poor practice|ADVANCED ERA REQUIRED$/i.test(sum) && !/no advanced/i.test(sum) ? 'high' : 'na', detail: O.mask(txt), answers: O.mask(answers(d)) };
    };
    $('#sv').onclick = () => { const r = grab(); if (r) O.rec.add(r); };
    $('#pr').onclick = () => { const r = grab(); if (r) O.send(r); };
  }
  function tool(id) {
    const x = O.TOOLS.find(k => k.id === id); if (!x || typeof x.run === 'string') return go('#/');
    $('#title').textContent = nm(x); if (!x.run) return framed(x);
    const el = document.createElement('div'); el.dataset.tool = id; view.append(el); cleanup = x.run(el, nm(x)) || null;
  }

  function records() {
    const all = O.rec.all(); let q = '', f = '';
    view.innerHTML = `<div>${all.length ? `<input class="search" type="search" placeholder="${t('Cari nama, lokasi atau alat', 'Search name, site or tool')}" aria-label="${t('Cari', 'Search')}"><div class="kpi"><div>${t('Rekod', 'Records')}<b>${all.length}</b></div><div>${t('Risiko tinggi', 'High risk')}<b class="high">${all.filter(r => r.level === 'high').length}</b></div><div>${t('30 hari lepas', 'Last 30 days')}<b>${all.filter(r => r.ts > Date.now() - 2592e6).length}</b></div></div><label class="f">${t('Alat', 'Tool')}<select id="ft"><option value="">${t('Semua', 'All')}</option>${[...new Set(all.map(r => r.title))].sort().map(x => `<option>${esc(x)}</option>`).join('')}</select></label><div id="ls"></div><div class="acts"><button class="btn alt" id="csv">${t('Eksport CSV (Excel)', 'Export CSV (Excel)')}</button></div>` : `<div class="card"><h3>${t('Belum ada rekod', 'No records yet')}</h3><p class="mut">${t('Buka mana-mana alat, kira keputusan, kemudian tekan Simpan.', 'Open any tool, get a result, then press Save.')}</p><a class="btn" href="#/">${t('Pilih alat', 'Choose a tool')}</a></div>`}</div>`;
    if (!all.length) return;
    const list = () => all.filter(r => (!f || r.title === f) && (!q || [r.name, r.site, r.title, r.summary].join(' ').toLowerCase().includes(q)));
    const draw = () => { $('#ls').innerHTML = list().map(r => `<button class="rec" data-i="${r.id}"><b>${esc(r.title)}</b> <span class="${r.level}">${LV[r.level]()}</span><br>${esc(r.summary)}<br><span class="mut">${esc([r.name, r.site, O.when(r.ts)].filter(Boolean).join(' · '))}</span></button>`).join('') || `<p class="mut">${t('Tiada padanan.', 'No match.')}</p>`; $('#ls').querySelectorAll('.rec').forEach(b => b.onclick = () => go('#/r/' + b.dataset.i)); };
    view.querySelector('.search').oninput = e => { q = e.target.value.toLowerCase(); draw(); }; $('#ft').onchange = e => { f = e.target.value; draw(); };
    const cell = v => { v = String(v); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    $('#csv').onclick = () => O.save('ohd-rekod.csv', new Blob(['\ufeff' + [['Tarikh', 'Alat', 'Nama', 'Lokasi', 'Ringkasan', 'Tahap', 'Butiran', 'Jawapan'], ...list().map(r => [new Date(r.ts).toISOString(), r.title, r.name, r.site, r.summary, LV[r.level](), r.detail, r.answers || ''])].map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
    draw();
  }
  function record(id) {
    const r = O.rec.all().find(x => x.id === id); if (!r) return go('#/records'); $('#title').textContent = r.title;
    view.innerHTML = `<div class="card res ${r.level}"><div class="mut">${esc([r.name, r.site, O.when(r.ts)].filter(Boolean).join(' · '))}</div><div class="big ${r.level}">${esc(r.summary)}</div><div class="pre" style="margin-top:12px">${esc(r.detail)}</div>${r.answers ? `<details><summary>${t('Jawapan borang', 'Form answers')}</summary><div class="pre mut">${esc(r.answers)}</div></details>` : ''}<div class="acts"><button class="btn" id="p">${t('Hantar / Cetak', 'Send / Print')}</button><button class="btn bad" id="d">${t('Padam', 'Delete')}</button></div></div>`;
    $('#p').onclick = () => O.send(r); $('#d').onclick = () => { if (confirm(t('Padam rekod ini?', 'Delete this record?'))) { O.rec.del(id); go('#/records'); } };
  }

  function settings() {
    const rel = 'https://github.com/SyaifulAris/ohd-superapp/releases/latest/download/', ios = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    view.innerHTML = `<div>${isApp ? '' : `<div class="card"><h3>${t('Pasang app ini', 'Install this app')}</h3><p><b>Android:</b> <a href="${rel}OHD-Superapp.apk">${t('muat turun APK', 'download the APK')}</a> ${t('(boleh baca sensor cahaya)', '(can read the light sensor)')}</p><p><b>Windows:</b> <a href="${rel}OHD-Superapp-Setup.exe">${t('muat turun pemasang', 'download the installer')}</a></p><p><b>iPhone:</b> ${t('buka laman ini dalam Safari, tekan Kongsi, kemudian Tambah ke Skrin Utama.', 'open this page in Safari, tap Share, then Add to Home Screen.')}</p>${prompt && !ios ? `<button class="btn" id="in">${t('Pasang terus dari pelayar', 'Install from the browser')}</button>` : ''}</div>`}
      <div class="card"><h3>${t('Sandaran data', 'Data backup')}</h3><p class="mut">${t('Rekod disimpan dalam peranti ini sahaja dan tidak dihantar ke mana-mana. Fail sandaran tidak disulitkan, jadi simpan di tempat selamat.', 'Records stay on this device only and are not sent anywhere. The backup file is not encrypted, so keep it somewhere safe.')}</p><div class="acts"><button class="btn" id="ex">${t('Muat turun sandaran', 'Download backup')}</button><button class="btn alt" id="im">${t('Pulihkan sandaran', 'Restore backup')}</button><button class="btn bad" id="wi">${t('Padam semua data', 'Delete all data')}</button></div><input type="file" id="fi" accept=".json,application/json" hidden></div>
      <div class="card"><h3>${t('Tentang', 'About')}</h3><p>OHD Superapp v${O.VERSION}</p><p class="mut">${t('Dinaik taraf oleh Dr Syaiful Aris daripada projek asal', 'Upgraded by Dr Syaiful Aris from the original project')} <a href="https://github.com/ihsanmyhealth-art/ohd-superapp" target="_blank" rel="noopener">ihsanmyhealth-art/ohd-superapp</a>. ${t('Alat saringan sahaja; bukan pengganti penilaian orang yang kompeten atau diagnosis doktor. Sesetengah borang (contohnya MMSE, Epworth, STOP-Bang, IPSS) mempunyai hak cipta pemilik masing-masing.', 'Screening tools only; not a substitute for a competent person’s assessment or a medical diagnosis. Some forms (e.g. MMSE, Epworth, STOP-Bang, IPSS) are the copyright of their owners.')}</p></div></div>`;
    if ($('#in')) $('#in').onclick = async () => { prompt.prompt(); await prompt.userChoice; prompt = null; settings(); };
    $('#ex').onclick = () => O.save('ohd-sandaran.json', new Blob([JSON.stringify({ app: 'ohd-superapp', v: 1, records: O.rec.all() })], { type: 'application/json' }));
    $('#im').onclick = () => $('#fi').click();
    $('#fi').onchange = async e => { try { const j = JSON.parse(await e.target.files[0].text()); if (j.app !== 'ohd-superapp' || !Array.isArray(j.records)) throw 0; O.toast(O.rec.merge(j.records) + t(' rekod dipulihkan', ' records restored')); } catch (x) { O.toast(t('Fail sandaran tidak sah', 'Not a valid backup file')); } };
    $('#wi').onclick = () => { if (confirm(t('Padam SEMUA rekod dan tetapan pada peranti ini? Tindakan ini kekal.', 'Delete ALL records and settings on this device? This is permanent.'))) { try { localStorage.clear(); } catch (e) { } location.reload(); } };
  }

  let stale = false;
  function go(h) { if (location.hash === h) route(); else location.hash = h; }
  function route() {
    if (cleanup) { try { cleanup(); } catch (e) { } cleanup = null; }
    const h = location.hash.slice(2), p = h.split('/'); if (stale && p[0] !== 't') return location.reload(); view.className = ''; view.innerHTML = ''; view.scrollTop = 0;
    const tab = p[0] === 'records' || p[0] === 'r' ? 1 : p[0] === 'settings' ? 2 : 0;
    $('#title').textContent = ['OHD Superapp', t('Rekod', 'Records'), t('Tetapan', 'Settings')][tab];
    $('#nav').innerHTML = [['#/', t('Alat', 'Tools')], ['#/records', t('Rekod', 'Records')], ['#/settings', t('Tetapan', 'Settings')]].map(([u, l], i) => `<a href="${u}"${i === tab ? ' class="on" aria-current="page"' : ''}>${icon(['_tools', '_records', '_settings'][i])}${l}</a>`).join('');
    const sub = p[0] === 't' || p[0] === 'r'; $('#back').hidden = !sub; $('#nav').hidden = p[0] === 't'; $('#nav').style.display = p[0] === 't' ? 'none' : '';
    $('#back').onclick = () => go(p[0] === 'r' ? '#/records' : '#/');
    $('#lang').textContent = O.lang === 'en' ? 'BM' : 'EN'; document.documentElement.lang = O.lang;
    if (p[0] === 't') tool(p[1]); else if (p[0] === 'r') record(p[1]); else [home, records, settings][tab]();
  }
  $('#lang').onclick = () => { O.lang = O.lang === 'en' ? 'ms' : 'en'; O.LS.set('lang', O.lang); route(); };
  $('#theme').onclick = () => { const n = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; O.LS.set('theme', n); theme(n); if (!location.hash.startsWith('#/t/')) route(); };
  // Dipanggil oleh butang Back Android: pulangkan true jika app telah mengendalikannya
  window.__ohdBack = () => { if (!$('#back').hidden) { $('#back').click(); return true; } if (location.hash && location.hash !== '#/') { go('#/'); return true; } return false; };
  addEventListener('hashchange', route); addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; if (location.hash === '#/settings') settings(); });
  // Versi baharu dipakai terus; borang yang sedang diisi tidak diganggu sehingga pengguna keluar daripadanya
  if (navigator.serviceWorker && !O.native && !window.OHDDesktop && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    const sw = navigator.serviceWorker, had = !!sw.controller;
    sw.addEventListener('controllerchange', () => { if (!had) return; stale = true; if (!location.hash.startsWith('#/t/')) location.reload(); });
    sw.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => { }); })).catch(() => { });
  }
  route();
})();
