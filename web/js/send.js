/* Hantar penilaian: WhatsApp, e-mel, PDF, cetak */
(function () {
  'use strict';
  const O = window.OHD, t = O.t, esc = O.esc, native = O.native;
  let libs = null;
  const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error(u)); document.head.append(s); });
  const b64 = async u => { const r = await fetch(u); if (!r.ok) throw new Error(u); const a = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(s); };
  const load = () => libs || (libs = Promise.all([window.jspdf || script('vendor/jspdf.umd.min.js'), b64('fonts/ohd.ttf'), b64('fonts/ohd-b.ttf')]).catch(e => { libs = null; throw e; }));

  O.pdf = async r => {
    const [, fr, fb] = await load(), D = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
    D.addFileToVFS('r.ttf', fr); D.addFont('r.ttf', 'ohd', 'normal'); D.addFileToVFS('b.ttf', fb); D.addFont('b.ttf', 'ohd', 'bold');
    const L = 18, W = 174, END = 278; let y = 0;
    const font = (s, b, c) => { D.setFont('ohd', b ? 'bold' : 'normal'); D.setFontSize(s); D.setTextColor(c || '#1a2b2c'); };
    const room = h => { if (y + h > END) { D.addPage(); y = 18; } };
    const para = (s, size, b, c, x = L, w = W) => { font(size, b, c); const lh = size * .5; for (const l of D.splitTextToSize(String(s), w)) { room(lh); font(size, b, c); D.text(l, x, y); y += lh; } };
    D.setFillColor('#0f3d3a'); D.rect(0, 0, 210, 26, 'F'); font(15, 1, '#ffffff'); D.text(D.splitTextToSize(r.title, W)[0], L, 13); font(9, 0, '#cfe6e2'); D.text('OHD Superapp', L, 20);
    y = 36;
    for (const [k, v] of [[t('Nama', 'Name'), r.name], [t('Majikan / lokasi', 'Employer / site'), r.site], [t('Tarikh', 'Date'), O.when(r.ts || Date.now())]]) { font(10, 0, '#5a6f70'); D.text(k, L, y); para(v || '—', 10, 1, 0, L + 42, W - 42); y += 1; }
    y += 2; font(12, 1); const S = D.splitTextToSize(r.summary, W - 10), h = S.length * 6 + 7, col = { high: '#b3261e', mid: '#a85b00', low: '#1c7c3c' }[r.level] || '#0b6e69';
    room(h); D.setDrawColor(col); D.setLineWidth(.7); D.roundedRect(L, y, W, h, 2, 2); font(12, 1, col); S.forEach((l, i) => D.text(l, L + 5, y + 8 + i * 6)); y += h + 8;
    for (const l of String(r.detail).split('\n')) { if (l.startsWith('■ ')) { y += 2; room(26); para(l.slice(2), 11.5, 1, '#0b6e69'); y += .5; } else if (l.trim()) { para(l, 10); y += .6; } else y += 2.5; }
    if (r.answers) { y += 4; room(14); para(t('Jawapan borang', 'Form answers'), 11.5, 1, '#0b6e69'); y += 1; for (const l of r.answers.split('\n')) { para(l, 9); y += .8; } }
    room(34); y += 20; D.setDrawColor('#1a2b2c'); D.setLineWidth(.3); D.line(L, y, L + 65, y); D.line(L + 95, y, L + 150, y); y += 5; font(9, 0); D.text(t('Nama dan tandatangan penilai', 'Assessor name and signature'), L, y); D.text(t('Tarikh', 'Date'), L + 95, y);
    const n = D.getNumberOfPages(); for (let i = 1; i <= n; i++) { D.setPage(i); font(8, 0, '#5a6f70'); D.text(r.foot || t('Alat saringan sahaja. Keputusan akhir ditentukan oleh orang yang kompeten.', 'Screening tool only. Final decisions rest with a competent person.'), L, 289); D.text(`${i} / ${n}`, 192, 289, { align: 'right' }); }
    return D.output('blob');
  };
  const fname = r => { const d = new Date(r.ts || Date.now()); return `OHD-${String(r.tool || 'penilaian').replace(/[^A-Za-z0-9]+/g, '-')}-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.pdf`; };
  const cut = (s, n) => s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + ' …' : s;
  const plain = (r, n) => cut([r.title, r.name && t('Nama', 'Name') + ': ' + r.name, r.site && t('Majikan / lokasi', 'Employer / site') + ': ' + r.site, t('Tarikh', 'Date') + ': ' + O.when(r.ts || Date.now()), '', r.summary, '', r.detail].filter(x => x !== '' && x != null && x !== undefined || x === '').join('\n').replace(/\n{3,}/g, '\n\n'), n);

  O.send = r => {
    document.getElementById('send')?.remove();
    const dlg = document.createElement('dialog'), ic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${window.OHDIcons['_' + k] || ''}</svg>`; dlg.id = 'send';
    let file = null; const name = fname(r), canFile = native ? !!native.sendFile : !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }));
    const mail = () => { const e = dlg.querySelector('input').value.trim(); return e; };
    dlg.innerHTML = `<h3>${t('Hantar atau cetak', 'Send or print')}</h3><p class="mut">${esc(r.title)} · ${esc(cut(r.summary, 90))}</p>
      <a class="opt wa" id="s-wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(plain(r, 1500))}">${ic('wa')}<span><b>WhatsApp</b><small>${t('Hantar ringkasan sebagai mesej', 'Send a summary as a message')}</small></span></a>
      ${canFile ? `<button class="opt wa" id="s-file">${ic('share')}<span><b>${t('WhatsApp dengan fail PDF', 'WhatsApp with PDF file')}</b><small>${native ? t('Laporan penuh sebagai lampiran', 'Full report as an attachment') : t('Pilih WhatsApp atau app lain dalam senarai', 'Pick WhatsApp or another app from the list')}</small></span></button>` : ''}
      <button class="opt" id="s-pdf">${ic('pdf')}<span><b>${t('Muat turun PDF', 'Download PDF')}</b><small>${esc(name)}</small></span></button>
      <button class="opt" id="s-pr">${ic('print')}<span><b>${t('Cetak', 'Print')}</b><small>A4</small></span></button>
      <label class="f">${t('E-mel penerima (pilihan)', 'Recipient email (optional)')}<input type="email" autocomplete="email" placeholder="nama@contoh.com"></label>
      <button class="opt" id="s-em">${ic('mail')}<span><b>${t('Hantar e-mel', 'Send email')}</b><small>${native ? t('PDF dilampirkan terus', 'PDF attached for you') : t('PDF dimuat turun; lampirkan pada e-mel yang dibuka', 'PDF downloads; attach it to the email that opens')}</small></span></button>
      <p class="mut">${r.foot ? '<b>' + O.esc(r.foot) + '</b> ' : ''}${t('Keputusan ini maklumat kesihatan. Semak penerima sebelum menghantar.', 'This result is health information. Check the recipient before sending.')}</p><button class="btn alt" id="s-x">${t('Tutup', 'Close')}</button>`;
    document.body.append(dlg); const q = s => dlg.querySelector(s), close = () => { dlg.close(); dlg.remove(); };
    const ready = O.pdf(r).then(b => (file = new File([b], name, { type: 'application/pdf' })));
    ready.catch(() => { });
    const withFile = fn => async () => { try { await fn(file || await ready); } catch (e) { if (e && e.name !== 'AbortError') O.toast(t('PDF tidak dapat dihantar. Cuba Cetak.', 'Could not send the PDF. Try Print.')); } };
    const nat = (target, f) => new Promise((ok, no) => { const x = new FileReader(); x.onerror = no; x.onload = () => { native.sendFile(target, name, x.result.split(',')[1], `${r.title} – ${r.summary}`.slice(0, 150), plain(r, 900), mail()); ok(); }; x.readAsDataURL(f); });
    q('#s-pdf').onclick = withFile(async f => { await O.save(name, f); if (!native) O.toast(t('PDF dimuat turun', 'PDF downloaded')); });
    q('#s-pr').onclick = () => { close(); O.printHTML(r.title, O.report(r)); };
    if (q('#s-file')) q('#s-file').onclick = withFile(f => native ? nat('whatsapp', f) : navigator.share({ files: [f], title: r.title }));
    q('#s-em').onclick = async () => {
      const e = mail(); if (e && !/^[^\s@,;?&]+@[^\s@,;?&]+\.[^\s@,;?&]+$/.test(e)) { q('input').focus(); return O.toast(t('Alamat e-mel tidak sah', 'Invalid email address')); }
      if (native && native.sendFile) return withFile(f => nat('email', f))();
      const a = document.createElement('a'); a.href = `mailto:${encodeURIComponent(e).replace('%40', '@')}?subject=${encodeURIComponent(cut(r.title + ' – ' + r.summary, 120))}&body=${encodeURIComponent(plain(r, 700).replace(/\n/g, '\r\n'))}`;
      await withFile(f => O.save(name, f))(); a.click();
    };
    q('#s-x').onclick = close; dlg.addEventListener('cancel', () => setTimeout(() => dlg.remove())); dlg.onclick = e => { if (e.target === dlg) close(); };
    dlg.showModal();
  };
})();
