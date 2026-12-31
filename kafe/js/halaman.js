// Interaksi halaman Embun Seduh di luar hero: etalase 3D, detail menu,
// langkah lengket yang mengganti benda, racik kopi (radar rasa), dan angka berjalan.
import { mulaiEtalase } from "../../shared/js/etalase.js";
import { bendaKafe } from "./benda.js";

mulaiEtalase(bendaKafe, { kunci: 0xffe4c4, isi: 0xd9e6d0, latarIsi: 0x2a1a12 });

const rupiah = (n) => "Rp" + Math.round(n).toLocaleString("id-ID");
const $ = (s, el = document) => el.querySelector(s);

// ---- Detail menu ----
const detail = $("[data-detail]");
document.querySelectorAll(".menu-item").forEach((b) => {
  b.addEventListener("click", () => {
    document.querySelectorAll(".menu-item.dipilih").forEach((x) => x.classList.remove("dipilih"));
    b.classList.add("dipilih");
    const d = b.dataset;
    $("[data-d-nama]", detail).textContent = d.nama;
    $("[data-d-des]", detail).textContent = d.des;
    $("[data-d-catatan]", detail).textContent = d.catatan;
    $("[data-d-harga]", detail).textContent = rupiah(Number(d.harga));
    const t = $("[data-d-tombol]", detail);
    t.setAttribute("data-nama", d.nama); t.setAttribute("data-harga", d.harga);
    $(".md-benda", detail).setAttribute("data-benda", d.bendaPilih);
    const rasa = d.rasa.split(",").map(Number);
    detail.querySelectorAll("[data-d-rasa] i").forEach((i, k) => i.style.setProperty("--n", rasa[k]));
    detail.classList.remove("ganti"); void detail.offsetWidth; detail.classList.add("ganti");
    if (innerWidth < 900) detail.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
});
const awal = document.querySelector('.menu-item[data-nama="Latte Embun"]');
if (awal) awal.classList.add("dipilih");

// ---- Langkah lengket: benda di panggung mengikuti langkah yang sedang dibaca ----
const bendaLangkah = $("[data-langkah-benda]");
const nomorLangkah = $("[data-langkah-nomor]");
const langkah = document.querySelectorAll("[data-langkah-ke]");
if (bendaLangkah && langkah.length) {
  const io = new IntersectionObserver((e) => e.forEach((x) => {
    if (!x.isIntersecting) return;
    langkah.forEach((l) => l.classList.toggle("aktif", l === x.target));
    bendaLangkah.setAttribute("data-benda", x.target.dataset.langkahKe);
    nomorLangkah.textContent = x.target.dataset.nomor;
  }), { rootMargin: "-45% 0px -45% 0px" });
  langkah.forEach((l) => io.observe(l));
  langkah[0].classList.add("aktif");
}

// ---- Racik kopimu ----
const racik = $("[data-racik]");
if (racik) {
  const sumbu = ["Asam", "Manis", "Pahit", "Kental", "Susu"];
  const R = 100;
  const titik = (nilai) => nilai.map((v, i) => {
    const a = -Math.PI / 2 + (i / sumbu.length) * Math.PI * 2, r = (v / 5) * R;
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
  }).join(" ");
  const kisi = $(".radar-kisi"), label = $(".radar-label");
  for (let k = 1; k <= 5; k++) {
    const p = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    p.setAttribute("points", titik(Array(5).fill(k))); kisi.appendChild(p);
  }
  sumbu.forEach((s, i) => {
    const a = -Math.PI / 2 + (i / sumbu.length) * Math.PI * 2;
    const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t.setAttribute("x", (Math.cos(a) * (R + 16)).toFixed(1)); t.setAttribute("y", (Math.sin(a) * (R + 16) + 4).toFixed(1));
    t.setAttribute("text-anchor", Math.abs(Math.cos(a)) < 0.2 ? "middle" : Math.cos(a) > 0 ? "start" : "end");
    t.textContent = s; label.appendChild(t);
  });
  const isi = $(".radar-isi");
  const manisTeks = ["tanpa gula", "sedikit manis", "manis sedang", "manis"];
  const hitung = () => {
    const f = new FormData(racik);
    const dasar = f.get("dasar"), susu = f.get("susu"), suhu = f.get("suhu"), manis = Number(f.get("manis"));
    const prof = { espresso: [2, 1, 4, 4, 0], manual: [4, 1, 2, 2, 0], tubruk: [2, 1, 4, 5, 0] }[dasar].slice();
    if (susu !== "tanpa") { prof[0] -= 1; prof[2] -= 1.5; prof[3] += 0.5; prof[4] = susu === "oat" ? 3.5 : 4.5; }
    prof[1] += manis * 1.1;
    if (suhu === "es") prof[0] += 0.5;
    const nilai = prof.map((v) => Math.min(5, Math.max(0.3, v)));
    isi.setAttribute("points", titik(nilai));
    let harga = { espresso: 22000, manual: 32000, tubruk: 18000 }[dasar] + { tanpa: 0, sapi: 10000, oat: 16000 }[susu] + (suhu === "es" ? 3000 : 0);
    const namaDasar = susu === "tanpa" ? { espresso: "Espresso", manual: "Seduh manual", tubruk: "Kopi tubruk" }[dasar]
      : { espresso: "Latte", manual: "Seduh manual dengan susu", tubruk: "Kopi susu tubruk" }[dasar];
    const nama = `${suhu === "es" ? "Es " + namaDasar.toLowerCase() : namaDasar}${susu === "oat" ? " oat" : ""}, ${manisTeks[manis]}`;
    $("[data-racik-nama]").textContent = nama;
    $("[data-racik-harga]").textContent = rupiah(harga);
    $("[data-manis-teks]").textContent = manisTeks[manis];
    const t = $("[data-racik-tombol]"); t.setAttribute("data-nama", "Racikan: " + nama); t.setAttribute("data-harga", harga);
  };
  racik.addEventListener("input", hitung); racik.addEventListener("change", hitung); hitung();
}

// ---- Angka berjalan saat terlihat ----
document.querySelectorAll("[data-hitung]").forEach((el) => {
  const target = Number(el.dataset.hitung), awalan = el.dataset.awalan || "", akhiran = el.dataset.akhiran || "";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const io = new IntersectionObserver((e) => {
    if (!e[0].isIntersecting) return; io.disconnect();
    const t0 = performance.now();
    const f = (t) => { const p = Math.min(1, (t - t0) / 1200), v = Math.round(target * (1 - Math.pow(1 - p, 3))); el.textContent = awalan + v + akhiran; if (p < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  io.observe(el);
});
