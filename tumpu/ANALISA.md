# Analisa: landing page gym "RANGKA" hasil vibe coding

Dokumen ini membedah video rekaman layar (TikTok, ±190 detik) yang memperlihatkan
seorang kreator membuat landing page gym fiktif bernama **RANGKA** (Bandung) dengan
Claude. Analisa dibuat **hanya dari potongan gambar (still) video**; suara tidak
didengar, jadi apa pun yang hanya diucapkan di video tidak tercakup di sini.

Bagian yang ditandai *(dugaan)* adalah kesimpulan dari pola yang terlihat, bukan
sesuatu yang tampak langsung di layar.

---

## 1. Ringkasan singkat

| Aspek | Temuan |
|---|---|
| Alat | Aplikasi desktop Claude, tab **Code** (Claude Code), mode lokal |
| Model | **Opus 5.6**, tingkat usaha **Extra** |
| Durasi sesi | ±2 jam 25 menit (indikator di bawah kolom chat) |
| Biaya sesi | ±US$58,70 (indikator `full $58.70 · last $1.48 · 0% reuse`) |
| Nama sesi | `/start-template`, artinya sesi dibuka lewat *slash command* / skill buatan sendiri |
| Keluaran | `rangka.html` (±996 kB, satu file) + `rangka-situs.zip` (±629 kB, untuk hosting) |
| Skrip bantu buatan Claude | `ikon.py`, `foto2.py`, `terang.py`, `pilihfoto.cjs` |
| Sumber foto | Unsplash (tab Unsplash terbuka di browser, footer "Foto: Unsplash") |
| Gaya bahasa prompt | Bahasa Indonesia santai, satu permintaan per pesan |

Inti tekniknya: **semua dibuat dalam satu file HTML** (CSS, JS, ilustrasi SVG, dan
foto base64 ditanam di dalamnya), lalu Claude diminta memperbaiki detail visual
sedikit demi sedikit sambil hasilnya dipantau di panel pratinjau di sebelah kanan.

---

## 2. Alur kerja yang terlihat

### 2.1 Pola proyek per klien *(dugaan dari sidebar)*

Daftar sesi di sidebar kreator menunjukkan pola berulang untuk setiap proyek:

- `PRD landing page bengkel motor` → dokumen kebutuhan (PRD) dulu
- `Aset landing page bengkel motor` → sesi terpisah untuk aset (ikon, ilustrasi, foto)
- `Template HTML Titian Safa umroh` → sesi pembuatan HTML
- beberapa sesi `/start-template` → titik awal yang sama untuk tiap landing page baru

Artinya kreator punya **skill/slash command `/start-template`** yang menyimpan
"resep" landing page (struktur seksi, aturan gaya, langkah uji). Setiap proyek baru
cukup dimulai dengan perintah itu lalu diisi detail bisnisnya.

Ada juga file Figma (`tiket-ku`) berisi banyak frame laptop/tablet/HP dan halaman
"Desain sistem / Warna, huruf, komponen". Dari namanya ini proyek lain (aplikasi
tiket), bukan RANGKA, tapi memperlihatkan kebiasaan kreator: **sistem desain
(warna, huruf, komponen) ditetapkan dulu, baru layar dibuat**.

Di akhir video tampil galeri halaman HTML komunitas kreator (berisi landing page
lain: firma arsitek, klub tenis, travel umroh, produk), semua bergaya sama:
ilustrasi khas, foto terolah, tipografi besar. Jadi gaya RANGKA adalah hasil resep
yang dipakai berulang, bukan kebetulan satu kali.

### 2.2 Siklus iterasi di dalam sesi

Panel kiri = percakapan Claude Code, panel kanan = browser pratinjau
`rangka/asli/rangka.html`. Siklusnya:

1. Kreator mengetik satu permintaan pendek, contoh yang terlihat:
   - *"Coba Anda buat overlay gambar dong di latihan sepuasa background ini ya."*
   - *"Update PDF-nya dengan prompt-prompt terbaru ya"* (berarti kreator
     menyimpan semua prompt ke sebuah PDF, kemungkinan untuk dibagikan/dijual sebagai
     tutorial).
2. Claude membuat daftar tugas sendiri, contoh yang terlihat:
   - Kecilkan kartu paket
   - Gambar ikon khusus dengan lingkaran dan arsiran
   - Pasang foto di belakang judul
   - Lihat hasilnya di laptop dan ponsel
   - Uji semua dan kirim
