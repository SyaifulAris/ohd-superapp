(function () {
  'use strict';
  const LS = { get(k, d) { try { const v = localStorage.getItem('ohd.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('ohd.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } } };
  const native = window.OHDNative || null;
  const O = window.OHD = {
    VERSION: '__VERSION__', LS, native, lang: LS.get('lang', 'ms'),
    t: (ms, en) => O.lang === 'en' ? en : ms,
    esc: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    toast(m) { const e = document.getElementById('toast'); e.textContent = m; e.classList.add('on'); clearTimeout(O._t); O._t = setTimeout(() => e.classList.remove('on'), 2800); },
    fmt: (x, d = 1) => Number.isFinite(x) ? x.toFixed(d) : '—',
    when: ts => new Date(ts).toLocaleString(O.lang === 'en' ? 'en-MY' : 'ms-MY', { dateStyle: 'medium', timeStyle: 'short' }),
    // No. KP disembunyikan sebelum disimpan
    mask: s => String(s).replace(/\b\d{6}[- ]?\d{2}[- ]?(\d{4})\b/g, '******-**-$1')
  };
  /* ---- Rekod (dalam peranti sahaja) ---- */
  const R = O.rec = {
    all: () => LS.get('records', []),
    add(r) { const l = R.all(); r.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); r.ts = Date.now(); l.unshift(r); const ok = LS.set('records', l); O.toast(ok ? O.t('Disimpan dalam Rekod', 'Saved to Records') : O.t('Gagal simpan — storan penuh atau disekat', 'Could not save — storage full or blocked')); return ok; },
    del(id) { LS.set('records', R.all().filter(x => x.id !== id)); },
    merge(list) { const l = R.all(), ids = new Set(l.map(x => x.id)); let n = 0; for (const x of list) if (x && typeof x.id === 'string' && !ids.has(x.id) && x.title && Number.isFinite(x.ts)) { l.push({ id: x.id, ts: x.ts, tool: String(x.tool || ''), title: String(x.title), name: String(x.name || ''), site: String(x.site || ''), summary: String(x.summary || ''), level: ['low', 'mid', 'high', 'na'].includes(x.level) ? x.level : 'na', detail: String(x.detail || '') }); n++; } l.sort((a, b) => b.ts - a.ts); LS.set('records', l); return n; }
  };
  /* ---- Fail & cetak ---- */
  const b64 = blob => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(blob); });
  O.save = async (name, blob) => {
    if (native) return native.saveFile(name, blob.type || 'application/octet-stream', await b64(blob));
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  O.report = r => `<!DOCTYPE html><html lang="${O.lang}"><head><meta charset="utf-8"><title>${O.esc(r.title)}</title><style>body{font:11pt/1.5 Arial,sans-serif;color:#111;margin:18mm}h1{font-size:17pt;margin:0;color:#0f3d3a}header{border-bottom:3px solid #0b6e69;padding-bottom:8px;margin-bottom:14px}dl{display:grid;grid-template-columns:130px 1fr;gap:4px 12px}dt{color:#555}dd{margin:0}.s{font-size:14pt;font-weight:bold;margin:14px 0;padding:10px;border:2px solid #0b6e69}pre{font:10.5pt/1.5 Arial,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere}footer{margin-top:30px;border-top:1px solid #999;padding-top:8px;font-size:9pt;color:#444}.sg{margin-top:46px;width:240px;border-top:1px solid #111;padding-top:4px}</style></head><body><header><h1>${O.esc(r.title)}</h1><div>OHD Superapp</div></header><dl><dt>${O.t('Nama', 'Name')}</dt><dd>${O.esc(r.name || '—')}</dd><dt>${O.t('Majikan / lokasi', 'Employer / site')}</dt><dd>${O.esc(r.site || '—')}</dd><dt>${O.t('Tarikh', 'Date')}</dt><dd>${O.esc(O.when(r.ts || Date.now()))}</dd></dl><div class="s">${O.esc(r.summary)}</div><pre>${O.esc(r.detail)}</pre><div class="sg">${O.t('Penilai', 'Assessor')}</div><footer>${O.t('Alat saringan sahaja. Keputusan akhir perlu ditentukan oleh orang yang kompeten.', 'Screening tool only. Final decisions rest with a competent person.')}</footer></body></html>`;
  O.printHTML = (title, html) => {
    if (native) return native.printHtml(title, html);
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;right:0;bottom:0'; f.srcdoc = html;
    f.onload = () => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); }; document.body.append(f);
  };
  O.share = async r => {
    const text = `${r.title}\n${r.name ? r.name + '\n' : ''}${r.site ? r.site + '\n' : ''}${r.summary}\n\n${r.detail}`;
    try { if (native) return native.share(r.title, text); if (navigator.share) return await navigator.share({ title: r.title, text }); await navigator.clipboard.writeText(text); O.toast(O.t('Disalin', 'Copied')); } catch (e) { if (e.name !== 'AbortError') O.toast(O.t('Tidak dapat dikongsi', 'Could not share')); }
  };
  /* Salinan statik borang dalam iframe untuk dicetak dalam app Android */
  O.snapshot = doc => {
    const c = doc.documentElement.cloneNode(true), src = doc.querySelectorAll('input,select,textarea,canvas'), dst = c.querySelectorAll('input,select,textarea,canvas');
    src.forEach((s, i) => { const d = dst[i]; if (s.tagName === 'CANVAS') { const im = doc.createElement('img'); try { im.src = s.toDataURL(); } catch (e) { } d.replaceWith(im); } else if (s.tagName === 'SELECT') [...d.options].forEach((o, j) => o.toggleAttribute('selected', j === s.selectedIndex)); else if (s.type === 'checkbox' || s.type === 'radio') d.toggleAttribute('checked', s.checked); else if (s.tagName === 'TEXTAREA') d.textContent = s.value; else d.setAttribute('value', s.value); });
    c.querySelectorAll('script').forEach(s => s.remove()); return '<!DOCTYPE html>' + c.outerHTML;
  };
})();
