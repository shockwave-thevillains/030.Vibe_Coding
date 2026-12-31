/* TUMPU: interaksi halaman. Tanpa pustaka luar. */
(function () {
  "use strict";

  /* ---------- Pengaturan: ganti sebelum dipakai sungguhan ---------- */
  var KONFIG = {
    // Kosong = mode contoh: formulir hanya menampilkan pratinjau pesan.
    // Isi dengan nomor asli, format internasional tanpa "+", contoh "6281234567890".
    nomorWa: "",
    namaGym: "Tumpu",
    zonaWaktu: "Asia/Jakarta",
    // jam buka per hari (0 = Minggu). [buka, tutup] dalam jam desimal
    jadwal: { 0: [7, 18], 1: [6, 22], 2: [6, 22], 3: [6, 22], 4: [6, 22], 5: [6, 22], 6: [7, 20] },
    skala: [6, 22]                   // rentang garis waktu
  };

  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---------- 1. Barcode kartu anggota (deterministik) ---------- */
  function barcode() {
    $$("symbol .barcode").forEach(function (g) {
      var x = +g.dataset.x, y = +g.dataset.y, w = +g.dataset.w, h = +g.dataset.h;
      var seed = 7, pos = x, ns = "http://www.w3.org/2000/svg";
      while (pos < x + w - 2) {
        seed = (seed * 9301 + 49297) % 233280;
        var lebar = 1 + (seed % 3);
        var r = document.createElementNS(ns, "rect");
        r.setAttribute("x", pos); r.setAttribute("y", y);
        r.setAttribute("width", lebar); r.setAttribute("height", h);
        g.appendChild(r);
        pos += lebar + 1 + ((seed >> 3) % 3);
      }
    });
  }

  /* ---------- 2. Slot foto: pakai foto kalau filenya ada ---------- */
  function foto() {
    var adaFoto = false;
    $$(".foto[data-foto]").forEach(function (el) {
      var src = el.getAttribute("data-foto");
      if (!src) return;
      var img = new Image();
      img.onload = function () {
        el.style.backgroundImage = "url(\"" + src + "\")";
        el.classList.add("ada");
        if (!adaFoto) {
          adaFoto = true;
          var k = $("#kredit-foto");
          if (k) k.textContent = "Foto: Unsplash · Ilustrasi digambar khusus untuk halaman ini";
        }
      };
      img.src = src;
    });
  }

  /* ---------- 3. Pita ilustrasi berjalan tanpa putus ---------- */
  function pita() {
    var jalur = $(".pita-jalur");
    if (!jalur) return;
    $$(".pita-ubin", jalur).forEach(function (u) {
      var c = u.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      jalur.appendChild(c);
    });
  }

  /* ---------- 4. Menu ponsel ---------- */
  function menuPonsel() {
    var btn = $(".nav-menu"), menu = $("#menu");
    if (!btn || !menu) return;
    btn.addEventListener("click", function () {
      var buka = menu.classList.toggle("buka");
      btn.setAttribute("aria-expanded", String(buka));
      btn.textContent = buka ? "Tutup" : "Menu";
    });
    $$("a", menu).forEach(function (a) {
      a.addEventListener("click", function () {
        menu.classList.remove("buka");
        btn.setAttribute("aria-expanded", "false");
        btn.textContent = "Menu";
      });
    });
  }

  /* ---------- 5. Penanda menu aktif (scroll-spy) ---------- */
  function scrollSpy() {
    if (!("IntersectionObserver" in window)) return;
    var tautan = $$("#menu a");
    var peta = {};
    tautan.forEach(function (a) { peta[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entri) {
      entri.forEach(function (e) {
        if (e.isIntersecting && peta[e.target.id]) {
          tautan.forEach(function (a) { a.classList.remove("aktif"); });
          peta[e.target.id].classList.add("aktif");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(peta).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- 6. Teks menebal kata per kata saat digulir ---------- */
  function revealWords() {
    $$("[data-reveal]").forEach(function (el) {
      var kata = el.textContent.trim().split(/\s+/);
      el.innerHTML = kata.map(function (k) { return "<span class=\"kata\">" + k + "</span>"; }).join(" ");
      el.setAttribute("aria-label", kata.join(" "));
      var span = $$(".kata", el);
      function hitung() {
        var r = el.getBoundingClientRect(), vh = window.innerHeight;
        // 0 saat atas teks di 85% layar, 1 saat bawah teks di 45% layar
        var awal = vh * 0.85, akhir = vh * 0.45;
        var p = (awal - r.top) / (awal - akhir + r.height);
        p = Math.max(0, Math.min(1, p));
        var n = Math.round(p * span.length);
        span.forEach(function (s, i) { s.classList.toggle("nyala", i < n); });
      }
      window.addEventListener("scroll", hitung, { passive: true });
      window.addEventListener("resize", hitung);
      hitung();
    });
  }

  /* ---------- 7. Elemen muncul halus ---------- */
  function muncul() {
    if (!("IntersectionObserver" in window)) return;
    var target = $$(".paket-panel, .kelas-daftar li, .langkah-daftar li, .judul-seksi");
    var io = new IntersectionObserver(function (entri) {
      entri.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("terlihat"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    target.forEach(function (el) { el.classList.add("muncul"); io.observe(el); });
  }

  /* ---------- 8. Jam buka dengan penanda jam sekarang (WIB) ---------- */
  function waktuWib() {
    var f = new Intl.DateTimeFormat("en-GB", { timeZone: KONFIG.zonaWaktu, weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false });
    var bagian = {};
    f.formatToParts(new Date()).forEach(function (p) { bagian[p.type] = p.value; });
    var hari = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(bagian.weekday);
    var jam = (+bagian.hour % 24) + (+bagian.minute) / 60;
    return { hari: hari, jam: jam };
  }
  function fmt(j) {
    var h = Math.floor(j), m = Math.round((j - h) * 60);
    return (h < 10 ? "0" : "") + h + "." + (m < 10 ? "0" : "") + m;
  }
  function jamBuka() {
    var judul = $("#jam-judul"), titik = $("#jam-titik");
    if (!judul) return;
    function perbarui() {
      var t = waktuWib(), j = KONFIG.jadwal[t.hari];
      if (t.jam >= j[0] && t.jam < j[1]) {
        judul.textContent = "Buka sekarang, sampai " + fmt(j[1]) + ".";
      } else if (t.jam < j[0]) {
        judul.textContent = "Belum buka. Hari ini mulai " + fmt(j[0]) + ".";
      } else {
        var besok = KONFIG.jadwal[(t.hari + 1) % 7];
        judul.textContent = "Sudah tutup. Besok buka " + fmt(besok[0]) + ".";
      }
      var s = KONFIG.skala;
      if (t.jam >= s[0] && t.jam <= s[1]) {
        titik.hidden = false;
        titik.style.left = ((t.jam - s[0]) / (s[1] - s[0]) * 100) + "%";
      } else {
        titik.hidden = true;
      }
      $$(".jam-tabel tr[data-hari]").forEach(function (tr) {
        tr.classList.toggle("hari-ini", tr.dataset.hari.split(",").indexOf(String(t.hari)) > -1);
      });
    }
    perbarui();
    setInterval(perbarui, 60 * 1000);
  }

  /* ---------- 9. Formulir bertab yang mengirim lewat WhatsApp ---------- */
  function urlWa(teks) {
    return "https://wa.me/" + KONFIG.nomorWa + "?text=" + encodeURIComponent(teks);
  }
  function formWa() {
    var form = $("#form-wa");
    if (!form) return;
    var tab = $$(".tab button", form), jenis = "anggota";
    var labelPesan = $("#label-pesan", form), galat = $("#form-galat", form);
    var teksLabel = { anggota: "Ada pertanyaan?", kelas: "Hari yang kamu incar", pulih: "Ceritakan keluhanmu" };
    var contoh = { anggota: "Contoh: Ada tempat parkir motor?", kelas: "Contoh: Kamis sore, berdua dengan teman", pulih: "Contoh: Lutut kanan nyeri setelah lari" };

    function pilih(j) {
      jenis = j;
      tab.forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.tab === j)); });
      $(".hanya-anggota", form).hidden = j !== "anggota";
      $(".hanya-kelas", form).hidden = j !== "kelas";
      labelPesan.textContent = teksLabel[j];
      form.pesan.placeholder = contoh[j];
    }
    tab.forEach(function (b) { b.addEventListener("click", function () { pilih(b.dataset.tab); }); });

    // tombol paket di halaman: isi pilihan formulir lalu gulir ke formulir
    $$("[data-wa-paket]").forEach(function (a) {
      a.addEventListener("click", function () {
        var p = a.dataset.waPaket;
        if (p === "arah") { pilih("anggota"); form.pesan.value = "Halo, saya mau tanya arah ke " + KONFIG.namaGym + "."; return; }
        pilih("anggota");
        if (p !== "umum") form.paket.value = p;
        setTimeout(function () { form.nama.focus({ preventScroll: true }); }, 500);
      });
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var nama = form.nama.value.trim();
      if (!nama) {
        galat.hidden = false;
        form.nama.setAttribute("aria-invalid", "true");
        form.nama.focus();
        return;
      }
      galat.hidden = true;
      form.nama.removeAttribute("aria-invalid");
      var baris = ["Halo " + KONFIG.namaGym + ", saya " + nama + "."];
      if (jenis === "anggota") baris.push("Saya mau jadi anggota, paket: " + form.paket.value + ".");
      if (jenis === "kelas") baris.push("Saya mau ikut kelas: " + form.kelas.value + ".");
      if (jenis === "pulih") baris.push("Saya mau tanya soal sesi pemulihan.");
      if (form.pesan.value.trim()) baris.push(form.pesan.value.trim());
      if (form.kontak.value.trim()) baris.push("Kontak saya: " + form.kontak.value.trim());
      var teks = baris.join("\n");
      if (!KONFIG.nomorWa) {
        $("#pratinjau-teks", form).textContent = teks;
        $("#pratinjau-wa", form).hidden = false;
        return;
      }
      window.open(urlWa(teks), "_blank", "noopener");
    });
  }

  /* ---------- Jalankan ---------- */
  barcode();
  foto();
  pita();
  menuPonsel();
  scrollSpy();
  revealWords();
  muncul();
  jamBuka();
  formWa();

  // kalau nomor asli sudah diisi, sesuaikan catatan di bawah tombol kirim
  if (KONFIG.nomorWa) {
    var cat = $("#form-catatan");
    if (cat) cat.textContent = "Tombol ini membuka WhatsApp dengan pesan yang sudah terisi. Tidak ada data yang kami simpan di halaman ini.";
  }

  // dipakai uji otomatis (tools/uji.js)
  window.__tumpu = { urlWa: urlWa, waktuWib: waktuWib, fmt: fmt, KONFIG: KONFIG };
})();