3. Claude menulis skrip bantu (Python/Node) untuk pekerjaan aset, bukan mengedit
   gambar dengan tangan:
   - `ikon.py` (+45 baris) → menggambar ikon SVG khusus
   - `pilihfoto.cjs` (+5) → mencoba beberapa kandidat foto di pratinjau
   - `foto2.py` (+22) → memotong/mengolah foto terpilih
   - `terang.py` (+20) → mengatur terang/gelap foto supaya judul putih terbaca
4. Claude memotret ulang hasilnya sendiri (screenshot otomatis) dan menjalankan uji.
   Laporannya: *"Semua uji lolos, termasuk keterbacaan judul di atas foto dan 12 lebar
   layar. Di ponsel sungguhan belum saya coba."*
5. Claude menutup dengan ringkasan perubahan dan dua file siap pakai:
   `rangka.html` dan `rangka-situs.zip`.

### 2.3 Contoh penjelasan Claude yang terlihat (dirangkum)

- **Kartu**: tinggi turun ±30%, lebar ±12%. Lebar sengaja tidak dipotong 30% supaya
  harga tetap besar dan teks tidak turun baris. Bingkai ganda di kartu Harian ternyata
  sisa *focus ring* setelah diklik, lalu dihapus.
- **Ikon khusus** (tiap ikon bercerita tentang paketnya):
  - Harian → kunci dengan label loker merah bernomor 1 ("sekali datang")
  - Bulanan → kalender dengan 7 kotak tercentang, sesuai tulisan "Hemat mulai 7 kali
    datang"; kalau harga berubah, jumlah kotaknya ikut berubah
  - Dua Sisi → barbel yang satu sisinya piringan, sisi lainnya hati merah (latihan +
    pemulihan)
  - Semua ikon dikelilingi lingkaran putus-putus dengan arsiran kecil di pojok kanan
    atas; lingkarannya berputar sedikit saat kartu disentuh kursor.
- **Foto di belakang judul**: foto orang mengangkat halter, digelapkan supaya tulisan
  putih jelas, memenuhi sisi kiri sampai tepi layar. Foto yang sama sempat dipakai di
  bagian lain, lalu diganti supaya tidak muncul dua kali.

---

## 3. Bedah halaman RANGKA (struktur & teknik)

| # | Seksi | Isi | Teknik |
|---|---|---|---|
| 1 | Navigasi | Logo, Membership, Kelas, Layanan, Tentang, Jam buka, Tanya, tombol "Daftar" merah | `position: sticky`, latar ilustrasi barbel tipis di belakang nav, garis bawah pada menu aktif (scroll-spy) |
| 2 | Pita ilustrasi | Deretan kotak: foto, kunci loker, kartu member "Bulanan" ber-barcode, kartu "Dua Sisi" | *Marquee*/karusel horizontal, keterangan kecil di pojok bawah tiap kotak |
| 3 | Hero | Kiri: foto hitam-putih + judul "Latihan sepuasnya, badannya ikut dirawat." Kanan: 3 kartu harga | Foto *grayscale* + overlay gelap, tipografi grotesk tebal ber-`letter-spacing` negatif |
| 4 | Kartu harga | Harian Rp45.000, Bulanan Rp275.000, Dua Sisi Rp495.000 | Kartu putih/merah/hitam, ikon dalam lingkaran putus-putus, arsiran sudut (pola garis diagonal), "Rp" kecil di atas angka besar, tombol bar penuh di bawah |
| 5 | Teks gulir | "Badan yang dilatih juga perlu dirawat..." | Kata-kata menebal satu per satu saat digulir (*scroll-linked reveal*) + ilustrasi rak berlabel "Palang" |
| 6 | Detail paket | Panel per paket: ilustrasi, deskripsi, grid 2×2 (Masuk gym, Kelas grup, Cek tubuh, Konsultasi gizi), harga, tombol | Sel grid diarsir untuk penekanan, label hitam di pojok kiri atas |
| 7 | Langkah | "Empat langkah sampai angkatan pertama." | Daftar bernomor + halter 3D yang dirakit saat digulir: piringan bergaya sketsa berarsir meluncur ke batang, lalu bahannya berubah menjadi karet hitam dengan pegangan merah dan kerah krom; kamera ikut berputar sedikit |
| 8 | Jam buka | "Buka sekarang, sampai 22.00." | Garis waktu 06.00–22.00 dengan **titik merah = jam sekarang** (JavaScript), tabel jadwal, lokasi + tombol peta |
| 9 | FAQ + formulir | "Masih ada yang mengganjal?" | Akordeon (`+`/`×`), formulir bertab (Jadi anggota / Ikut kelas / Tanya layanan) yang menyusun pesan lalu membuka **WhatsApp** (`wa.me/<nomor>?text=...`) |
| 10 | Footer | "Raknya sudah berdiri. Tinggal kamu." + kolom tautan + kontak | Latar hitam, ilustrasi gym garis putih, **wordmark raksasa** "RANGKA" menumpuk ilustrasi |

