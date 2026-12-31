# TUMPU: replika landing page gym

[Kembali ke halaman awal repo](../README.md)

Bedah dan replika sebuah hasil *vibe coding* (landing page gym "RANGKA" dari video
TikTok) yang dibuat dengan Claude. Replika memakai struktur dan teknik yang sama,
tapi merek, teks, dan ilustrasinya orisinal: **TUMPU**, gym fiktif di Yogyakarta.

- **[ANALISA.md](ANALISA.md)**: cara halaman aslinya dibuat, bedah per seksi,
  urutan prompt yang bisa dipakai ulang, dan catatan biaya.
- **[index.html](index.html)**: replikanya. Bisa dibuka langsung (versi SVG), atau lewat server untuk 3D.

![Tampilan desktop](docs/tangkapan/desktop-atas.jpg)

## Isi folder

| Path | Isi |
|---|---|
| `index.html` | Halaman + pustaka ilustrasi SVG (`<symbol>`, pola arsiran) |
| `css/style.css` | Sistem desain (hitam, kertas, merah tua), tata letak, responsif |
| `js/main.js` | Barcode kartu, slot foto, pita berjalan, menu ponsel, scroll-spy, teks menebal saat digulir, jam buka WIB, formulir WhatsApp |
| `tools/gambar_vektor.py` | Gambar ilustrasi interior gym dan rak halter, ekspor semua ilustrasi ke `assets/ilustrasi/*.svg` |
| `assets/ilustrasi/` | Semua ilustrasi sebagai file SVG mandiri (terang dan gelap) |
| `js/tiga.js`, `js/benda3d.js`, `../shared/vendor/three/` | Benda 3D three.js langsung di halaman |
| `tools/tiga/`, `tools/render_3d.py` | Perender SVG cadangan dari model yang sama |
| `assets/3d/` | SVG cadangan (tanpa WebGL, `file://`, dan file tunggal) |
| `favicon.svg`, `assets/ikon/`, `site.webmanifest` | Ikon tab browser, ikon layar utama ponsel |
| `tools/olah_foto.py` | Opsional: olah foto jadi hitam-putih, kontras, digelapkan, dipotong |
| `tools/bundel.py` | Gabungkan semuanya jadi satu file `dist/tumpu.html` + `dist/tumpu-situs.zip` |
| `dist/` | Hasil bundel terakhir (satu file, siap dikirim atau di-hosting) |
| `docs/tangkapan/` | Tangkapan layar desktop (1366 px) dan ponsel (390 px) |

## Mengganti data contoh

Semua nama, harga, jadwal, alamat, dan kontak adalah **contoh**.

1. Nomor WhatsApp dan jam buka: ubah `KONFIG` di awal `js/main.js`.
   Selama `nomorWa` kosong, halaman berjalan dalam **mode contoh**: formulir hanya
   menampilkan pratinjau pesan dan tidak membuka WhatsApp. Isi dengan nomor asli
   (format internasional tanpa `+`, contoh `6281234567890`) untuk mengaktifkannya.
4. Label "Proyek latihan, bukan gym sungguhan" di paling atas: hapus elemen
   `.label-latihan` di `index.html` kalau halaman dipakai untuk bisnis sungguhan.
2. Teks dan harga: ubah langsung di `index.html`.
3. Warna: ubah variabel `--hitam`, `--kertas`, `--aksen` di awal `css/style.css`.

## Benda 3D (three.js langsung)

Benda di pita atas dan di kartu paket (kartu anggota, gelang loker, kettlebell,
foam roller, piringan, halter) adalah **model three.js yang hidup di halaman**:
bergoyang pelan, bisa diseret untuk diputar, dan sedikit membesar saat disentuh
kursor. Gayanya sketsa: shader sendiri (bidang terang, arsiran di sisi gelap),
garis tepi, dan siluet hitam, dengan aksen merah tua.

- `js/benda3d.js`: model semua benda (dipakai halaman dan perender SVG).
- `js/tiga.js`: satu `WebGLRenderer` bersama di satu kanvas, tiap kotak digambar
  di posisinya sendiri (scissor). Baru dibuat saat kotak 3D pertama terlihat,
  hanya menggambar yang terlihat, pixel ratio dibatasi 1,5 untuk ponsel.
  "Kurangi gerakan" di sistem membuat benda diam kecuali diseret.
- `js/halter3d.js`: halter besar di seksi "Empat langkah". Saat digulir,
  piringan yang terpencar (gaya sketsa berarsir) meluncur ke batang satu per satu,
  lalu bahannya berubah menjadi karet hitam, pegangan merah, dan kerah krom.
  Nomor langkah ikut menyala sesuai progres. Ketuk halter untuk membongkar dan
  merakit ulang. Benda di pita dan kartu paket merenggang (terbongkar) saat
  disentuh kursor atau diseret.
- `../shared/vendor/three/`: three.js **0.172.0** (MIT) disalin ke repo dan dipakai
  bersama ketiga web, jadi tidak bergantung pada CDN.

**Cadangan SVG.** Kalau WebGL tidak ada, atau halaman dibuka langsung sebagai file
(`file://`, browser memblokir modul JavaScript di sana), benda tampil sebagai SVG
hasil render three.js di `assets/3d/`. Untuk melihat versi 3D di komputer sendiri,
jalankan server kecil dari **akar repo** lalu buka `http://localhost:8000/tumpu/`:

```bash
python3 -m http.server 8000
```

File tunggal `dist/tumpu.html` juga memakai cadangan SVG, karena menanam three.js
(sekitar 700 kB) akan membuatnya hampir dua kali lebih besar.

Membuat ulang SVG cadangan (butuh WebKitGTK: python3-gi, gir1.2-webkit2-4.1):

```bash
cd tools/tiga && npm install && cd ../..
xvfb-run -a python3 tools/render_3d.py
```

## Ilustrasi vektor

Semua gambar di halaman adalah **vektor (SVG)**. Tidak ada foto. Hero memakai
ilustrasi atlet mengangkat barbel (cahaya tepi, arsiran, butiran, vinyet).

- Ilustrasi dipakai di halaman sebagai `<symbol>` di awal `index.html`.
- `tools/gambar_vektor.py` menggambar ulang ilustrasi atlet (`il-atlet`), interior
  gym (`il-ruang`), dan rak halter (`il-rakhalter`), lalu mengekspor **semua** ilustrasi ke
  `assets/ilustrasi/` sebagai file `.svg` mandiri, versi terang dan gelap, siap
  dibuka di Figma, Illustrator, Inkscape, atau Canva.

```bash
python3 tools/gambar_vektor.py
```

### Kalau tetap ingin memakai foto

Slot hero masih menerima foto. Taruh foto, olah, dan halaman otomatis memakainya
di atas ilustrasi:

```bash
pip install pillow
python3 tools/olah_foto.py foto-latihan.jpg hero
```

Kalau memakai foto Unsplash, cantumkan nama fotografernya.

## Membuat satu file HTML

```bash
python3 tools/bundel.py
```

CSS, JS, dan foto (base64) ditanam ke `dist/tumpu.html`, sama seperti teknik
`rangka.html` di video. `dist/tumpu-situs.zip` siap diunggah ke hosting statis
(Netlify, Vercel, GitHub Pages).

Huruf *Archivo* dimuat dari Google Fonts; tanpa internet halaman memakai huruf
cadangan sistem.
