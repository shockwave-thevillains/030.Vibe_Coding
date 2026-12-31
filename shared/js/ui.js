// Perilaku halaman bersama (kafe dan pizza): menu ponsel, muncul saat digulir,
// tab, status jam buka (WIB), dan formulir pesan dalam MODE CONTOH.
// Skrip biasa (bukan modul) supaya tetap jalan saat dibuka sebagai file://.
(function () {
  "use strict";

  // ---- Menu ponsel ----
  const tombolMenu = document.querySelector("[data-menu-tombol]");
  const nav = document.querySelector("[data-menu]");
  if (tombolMenu && nav) {
    tombolMenu.addEventListener("click", () => {
      const buka = tombolMenu.getAttribute("aria-expanded") !== "true";
      tombolMenu.setAttribute("aria-expanded", String(buka));
      nav.classList.toggle("terbuka", buka);
    });
    nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => {
      tombolMenu.setAttribute("aria-expanded", "false");
      nav.classList.remove("terbuka");
    }));
  }

  // ---- Muncul saat digulir ----
  const muncul = document.querySelectorAll("[data-muncul]");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entri) => entri.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("tampak"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    muncul.forEach((el) => io.observe(el));
  } else {
    muncul.forEach((el) => el.classList.add("tampak"));
  }

  // ---- Tab ----
  document.querySelectorAll("[role=tablist]").forEach((daftar) => {
    const tombol = Array.from(daftar.querySelectorAll("[role=tab]"));
    const pilih = (t) => {
      tombol.forEach((b) => {
        const aktif = b === t;
        b.setAttribute("aria-selected", String(aktif));
        b.tabIndex = aktif ? 0 : -1;
        const panel = document.getElementById(b.getAttribute("aria-controls"));
        if (panel) panel.hidden = !aktif;
      });
    };
    tombol.forEach((b, i) => {
      b.addEventListener("click", () => pilih(b));
      b.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const n = tombol[(i + (e.key === "ArrowRight" ? 1 : tombol.length - 1)) % tombol.length];
        n.focus(); pilih(n);
      });
    });
  });

  // ---- Jam buka (dihitung dalam WIB, Asia/Jakarta) ----
  // data-jam='{"0":["08:00","22:00"], ...}' hari 0 = Minggu. Hari tanpa entri = tutup.
  const kotakJam = document.querySelector("[data-jam]");
  if (kotakJam) {
    const jadwal = JSON.parse(kotakJam.getAttribute("data-jam"));
    const namaHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const keMenit = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
    const sekarangWIB = () => {
      const f = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
      const bagian = Object.fromEntries(f.formatToParts(new Date()).map((p) => [p.type, p.value]));
      const hari = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(bagian.weekday);
      return { hari, menit: Number(bagian.hour) * 60 + Number(bagian.minute) };
    };
    const perbarui = () => {
      const { hari, menit } = sekarangWIB();
      const j = jadwal[hari];
      let teks, buka = false;
      if (j && menit >= keMenit(j[0]) && menit < keMenit(j[1])) {
        buka = true; teks = `Buka sekarang, tutup ${j[1].replace(":", ".")} WIB`;
      } else {
        let h = hari, langkah = 0, cari = null;
        if (j && menit < keMenit(j[0])) cari = { h, jam: j[0] };
        while (!cari && langkah < 7) { h = (h + 1) % 7; langkah++; if (jadwal[h]) cari = { h, jam: jadwal[h][0] }; }
        teks = cari ? `Tutup, buka lagi ${cari.h === hari ? "hari ini" : langkah === 1 ? "besok" : namaHari[cari.h]} ${cari.jam.replace(":", ".")} WIB` : "Tutup";
      }
      kotakJam.querySelectorAll("[data-status-jam]").forEach((el) => {
        el.textContent = teks;
        el.classList.toggle("buka", buka);
      });
      kotakJam.querySelectorAll("[data-hari]").forEach((baris) => {
        baris.classList.toggle("hari-ini", Number(baris.getAttribute("data-hari")) === hari);
      });
    };
    perbarui();
    setInterval(perbarui, 60000);
  }

  // ---- Formulir pesan ----
  // data-nomor-wa kosong = MODE CONTOH: hanya menampilkan pratinjau pesan, tidak membuka WhatsApp.
  document.querySelectorAll("form[data-pesan]").forEach((form) => {
    const nomor = (form.getAttribute("data-nomor-wa") || "").trim();
    const pratinjau = form.querySelector(".pratinjau-wa");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const buat = window[form.getAttribute("data-pesan")];
      const teks = typeof buat === "function" ? buat(form) : "";
      if (!nomor) {
        if (pratinjau) {
          pratinjau.hidden = false;
          pratinjau.querySelector("pre").textContent = teks;
          pratinjau.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
        return;
      }
      window.open(`https://wa.me/${nomor}?text=${encodeURIComponent(teks)}`, "_blank", "noopener");
    });
  });


  // ---- Teks yang menyala kata demi kata saat digulir ----
  const teksGulir = document.querySelectorAll("[data-teks-gulir]");
  teksGulir.forEach((el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((k) => `<span>${k}</span>`).join(" ");
  });
  const kataGulir = () => teksGulir.forEach((el) => {
    const r = el.getBoundingClientRect(), h = innerHeight;
    const p = Math.min(1, Math.max(0, (h * 0.85 - r.top) / (r.height + h * 0.35)));
    const kata = el.children, n = kata.length;
    for (let i = 0; i < n; i++) kata[i].classList.toggle("nyala", i / n < p);
  });
  if (teksGulir.length) { addEventListener("scroll", kataGulir, { passive: true }); kataGulir(); }

  // ---- Garis jam hari ini: rentang buka dan penanda "sekarang" (WIB) ----
  document.querySelectorAll("[data-garis-jam]").forEach((el) => {
    const sumber = document.querySelector("[data-jam]");
    if (!sumber) return;
    const jadwal = JSON.parse(sumber.getAttribute("data-jam"));
    const [awal, akhir] = (el.getAttribute("data-garis-jam") || "6,24").split(",").map(Number);
    const keJam = (s) => { const [h, m] = s.split(":").map(Number); return h + m / 60; };
    const persen = (j) => ((j - awal) / (akhir - awal)) * 100;
    el.innerHTML = '<div class="gj-rel"><i class="gj-buka"></i><i class="gj-kini"><b></b></i></div><div class="gj-skala"></div>';
    const skala = el.querySelector(".gj-skala");
    for (let j = awal; j <= akhir; j += 3) { const s = document.createElement("span"); s.style.left = persen(j) + "%"; s.textContent = String(j % 24).padStart(2, "0") + ".00"; skala.appendChild(s); }
    const isi = () => {
      const f = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
      const b = Object.fromEntries(f.formatToParts(new Date()).map((p) => [p.type, p.value]));
      const hari = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(b.weekday);
      const kini = Number(b.hour) + Number(b.minute) / 60;
      const j = jadwal[hari], buka = el.querySelector(".gj-buka"), k = el.querySelector(".gj-kini");
      if (j) { buka.style.left = persen(keJam(j[0])) + "%"; buka.style.width = (persen(keJam(j[1])) - persen(keJam(j[0]))) + "%"; buka.hidden = false; } else buka.hidden = true;
      k.style.left = Math.min(100, Math.max(0, persen(kini))) + "%";
      k.querySelector("b").textContent = `${b.hour}.${b.minute}`;
      k.classList.toggle("di-luar", kini < awal || kini > akhir);
    };
    isi(); setInterval(isi, 60000);
  });

  // ---- Penanda menu aktif sesuai seksi yang sedang dibaca ----
  const tautanNav = Array.from(document.querySelectorAll("[data-menu] a[href^='#']"));
  if (tautanNav.length && "IntersectionObserver" in window) {
    const peta = new Map(tautanNav.map((a) => [a.getAttribute("href").slice(1), a]));
    const ioNav = new IntersectionObserver((e) => e.forEach((x) => {
      if (!x.isIntersecting) return;
      tautanNav.forEach((a) => a.classList.remove("aktif"));
      const a = peta.get(x.target.id); if (a) a.classList.add("aktif");
    }), { rootMargin: "-45% 0px -50% 0px" });
    peta.forEach((_, id) => { const s = document.getElementById(id); if (s) ioNav.observe(s); });
  }

  // ---- Tombol kembali ke atas ----
  const keAtas = document.querySelector("[data-ke-atas]");
  if (keAtas) {
    const t = () => keAtas.classList.toggle("tampak", scrollY > innerHeight * 1.5);
    addEventListener("scroll", t, { passive: true }); t();
    keAtas.addEventListener("click", () => scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  }

  // ---- Riak saat tombol ditekan ----
  document.addEventListener("pointerdown", (e) => {
    const b = e.target.closest(".tombol, [data-riak]");
    if (!b || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = b.getBoundingClientRect(), s = document.createElement("span");
    s.className = "riak"; s.style.left = (e.clientX - r.left) + "px"; s.style.top = (e.clientY - r.top) + "px";
    b.appendChild(s); setTimeout(() => s.remove(), 650);
  });

  // ---- Geser kartu ulasan dengan tombol ----
  document.querySelectorAll("[data-geser]").forEach((wadah) => {
    const jalur = wadah.querySelector("[data-geser-jalur]");
    wadah.querySelectorAll("[data-geser-arah]").forEach((b) => b.addEventListener("click", () => {
      jalur.scrollBy({ left: Number(b.getAttribute("data-geser-arah")) * jalur.clientWidth * 0.8, behavior: "smooth" });
    }));
  });

  // ---- Formulir langganan kabar (mode contoh) ----
  document.querySelectorAll("form[data-kabar]").forEach((f) => f.addEventListener("submit", (e) => {
    e.preventDefault();
    const o = f.querySelector("output"); if (o) o.textContent = "Mode contoh: alamat tidak disimpan atau dikirim ke mana pun.";
  }));

  // ---- Tahun di kaki halaman ----
  document.querySelectorAll("[data-tahun]").forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
