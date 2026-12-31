# 030.Vibe_Coding: tiga web latihan dalam satu repo

Repo latihan *vibe coding*: membedah hasil web buatan AI lalu membuat replika dan
variasinya sendiri. Halaman awal berisi tiga kartu, masing-masing membuka satu web.
Semua merek, harga, alamat, dan kontak adalah **contoh** (bisnis fiktif).

| Web | Folder | Isi singkat |
|---|---|---|
| **TUMPU** (gym, Yogyakarta) | [`tumpu/`](tumpu/) | Replika landing page gym dari video TikTok. Gaya sketsa, three.js garis, halter dirakit saat digulir. Bedahnya di [`tumpu/ANALISA.md`](tumpu/ANALISA.md). |
| **Embun Seduh** (kedai kopi, Bandung) | [`kafe/`](kafe/) | Hero three.js: cangkir keramik di meja kayu. Saat digulir, teko susu masuk, susu dituang, dan gambar rosetta terbentuk di permukaan latte. |
| **Bara Loyang** (pizza kayu bakar, Semarang) | [`pizza/`](pizza/) | Hero three.js: bola adonan dibentangkan, saus, keju jatuh lalu meleleh, topping, dipanggang di depan tungku menyala, lalu satu potong ditarik dengan helai keju. |

![Halaman awal](docs/tangkapan/awal-desktop.jpg)

## Alamat GitHub Pages

Setelah GitHub Pages diaktifkan dari branch `main`, folder akar (`/`):

- Halaman awal: https://shockwave-thevillains.github.io/030.Vibe_Coding/
- TUMPU: https://shockwave-thevillains.github.io/030.Vibe_Coding/tumpu/
- Embun Seduh: https://shockwave-thevillains.github.io/030.Vibe_Coding/kafe/
- Bara Loyang: https://shockwave-thevillains.github.io/030.Vibe_Coding/pizza/

Semua tautan antarhalaman relatif (`tumpu/`, `../`), jadi tetap jalan di subfolder Pages.

## Membuka di komputer sendiri

Adegan 3D memakai modul JavaScript (`<script type="module">` dan import map). Browser
**memblokir modul kalau `index.html` dibuka langsung sebagai file** (`file://`), jadi
jalankan server kecil dari akar repo:

```bash
python3 -m http.server 8000
# buka http://localhost:8000/
```

Kalau dibuka sebagai file atau di browser tanpa WebGL, halaman tetap tampil dengan
gambar cadangan (poster JPG untuk kafe dan pizza, SVG untuk TUMPU).

## Struktur

```
index.html, css/hub.css, js/hub.js   halaman awal + pratinjau 3D tiap kartu
favicon.svg
shared/
  vendor/three/                      three.js 0.172.0 (MIT) + sebagian addons, dipakai bersama
  js/dasar.js                        renderer "foto" (ACES, sRGB, bayangan lembut), RoomEnvironment,
                                     derau dan tekstur prosedural (kayu, dll.), jalan hanya saat terlihat
  js/ui.js                           menu ponsel, tab, jam buka WIB, formulir pesan mode contoh
tumpu/                               web gym (lihat tumpu/README.md)
kafe/
  index.html, css/kafe.css
  js/model.js                        cangkir, tatakan, sendok, biji kopi, teko, uap (shader), gambar latte (kanvas)
  js/hero.js                         adegan hero yang digerakkan guliran
  assets/                            favicon dan poster cadangan
pizza/
  index.html, css/pizza.css
  js/model.js                        pizza 8 potong, topping, parutan keju, helai keju, tungku + api + bara
  js/hero.js                         adegan hero (bloom di layar lebar)
  js/menu.js                         harga per ukuran, gambar pizza mini (SVG), total pesanan
  assets/                            favicon dan poster cadangan
tools/tangkap.py                     tangkapan layar desktop/ponsel lewat WebKitGTK
docs/tangkapan/                      hasil tangkapan layar
```

## Tentang 3D-nya

- Semua model dan tekstur dibuat dengan kode: tidak ada model, foto, atau tekstur pihak ketiga.
  Kayu, glasir keramik, crema, keju, saus, kerak, bata, dan lantai batu adalah derau
  prosedural di kanvas.
- Material PBR (`MeshPhysicalMaterial`: clearcoat untuk glasir dan saus, sheen untuk busa
  dan daun basil, logam untuk sendok dan teko), cahaya lingkungan dari `RoomEnvironment`
  lewat PMREM, bayangan lembut (PCF), tone mapping ACES.
- Pizza "matang" lewat satu uniform (`uBake`) yang mencampur warna mentah ke tekstur matang.
- Hemat daya: adegan baru dibuat saat mendekati layar, berhenti saat tidak terlihat atau
  tab disembunyikan, pixel ratio dibatasi (1,5 di ponsel), bloom hanya di layar lebar.
  "Kurangi gerakan" di sistem menghentikan gerak otomatis (adegan tetap mengikuti guliran).

## Mengganti data contoh

- Nomor WhatsApp: atribut `data-nomor-wa` di formulir (`kafe/index.html`, `pizza/index.html`).
  Selama kosong, formulir hanya menampilkan **pratinjau** pesan dan tidak membuka WhatsApp.
- Harga, menu, jam buka (`data-jam`), alamat: langsung di `index.html` masing-masing web.
- Label "Proyek latihan" di paling atas tiap web: hapus elemen `.label-latihan` kalau
  halaman dipakai untuk bisnis sungguhan.

## Tangkapan layar

Membuat ulang (butuh `python3-gi`, `gir1.2-webkit2-4.1`, `python3-gi-cairo`, `python3-pil`, Xvfb):

```bash
xvfb-run -a -s "-screen 0 1920x1080x24" python3 tools/tangkap.py tugas.json
```

Format `tugas.json` dijelaskan di awal `tools/tangkap.py`. Poster cadangan dibuat dengan
URL `?poster` (menyembunyikan teks, hanya adegan 3D).
