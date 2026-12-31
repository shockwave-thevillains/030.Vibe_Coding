// Keranjang pesanan sederhana (kafe dan pizza). Semua harga adalah CONTOH.
// Tombol apa pun dengan data-tambah, data-nama, data-harga (angka), dan opsional
// data-rincian menambah item. Daftar digambar di [data-keranjang], total di
// [data-keranjang-total], jumlah item di [data-keranjang-jumlah].
(function () {
  "use strict";
  const rupiah = (n) => "Rp" + Math.round(n).toLocaleString("id-ID");
  const KUNCI = "keranjang:" + location.pathname;
  let items = [];
  try { items = JSON.parse(sessionStorage.getItem(KUNCI) || "[]"); } catch (e) { items = []; }

  const simpan = () => { try { sessionStorage.setItem(KUNCI, JSON.stringify(items)); } catch (e) { /* abaikan */ } };
  const total = () => items.reduce((s, i) => s + i.harga * i.jumlah, 0);

  function gambar() {
    document.querySelectorAll("[data-keranjang]").forEach((ul) => {
      ul.innerHTML = "";
      if (!items.length) {
        ul.innerHTML = '<li class="keranjang-kosong">Belum ada pesanan. Pilih dari menu di atas, atau tulis langsung di catatan.</li>';
        return;
      }
      items.forEach((it, i) => {
        const li = document.createElement("li");
        li.innerHTML = `<div><b></b><small></small></div>
          <div class="kj-atur"><button type="button" aria-label="Kurangi" data-kj="-1">&minus;</button><span></span><button type="button" aria-label="Tambah" data-kj="1">+</button></div>
          <span class="kj-harga"></span>`;
        li.querySelector("b").textContent = it.nama;
        li.querySelector("small").textContent = it.rincian || "";
        li.querySelector(".kj-atur span").textContent = it.jumlah;
        li.querySelector(".kj-harga").textContent = rupiah(it.harga * it.jumlah);
        li.querySelectorAll("[data-kj]").forEach((b) => b.addEventListener("click", () => {
          it.jumlah += Number(b.getAttribute("data-kj"));
          if (it.jumlah <= 0) items.splice(i, 1);
          ubah();
        }));
        ul.appendChild(li);
      });
    });
    document.querySelectorAll("[data-keranjang-total]").forEach((el) => { el.textContent = rupiah(total() + biayaLain()); });
    const n = items.reduce((s, i) => s + i.jumlah, 0);
    document.querySelectorAll("[data-keranjang-jumlah]").forEach((el) => { el.textContent = n; el.hidden = !n; });
  }
  let biayaLain = () => 0;

  function ubah() { simpan(); gambar(); document.dispatchEvent(new CustomEvent("keranjang:ubah")); }

  function tambah({ nama, harga, rincian = "" }) {
    const ada = items.find((i) => i.nama === nama && i.rincian === rincian);
    if (ada) ada.jumlah += 1; else items.push({ nama, harga: Number(harga), rincian, jumlah: 1 });
    ubah();
    const t = document.querySelector("[data-toast]");
    if (t) {
      t.textContent = `${nama} masuk pesanan`;
      t.classList.add("tampak");
      clearTimeout(t._w); t._w = setTimeout(() => t.classList.remove("tampak"), 2200);
    }
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tambah]");
    if (!b) return;
    e.preventDefault();
    tambah({ nama: b.getAttribute("data-nama"), harga: b.getAttribute("data-harga"), rincian: b.getAttribute("data-rincian") || "" });
    b.classList.remove("terpental"); void b.offsetWidth; b.classList.add("terpental");
  });

  window.Keranjang = {
    tambah, total, rupiah,
    get items() { return items.slice(); },
    aturBiayaLain(f) { biayaLain = f; gambar(); },
    kosongkan() { items = []; ubah(); },
    teks() { return items.map((i) => `${i.jumlah}x ${i.nama}${i.rincian ? " (" + i.rincian + ")" : ""} = ${rupiah(i.harga * i.jumlah)}`); },
  };
  gambar();
})();