Tiga hal yang membuat hasilnya terasa "mahal":

1. **Satu bahasa visual yang konsisten**: hitam, putih, satu warna aksen (merah
   tua). Semua ilustrasi bergaya gambar teknik (garis tipis + arsiran), jadi foto,
   ikon, dan dekorasi terlihat satu keluarga.
2. **Detail yang bercerita**: ikon tidak generik; jumlah kotak kalender = angka di
   copy, label loker = "sekali datang". Copy juga jujur ("alamat contoh", "Halaman
   contoh: nama, harga, jadwal... belum asli").
3. **Diuji otomatis oleh Claude sendiri**: screenshot di banyak lebar layar, cek
   kontras judul di atas foto, sebelum dikirim.

---

## 4. Cara membuatnya sendiri (urutan prompt yang bisa dipakai)

Urutan di bawah disusun ulang dari pola di video. Jalankan di Claude Code (aplikasi
desktop tab Code, atau CLI) di folder kosong. Kirim **satu prompt per giliran** dan
lihat hasilnya dulu sebelum lanjut, seperti kreator.

**Prompt 0: siapkan resep (sekali saja, jadikan skill `/start-template`)**

```
Buat skill bernama start-template. Isinya resep landing page satu file:
1) tanya nama bisnis, kota, layanan, harga, nomor WhatsApp;
2) tetapkan sistem desain dulu (2 warna netral + 1 aksen, 1 font grotesk,
   skala huruf, jarak, gaya ilustrasi garis teknik dengan arsiran);
3) bangun index.html satu file: CSS dan JS di dalam file, ilustrasi SVG inline,
   foto di-embed base64 saat build;
4) setelah tiap perubahan, ambil screenshot di 12 lebar layar (320 sampai 1920),
   cek kontras teks di atas foto, cek tidak ada teks turun baris di kartu harga;
5) akhiri dengan ringkasan perubahan + file .html dan .zip siap hosting.
```

**Prompt 1: brief bisnis**

```
/start-template
Gym "<NAMA>" di <KOTA>. Ada gym bebas, kelas harian, dan layanan pemulihan
(fisioterapi, cek tubuh, konsultasi gizi). Tiga paket: <A> Rp.., <B> Rp.., <C> Rp...
Pendaftaran lewat WhatsApp, bayar di tempat. Nada bahasa: santai, singkat, jujur.
Seksi: nav, pita ilustrasi, hero + kartu harga, teks gulir, detail paket,
4 langkah daftar, jam buka dengan penanda jam sekarang, FAQ + formulir WhatsApp,
footer dengan wordmark raksasa.
```

**Prompt 2: aset**

```
Gambar semua ilustrasi sebagai SVG garis tipis bergaya gambar teknik dengan
arsiran diagonal: barbel, rak, kunci loker bertag, kartu member ber-barcode,
roller. Tulis skripnya (Python) supaya bisa digambar ulang, jangan edit tangan.
```

**Prompt 3: ikon kartu harga**

```
Gambar ulang tiga ikon khusus untuk kartu harga. Tiap ikon harus menceritakan
paketnya (contoh: kalender dengan jumlah kotak = jumlah kunjungan hemat).
Taruh di lingkaran putus-putus, beri arsiran di pojok kanan atas kartu,
lingkarannya berputar pelan saat kartu di-hover.
```

**Prompt 4: foto**

```
Cari 4 kandidat foto orang latihan di Unsplash, coba satu per satu di belakang
judul hero, pilih yang paling cocok dengan kalimat judul. Jadikan hitam-putih dan
gelapkan secukupnya supaya judul putih terbaca (cek kontras). Jangan pakai foto
yang sama dua kali. Cantumkan kredit Unsplash.
```

**Prompt 5: rapikan**

```
Kecilkan kartu paket sekitar 30% tingginya tapi harga tetap besar dan tidak
turun baris. Hapus bingkai ganda sisa focus setelah klik. Lihat di laptop dan
ponsel, uji semua, lalu kirim rangka.html dan zip untuk hosting.
```

**Prompt 6: dokumentasi** *(opsional, seperti kreator)*

```
Kumpulkan semua prompt di sesi ini ke sebuah PDF berurutan, beri judul
dan catatan singkat apa yang berubah tiap langkah.
```

### Biaya dan cara menghemat

Sesi kreator memakan ±US$58 dalam ±2,5 jam dengan Opus tingkat Extra dan
`0% reuse` (hampir tidak ada konteks yang ter-cache). Cara menekan biaya:

- Pakai skill/resep tetap supaya Claude tidak merancang ulang struktur tiap kali.
- Pisahkan sesi aset dan sesi HTML (seperti pola sidebar kreator) supaya konteks
  tiap sesi kecil.
- Simpan ilustrasi sebagai file SVG terpisah selama pengembangan; tanam (inline)
  hanya saat build. File HTML 1 MB yang dibaca ulang tiap giliran itu mahal.
- Turunkan tingkat usaha untuk perubahan kecil (ganti teks, warna).

---

## 5. Replika di repo ini

Folder ini berisi replika dengan **struktur dan teknik yang sama** tapi merek,
copy, dan ilustrasi orisinal: **TUMPU**, gym fiktif di Yogyakarta. Lihat
[README.md](../README.md) untuk cara membuka dan membangun file tunggalnya.

Pemetaan teknik RANGKA → TUMPU:

| Teknik di RANGKA | Di replika TUMPU |
|---|---|
| Satu file HTML dengan aset base64 | `tools/bundel.py` → `dist/tumpu.html` + `dist/tumpu-situs.zip` |
| Foto hitam-putih di hero | Ilustrasi vektor atlet mengangkat barbel (`il-atlet`), gaya foto studio: cahaya tepi, arsiran, butiran, vinyet |
| Halter 3D dirakit saat digulir, sketsa berubah jadi bahan asli | `js/halter3d.js`: piringan meluncur satu per satu, shader mencampur sketsa dan karet/krom, nomor langkah menyala sesuai progres |
| Benda 3D bergaya sketsa di pita (kartu, kunci loker, piringan) | three.js langsung (`js/tiga.js`): satu renderer bersama, shader arsiran, garis tepi, bisa diseret; cadangan SVG di `assets/3d/` |
| `ikon.py` (gambar ikon lewat skrip) | `tools/gambar_vektor.py` menggambar ilustrasi lewat skrip dan mengekspor semuanya ke `assets/ilustrasi/*.svg` |
| `terang.py` / `foto2.py` (olah foto) | `tools/olah_foto.py`, opsional kalau ingin memakai foto |
| Kartu harga + lingkaran putus-putus berputar | `.harga-kartu`, `.ikon-cincin` (animasi `rotate` saat hover) |
| Pita ilustrasi | `.pita` (marquee CSS, berhenti saat hover) |
| Teks menebal saat digulir | `js/main.js` → `revealWords()` |
| Penanda jam sekarang | `js/main.js` → `jamBuka()` (zona WIB, Asia/Jakarta) |
| FAQ akordeon | `<details>`/`<summary>` bawaan HTML |
| Formulir bertab → WhatsApp | `js/main.js` → `formWa()` membuka `https://wa.me/<nomor>?text=...` |
| Wordmark raksasa di footer | `.wordmark` dengan `font-size: clamp()` |

Catatan jujur tentang replika:

- **Tanpa foto.** Semua gambar di replika adalah ilustrasi vektor buatan sendiri, jadi
  tidak ada urusan lisensi foto. Slot hero tetap bisa diisi foto lewat
  `tools/olah_foto.py` bila diinginkan.
- Nomor WhatsApp, alamat, dan harga adalah **contoh**.
