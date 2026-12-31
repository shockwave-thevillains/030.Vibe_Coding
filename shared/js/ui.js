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

  // ---- Tahun di kaki halaman ----
  document.querySelectorAll("[data-tahun]").forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
