// Interaksi halaman Bara Loyang di luar hero: etalase bahan 3D, tambah pizza ke
// keranjang, laci detail, racik pizza 3D, tahap "satu hari di tungku", dan ongkir.
import * as THREE from "three";
import { mulaiEtalase } from "../../shared/js/etalase.js";
import { adaWebGL, buatRenderer, lingkungan, putarSaatTerlihat, kurangiGerak, halus } from "../../shared/js/dasar.js";
import { bendaPizza } from "./benda.js";
import { buatPizza, aturTahap } from "./model.js";

mulaiEtalase(bendaPizza, { kunci: 0xffe2c0, isi: 0xff8a40, latarIsi: 0x1a0c06, elevasi: 0.5 });

const rupiah = (n) => "Rp" + Math.round(n).toLocaleString("id-ID");
const $ = (s, el = document) => el.querySelector(s);
const UKURAN = ["kecil 25 cm", "besar 33 cm"];

// ---- Tambah pizza dari kartu ----
document.querySelectorAll("[data-tambah-pizza]").forEach((b) => b.addEventListener("click", (e) => {
  e.stopPropagation();
  const li = b.closest("[data-pizza]"), d = window.dataPizza(li.dataset.pizza), u = window.ukuranPizza();
  window.Keranjang.tambah({ nama: d.nama, harga: d.harga[u], rincian: UKURAN[u] });
  b.classList.remove("terpental"); void b.offsetWidth; b.classList.add("terpental");
}));

// ---- Laci detail ----
const laci = $("[data-laci]");
const isiPedas = (n) => Array.from({ length: 3 }, (_, i) => `<i class="${i < n ? "isi" : ""}"><svg class="ikon" aria-hidden="true"><use href="#ik-cabai"/></svg></i>`).join("");
document.querySelectorAll("[data-buka-detail]").forEach((b) => b.addEventListener("click", (e) => {
  e.stopPropagation();
  const li = b.closest("[data-pizza]"), d = window.dataPizza(li.dataset.pizza);
  $("[data-l-nama]", laci).textContent = d.nama;
  $("[data-l-des]", laci).textContent = li.dataset.des;
  $("[data-l-bahan]", laci).innerHTML = li.dataset.bahan.split("|").map((x) => `<li>${x}</li>`).join("");
  $("[data-l-pedas]", laci).innerHTML = isiPedas(Number(li.dataset.pedas));
  $("[data-l-alergi]", laci).textContent = li.dataset.alergi;
  [["[data-l-kecil]", 0], ["[data-l-besar]", 1]].forEach(([s, u]) => {
    const t = $(s, laci);
    t.setAttribute("data-nama", d.nama); t.setAttribute("data-harga", d.harga[u]); t.setAttribute("data-rincian", UKURAN[u]);
    t.textContent = `${u ? "Besar" : "Kecil"} · ${rupiah(d.harga[u])}`;
  });
  bukaLaci(b);
}));
const latar = $("[data-laci-latar]");
let asal = null;
function bukaLaci(dari) {
  asal = dari;
  laci.hidden = false; latar.hidden = false;
  document.documentElement.classList.add("modal-3d");
  requestAnimationFrame(() => { laci.classList.add("terbuka"); latar.classList.add("terbuka"); laci.focus(); });
}
function tutupLaci() {
  laci.classList.remove("terbuka"); latar.classList.remove("terbuka");
  document.documentElement.classList.remove("modal-3d");
  setTimeout(() => { laci.hidden = true; latar.hidden = true; }, 350);
  if (asal) asal.focus();
}
if (laci) {
  $("[data-tutup-laci]", laci).addEventListener("click", tutupLaci);
  latar.addEventListener("click", tutupLaci);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !laci.hidden) tutupLaci(); });
}

// ---- Ongkir ikut total keranjang ----
const form = $("form[data-pesan]");
if (form && window.Keranjang) {
  const ongkir = () => (form.cara && form.cara.value === "Diantar" ? 10000 : 0);
  window.Keranjang.aturBiayaLain(ongkir);
  form.addEventListener("change", () => window.Keranjang.aturBiayaLain(ongkir));
}

// ---- Satu hari di tungku: tandai tahap yang sedang berlangsung (WIB) ----
const sehari = document.querySelectorAll("[data-sehari] li");
if (sehari.length) {
  const tandai = () => {
    const f = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    const b = Object.fromEntries(f.formatToParts(new Date()).map((p) => [p.type, p.value]));
    const kini = Number(b.hour) * 60 + Number(b.minute);
    let aktif = null;
    sehari.forEach((li) => { const [h, m] = li.dataset.jamMulai.split(":").map(Number); if (kini >= h * 60 + m) aktif = li; li.classList.remove("kini"); });
    if (aktif) aktif.classList.add("kini");
  };
  tandai(); setInterval(tandai, 60000);
}

