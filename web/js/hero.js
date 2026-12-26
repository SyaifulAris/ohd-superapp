/* Ilustrasi muka depan (lukisan asal) + jam. Langit berubah ikut waktu. */
(function () {
  'use strict';
  const SKY = { pagi: ['#17506b', '#e59a6b', '#ffd9a0'], siang: ['#0b5f73', '#3aa3a8', '#bfe6d8'], petang: ['#3b2f63', '#c4576a', '#ffb765'], malam: ['#0a1730', '#16325a', '#2f5d7c'] };
  const phase = h => h >= 6 && h < 9 ? 'pagi' : h >= 9 && h < 17 ? 'siang' : h >= 17 && h < 20 ? 'petang' : 'malam';
  const face = (x, y, s) => `<ellipse cx="${x}" cy="${y}" rx="19" ry="22" fill="${s}"/><circle cx="${x - 7}" cy="${y}" r="2" fill="#2a1c17"/><circle cx="${x + 7}" cy="${y}" r="2" fill="#2a1c17"/><path d="M${x - 10} ${y - 6}q3-3 6 0M${x + 4} ${y - 6}q3-3 6 0" fill="none" stroke="#2a1c17" stroke-width="1.6" stroke-linecap="round"/><path d="M${x - 6} ${y + 9}q6 6 12 0" fill="none" stroke="#7a3327" stroke-width="2" stroke-linecap="round"/>`;
  const neck = (x, y, s) => `<rect x="${x - 8}" y="${y + 14}" width="16" height="20" rx="6" fill="${s}"/>`;
  const body = (x, y, c, w = 42) => `<path d="M${x - w} 262v-${262 - y - 52}q0-20 22-24l12-3h16l12 3q22 4 22 24v${262 - y - 52}z" fill="${c}"/>`;
  const helmet = (x, y, c) => `<path d="M${x - 22} ${y - 7}a22 22 0 0 1 44 0z" fill="${c}"/><rect x="${x - 27}" y="${y - 10}" width="54" height="6" rx="3" fill="${c}"/><path d="M${x - 4} ${y - 29}h8v20h-8z" fill="#fff" opacity=".45"/>`;
  function team() {
    const w = (x, y) => neck(x, y, '#b97b56') + body(x, y, '#27506e') + `<path d="M${x - 30} ${y + 31}l14-5 10 90h-30zM${x + 30} ${y + 31}l-14-5-10 90h30z" fill="#ff7a1a"/><path d="M${x - 31} ${y + 72}h25v9h-25zM${x + 6} ${y + 72}h25v9h-25z" fill="#f6f3c4"/>` + face(x, y, '#c98a62') + helmet(x, y, '#ffc928') + `<rect x="${x - 26}" y="${y - 7}" width="9" height="18" rx="4.5" fill="#d23b2f"/><rect x="${x + 17}" y="${y - 7}" width="9" height="18" rx="4.5" fill="#d23b2f"/>`;
    const d = (x, y) => body(x, y, '#fff', 44) + `<path d="M${x - 12} ${y + 26}h24l-12 34z" fill="#8fd0c8"/><path d="M${x} ${y - 28}c-26 0-29 24-27 40 1 16-4 24-10 30 20 14 54 14 74 0-6-6-11-14-10-30 2-16-1-40-27-40z" fill="#157f78"/>` + `<ellipse cx="${x}" cy="${y}" rx="17" ry="20" fill="#e3ae86"/>` + face(x, y, '#e3ae86').replace(/<ellipse[^>]*>/, '') + `<path d="M${x - 17} ${y - 8}q17-16 34 0-5-14-17-14t-17 14z" fill="#0f6a64"/><path d="M${x - 17} ${y + 40}v20q0 14 17 14t17-14v-20" fill="none" stroke="#25414a" stroke-width="3.5"/><circle cx="${x}" cy="${y + 78}" r="6" fill="#25414a"/><circle cx="${x}" cy="${y + 78}" r="2.6" fill="#cfe3e0"/>`;
    const m = (x, y) => neck(x, y, '#d69c72') + body(x, y, '#fff', 44) + `<path d="M${x - 13} ${y + 25}h26l-13 40z" fill="#5d8fd0"/><path d="M${x - 3} ${y + 32}h6l3 24-6 8-6-8z" fill="#1d3f75"/>` + face(x, y, '#e0a67c') + `<path d="M${x - 20} ${y - 3}c-3-26 12-27 22-26 14-1 21 8 18 26-3-8-5-12-9-15-10 4-20 3-26 1-3 4-4 8-5 14z" fill="#251a17"/><g stroke="#25414a" stroke-width="1.8" fill="none"><circle cx="${x - 7}" cy="${y}" r="5.5"/><circle cx="${x + 7}" cy="${y}" r="5.5"/><path d="M${x - 1.5} ${y}h3"/></g><rect x="${x + 6}" y="${y + 62}" width="36" height="46" rx="4" fill="#8a5a33"/><rect x="${x + 10}" y="${y + 68}" width="28" height="36" rx="2" fill="#fff"/><path d="M${x + 14} ${y + 76}h20M${x + 14} ${y + 84}h20M${x + 14} ${y + 92}h13" stroke="#4d9b93" stroke-width="2.5"/>`;
    const f = (x, y) => `<path d="M${x - 24} ${y + 30}q-6-60 24-58 30-2 24 58z" fill="#2b1b1b"/>` + neck(x, y, '#a8683f') + body(x, y, '#7a4b9c', 40) + `<path d="M${x - 12} ${y + 26}h24l-12 16z" fill="#f1e4f7"/>` + face(x, y, '#b97a50') + helmet(x, y, '#fff') + `<path d="M${x - 27} ${y - 4}h54" stroke="#cfd9dc" stroke-width="2"/>`;
    return f(556, 166) + w(246, 162) + m(454, 150) + d(350, 154);
  }
  window.OHDHero = {
    phase,
    svg(h) {
      const p = phase(h), c = SKY[p], n = p === 'malam', b = n ? '#0c2036' : p === 'petang' ? '#4b3556' : '#2c7480', b2 = n ? '#13304b' : p === 'petang' ? '#6d4761' : '#4f9a9d', lit = n || p === 'petang' ? '#ffd36b' : '#d7f1ea';
      const win = (x, y, r, k) => { let s = ''; for (let i = 0; i < r; i++) for (let j = 0; j < k; j++) s += `<rect x="${x + j * 13}" y="${y + i * 16}" width="7" height="9" rx="1" fill="${lit}" opacity="${(i * 7 + j * 5) % 3 ? .75 : .25}"/>`; return s; };
      const stars = n ? [[40, 30], [120, 60], [210, 22], [300, 48], [385, 20], [470, 66], [640, 30], [720, 70], [770, 24], [560, 24]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.3 : 2}" fill="#fff" opacity=".85"/>`).join('') : '';
      const orb = n ? '<path d="M545 34a24 24 0 1 0 20 38 20 20 0 0 1-20-38z" fill="#fff3c9"/>' : `<circle cx="548" cy="${p === 'siang' ? 50 : 78}" r="24" fill="#ffe08a"/><circle cx="548" cy="${p === 'siang' ? 50 : 78}" r="38" fill="#ffe08a" opacity=".22"/>`;
      return `<svg viewBox="0 0 800 260" preserveAspectRatio="xMidYMax slice" role="img" aria-label="OHD"><defs><linearGradient id="hs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".62" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient></defs><rect width="800" height="260" fill="url(#hs)"/>${stars}${orb}
<g fill="#fff" opacity="${n ? .1 : .3}"><path d="M620 62h70a13 13 0 0 0-6-24 20 20 0 0 0-37-5 16 16 0 0 0-27 29z"/></g>
<g fill="${b2}"><path d="M0 170h70v90H0zM168 150h54v110h-54zM300 160h64v100h-64zM404 140h48v120h-48zM500 158h70v102h-70zM706 150h94v110h-94z"/></g>${win(176, 160, 4, 3)}${win(411, 150, 4, 3)}${win(716, 162, 4, 6)}
<g fill="${b}"><path d="M20 260v-66l34-22v22l34-22v22l34-22v88zM132 260l5-124h14l5 124zM106 260l4-104h13l4 104zM590 260v-84h110v84z"/><path d="M646 260V92h7v168zM600 92h136v6H600zM653 92l-7-18-40 18zM653 74l78 18z"/><path d="M722 98v34" stroke="${b}" stroke-width="2"/><rect x="712" y="130" width="20" height="13" rx="2"/></g>${win(602, 190, 4, 7)}
<g fill="#fff" opacity=".32"><circle cx="148" cy="127" r="7"/></g>${team()}</svg>`;
    }
  };
})();
