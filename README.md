# OHD Superapp

## ▶ [BUKA APP TERUS](https://syaifularis.github.io/ohd-superapp/)

https://syaifularis.github.io/ohd-superapp/

Alat kesihatan pekerjaan untuk Android, iPhone dan Windows. 33 alat, berfungsi tanpa internet, dwibahasa BM/EN.

| Peranti | Cara pasang |
|---|---|
| Android | Muat turun [OHD-Superapp.apk](https://github.com/SyaifulAris/ohd-superapp/releases/latest/download/OHD-Superapp.apk) dan buka |
| Windows | Muat turun [OHD-Superapp-Setup.exe](https://github.com/SyaifulAris/ohd-superapp/releases/latest/download/OHD-Superapp-Setup.exe) dan buka |
| iPhone | Buka https://syaifularis.github.io/ohd-superapp/ dalam Safari → Kongsi → Tambah ke Skrin Utama |

Dinaik taraf daripada projek asal [ihsanmyhealth-art/ohd-superapp](https://github.com/ihsanmyhealth-art/ohd-superapp). Fail asal kekal dalam `ohd-superapp-v2.zip`; binaan menyalinnya dan menerapkan pembetulan dalam `build/patches.mjs`.

## Pembetulan pada alat asal
- **RULA, REBA, ROSA**: jadual skor diganti mengikut lembaran kerja terbitan; lengan atas REBA 45–90° = 3 dan >90° = 4; item tambahan ROSA kini boleh dipilih serentak.
- **LEO26**: item JC/WD/JS mengikut Garis Panduan PRisMA 2024 (11/5/10 item), tanpa penskalaan.
- **Cornell (CMDQ)**: pemberat kekerapan 0, 1.5, 3.5, 5, 10.
- **MMSE**: markah diberi oleh penilai, bukan automatik apabila teks ditaip.
- **PHQ-9**: ayat penuh, dan amaran keselamatan apabila item 9 positif.
- **GAD-7** (baharu): saringan kebimbangan BM/EN, titik potong 8 bagi versi Melayu.
- **Snellen**: saiz huruf sebenar (tinggi huruf besar), penentukuran dengan sisi pendek kad.
- **ERA**: had berat berasingan untuk lelaki dan wanita. **BMI**: had 25/30 dan had Asia. **Epworth**, **Alvarado** (skor 4), **JSLI** (skor >85): jurang tafsiran ditutup.
- **Meter bunyi**: pemberat A/C sebenar dan LAeq tenaga (dahulu purata dB biasa). **WBGT**: jadual TLV/AL penuh.

## Hantar dan cetak
Setiap penilaian boleh dihantar melalui WhatsApp atau e-mel, dimuat turun sebagai PDF, dan dicetak (butang **Hantar / Cetak**). Laporan FFW kepada majikan juga ada sebagai templat Word kosong (BM/EN) dan boleh dimuat turun dalam Word selepas diisi.

## Privasi
Rekod disimpan dalam peranti sahaja. No. KP disembunyikan sebelum rekod disimpan. Jangan simpan data pesakit dalam repo ini.

## Had
Alat saringan sahaja, bukan pengganti alat ukur yang ditentukur, orang yang kompeten atau diagnosis doktor. Projek asal digunakan dan diedarkan secara awam dengan izin pemiliknya. MMSE, Epworth, STOP-Bang, IPSS dan soal selidik lain ialah hak cipta pemilik masing-masing; dapatkan kebenaran sebelum penggunaan rasmi.

## Bina sendiri
`npm install && npm test && npm run build` → `dist/`. Untuk keluaran baharu, naikkan `version` dalam `package.json`.
