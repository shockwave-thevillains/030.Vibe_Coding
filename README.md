# 030.Vibe_Coding: replika landing page gym "TUMPU"

Bedah dan replika sebuah hasil *vibe coding* (landing page gym "RANGKA" dari video
TikTok) yang dibuat dengan Claude. Replika memakai struktur dan teknik yang sama,
tapi merek, teks, dan ilustrasinya orisinal: **TUMPU**, gym fiktif di Yogyakarta.

- **[ANALISA.md](ANALISA.md)**: cara halaman aslinya dibuat, bedah per seksi,
  urutan prompt yang bisa dipakai ulang, dan catatan biaya.
- **[index.html](index.html)**: replikanya. Buka langsung di browser, tanpa server.

![Tampilan desktop](docs/tangkapan/desktop-atas.jpg)

## Isi folder

| Path | Isi |
|---|---|
| `index.html` | Halaman + pustaka ilustrasi SVG (`<symbol>`, pola arsiran) |
| `css/style.css` | Sistem desain (hitam, kertas, oranye), tata letak, responsif |
| `js/main.js` | Barcode kartu, slot foto, pita berjalan, menu ponsel, scroll-spy, teks menebal saat digulir, jam buka WIB, formulir WhatsApp |
| `tools/gambar_vektor.py` | Gambar ilustrasi interior gym dan rak halter, ekspor semua ilustrasi ke `assets/ilustrasi/*.svg` |
| `assets/ilustrasi/` | Semua ilustrasi sebagai file SVG mandiri (terang dan gelap) |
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

## Ilustrasi vektor

Semua gambar di halaman adalah **ilustrasi vektor (SVG)** bergaya gambar teknik,
termasuk interior gym di hero dan rak halter di pita. Tidak ada foto.

- Ilustrasi dipakai di halaman sebagai `<symbol>` di awal `index.html`.
- `tools/gambar_vektor.py` menggambar ulang ilustrasi interior gym (`il-ruang`) dan
  rak halter (`il-rakhalter`), lalu mengekspor **semua** ilustrasi ke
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