// ---- Racik pizza 3D ----
const panggung = $("[data-racik-panggung]");
const racik = $("[data-racik]");
const HARGA_DASAR = [55000, 80000];
const MATANG = ["60 detik, pucat", "90 detik", "120 detik, lebih gosong"];
let pz = null;
function hitungRacik() {
  const f = new FormData(racik), dipilih = f.getAll("t"), u = Number(f.get("u")), m = Number(f.get("matang"));
  let harga = HARGA_DASAR[u];
  racik.querySelectorAll("input[name=t]:checked").forEach((i) => { harga += Number(i.dataset.harga) * (u ? 1.4 : 1); });
  const nama = dipilih.length ? "Racikan: " + dipilih.map((t) => ({ peperoni: "peperoni", jamur: "jamur", zaitun: "zaitun", daun: "basil" }[t])).join(", ") : "Racikan: margherita polos";
  $("[data-racik-harga]").textContent = rupiah(harga);
  $("[data-matang-teks]").textContent = MATANG[m];
  const t = $("[data-racik-tombol]");
  t.setAttribute("data-nama", nama); t.setAttribute("data-harga", Math.round(harga)); t.setAttribute("data-rincian", `${UKURAN[u]}, ${MATANG[m]}`);
  return { dipilih, u, m };
}
if (racik) {
  racik.addEventListener("change", hitungRacik); racik.addEventListener("input", hitungRacik);
  hitungRacik();
}

if (panggung && adaWebGL()) {
  const kanvas = $("canvas", panggung);
  let seret = false, x0 = 0, putar = 0.4, v = 0;
  panggung.addEventListener("pointerdown", (e) => { seret = true; x0 = e.clientX; panggung.setPointerCapture(e.pointerId); });
  panggung.addEventListener("pointermove", (e) => { if (!seret) return; v = (e.clientX - x0) * 0.01; putar += v; x0 = e.clientX; });
  panggung.addEventListener("pointerup", () => { seret = false; });
  putarSaatTerlihat(panggung, {
    init() {
      const renderer = buatRenderer(kanvas, { alpha: true });
      renderer.setClearColor(0, 0);
      const scene = new THREE.Scene();
      scene.environment = lingkungan(renderer); scene.environmentIntensity = 0.5;
      const kunci = new THREE.SpotLight(0xffe2bf, 40, 0, 0.6, 0.6, 2); kunci.position.set(2, 6, 3); kunci.castShadow = true; kunci.shadow.mapSize.set(1024, 1024); kunci.shadow.radius = 6;
      scene.add(kunci, kunci.target, new THREE.HemisphereLight(0xffd2a8, 0x120806, 0.3));
      const api = new THREE.PointLight(0xff6a1a, 14, 0, 2); api.position.set(-2.5, 1.2, -2); scene.add(api);
      const lantai = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShadowMaterial({ opacity: 0.45 })); lantai.rotation.x = -Math.PI / 2; lantai.receiveShadow = true; scene.add(lantai);
      pz = buatPizza();
      aturTahap(pz, { matang: 1 });
      pz.topping.forEach((m) => { m.userData.tampil = 1; });
      scene.add(pz.grup);
      const kamera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
      kamera.position.set(0, 4.4, 3.6); kamera.lookAt(0, 0, 0.1);
      const ukur = () => { const w = kanvas.clientWidth, h = kanvas.clientHeight; renderer.setSize(w, h, false); kamera.aspect = w / h; kamera.position.set(0, 4.4, 3.6).multiplyScalar(Math.max(1, 1.05 / kamera.aspect)); kamera.lookAt(0, 0, 0.1); kamera.updateProjectionMatrix(); };
      ukur(); new ResizeObserver(ukur).observe(kanvas);
      panggung.classList.add("hidup");
      return { renderer, scene, kamera, api, waktu: 0 };
    },
    gambar(s, dt) {
      const diam = kurangiGerak.matches;
      if (!diam) s.waktu += dt;
      const { dipilih, u, m } = hitungRacik();
      if (!seret) { putar += v; v *= 0.92; if (!diam) putar += dt * 0.15; }
      pz.grup.rotation.y = putar;
      const skala = u ? 1.12 : 0.92;
      pz.grup.scale.lerp(new THREE.Vector3(skala, 1, skala), Math.min(1, dt * 6) || 1);
      pz.U.uBake.value += ([0.45, 1, 1.35][m] - pz.U.uBake.value) * Math.min(1, dt * 4 || 1);
      pz.topping.forEach((t) => {
        const mau = dipilih.includes(t.userData.jenis) ? 1 : 0;
        t.userData.tampil += (mau - t.userData.tampil) * Math.min(1, (dt || 1) * (diam ? 60 : 6 + t.userData.tunda * 4));
        const k = t.userData.tampil;
        t.visible = k > 0.02;
        t.position.y = t.userData.yAkhir + (1 - halus(0, 1, k)) * 1.2;
        t.scale.setScalar(0.4 + 0.6 * k);
      });
      s.api.intensity = 12 + (diam ? 0 : Math.sin(s.waktu * 9) * 2);
      s.renderer.render(s.scene, s.kamera);
    },
  });
} else if (panggung) {
  document.documentElement.classList.add("tanpa-3d");
}
