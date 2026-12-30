/* GAD-7: saringan kebimbangan (Spitzer 2006; versi Melayu disahkan oleh Sherina Mohd Sidik 2012, titik potong 8). Saringan sahaja, bukan diagnosis. */
(() => {
  const O = window.OHD, { val, txt, result, esc } = O.ui, t = (a, b) => O.t(a, b);
  const Q = O.gadItems = [
    ['Berasa resah, gelisah atau tegang', 'Feeling nervous, anxious, or on edge'],
    ['Tidak dapat menghentikan atau mengawal kebimbangan', 'Not being able to stop or control worrying'],
    ['Terlalu bimbang mengenai pelbagai perkara yang berlainan', 'Worrying too much about different things'],
    ['Mempunyai masalah untuk bertenang', 'Trouble relaxing'],
    ['Terlalu resah sehingga susah untuk berdiam diri', 'Being so restless that it is hard to sit still'],
    ['Mudah menjadi rimas dan menjengkelkan', 'Becoming easily annoyed or irritable'],
    ['Berasa takut bahawa sesuatu yang buruk akan terjadi', 'Feeling afraid, as if something awful might happen']];
  const A = [['Tidak pernah sama sekali', 'Not at all'], ['Beberapa hari', 'Several days'], ['Lebih dari seminggu', 'More than half the days'], ['Hampir setiap hari', 'Nearly every day']];
  const F = [['Tidak sukar langsung', 'Not difficult at all'], ['Agak sukar', 'Somewhat difficult'], ['Sangat sukar', 'Very difficult'], ['Teramat sukar', 'Extremely difficult']];
  O.gadScore = a => {
    if (a.length !== 7 || a.some(x => !(Number.isInteger(x) && x >= 0 && x <= 3))) return null;
    const s = a.reduce((x, y) => x + y, 0), b = s >= 15 ? 3 : s >= 10 ? 2 : s >= 5 ? 1 : 0; return { s, b, pos: s >= 8, level: ['low', 'mid', 'mid', 'high'][b] };
  };
  function run(el, title) {
    const B = [t('minimum', 'minimal'), t('ringan', 'mild'), t('sederhana', 'moderate'), t('teruk', 'severe')];
    const item = (n, q, o, sc) => `<fieldset class="card gq" data-q="${n}"><legend>${esc(q)}</legend>${o.map((x, i) => `<label><input type="radio" name="${n}" value="${i}"><span>${esc(t(...x))}</span>${sc ? `<b>${i}</b>` : ''}</label>`).join('')}</fieldset>`;
    el.innerHTML = `<style>.gq{border:1px solid var(--line);min-width:0;margin-inline:0}.gq legend{float:left;width:100%;font-weight:700;padding:0 0 10px}.gq label{clear:both;display:flex;align-items:center;gap:12px;min-height:48px;padding:8px 12px;margin-top:8px;border:1px solid var(--line);border-radius:12px;background:var(--bg);cursor:pointer}.gq span{flex:1}.gq b{color:var(--mut)}.gq input{width:22px;height:22px;flex:none;margin:0;accent-color:var(--pri)}.gq label:has(:checked){border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri)}.gq.miss{border-color:var(--bad)}</style>
      <div class="note">${t('Dalam tempoh <b>2 minggu lepas</b>, berapa kerap anda terganggu oleh masalah berikut?', 'Over the <b>last 2 weeks</b>, how often have you been bothered by the following problems?')}</div>
      <div class="card"><div class="row">${txt('_name', t('Nama pekerja (pilihan)', 'Worker name (optional)'))}${txt('_site', t('Majikan / lokasi', 'Employer / site'), O.LS.get('site', ''))}</div></div>
      ${Q.map((q, i) => item('g' + i, `${i + 1}. ${t(...q)}`, A, 1)).join('')}
      ${item('gf', t('Pilihan: Setakat mana masalah ini menyukarkan anda bekerja, mengurus hal rumah atau bergaul? (tidak dikira dalam skor)', 'Optional: How difficult have these problems made it to do your work, take care of things at home, or get along with people? (not scored)'), F)}
      <button class="btn" id="ok">${t('Kira skor', 'Get score')}</button>`;
    const get = n => { const x = el.querySelector(`[name=${n}]:checked`); return x ? +x.value : null; };
    el.addEventListener('change', e => { const q = e.target.closest('.gq'); if (q) q.classList.remove('miss'); const r = el.querySelector('.res'); if (r) r.remove(); });
    el.querySelector('#ok').onclick = () => {
      const a = Q.map((_, i) => get('g' + i)), m = a.indexOf(null);
      if (m >= 0) { a.forEach((x, i) => x === null && el.querySelector(`[data-q=g${i}]`).classList.add('miss')); el.querySelector(`[data-q=g${m}]`).scrollIntoView({ behavior: 'smooth', block: 'center' }); return O.toast(t(`Soalan ${m + 1} belum dijawab`, `Question ${m + 1} is not answered`)); }
      const r = O.gadScore(a), f = get('gf');
      const act = r.b === 3 ? t('Rujuk doktor segera untuk penilaian penuh dan rawatan.', 'Refer to a doctor promptly for full assessment and treatment.') : r.pos ? t('Saringan positif. Aturkan penilaian doktor untuk mengesahkan diagnosis.', 'Positive screen. Arrange a doctor’s assessment to confirm the diagnosis.') : r.b ? t('Beri sokongan dan nasihat; ulang saringan jika simptom berterusan.', 'Offer support and advice; repeat the screen if symptoms persist.') : t('Tiada tindakan khusus. Ulang jika ada simptom.', 'No specific action. Repeat if symptoms appear.');
      result(el, title, { level: r.level, summary: `GAD-7: ${r.s}/21, ${t('kebimbangan', 'anxiety')} ${B[r.b]}`.replace(/anxiety (\w+)$/, '$1 anxiety'), lines: [
        [t('Saringan (titik potong 8)', 'Screen (cut-off 8)'), r.pos ? t('Positif', 'Positive') : t('Negatif', 'Negative')], [t('Tindakan', 'Action'), act],
        ...(f === null ? [] : [[t('Kesan pada kerja dan harian', 'Effect on work and daily life'), t(...F[f])]]),
        [t('Jawapan', 'Answers'), null], ...Q.map((q, i) => [`${i + 1}. ${t(...q)}`, `${a[i]} (${t(...A[a[i]])})`])],
        note: (r.b ? t('Bagi doktor: buat juga PHQ-9 dan tanya terus tentang keselamatan diri, kerana GAD-7 tidak menanyakannya. Timbang tiroid, kafein, ubat, alkohol atau dadah, dan punca di tempat kerja.\n\n', 'For the doctor: also do a PHQ-9 and ask directly about personal safety, because the GAD-7 does not. Consider thyroid disease, caffeine, medicines, alcohol or drugs, and causes at work.\n\n') : '')
          + t('Perlu bantuan sekarang? 999 (kecemasan) · Talian HEAL 15555 · Befrienders KL 03-7627 2929.\n\nSaringan sahaja, bukan diagnosis. Tahap: 0–4 minimum, 5–9 ringan, 10–14 sederhana, 15–21 teruk (Spitzer 2006). Titik potong 8: versi Melayu, wanita di klinik primer (Sherina 2012).', 'Need help now? 999 (emergency) · Talian HEAL 15555 · Befrienders KL 03-7627 2929.\n\nA screen, not a diagnosis. Bands: 0–4 minimal, 5–9 mild, 10–14 moderate, 15–21 severe (Spitzer 2006). Cut-off 8: Malay version, women in primary care (Sherina 2012).'),
        foot: t('SULIT PERUBATAN. Jangan serahkan skor atau jawapan kepada majikan; guna laporan FFW.', 'MEDICAL IN CONFIDENCE. Do not give the score or answers to the employer; use the FFW report.') });
    };
  }
  O.TOOLS.splice(O.TOOLS.findIndex(x => x.id === 'PHQ9') + 1, 0, O.tool(['gad7', 'psy', 'GAD', 'GAD-7', 'GAD-7', 'Saringan kebimbangan (anxiety)', 'Anxiety screening', run]));
})();
