// Hero Embun Seduh: cangkir di meja kayu, digerakkan oleh guliran.
// 0..0.25 kamera mendekat | 0.25..0.8 susu dituang, gambar latte terbentuk | 0.8..1 tampak atas, uap.
import * as THREE from "three";
import {
  adaWebGL, buatRenderer, lingkungan, putarSaatTerlihat, progresGulir, teksturKayu,
  kurangiGerak, layarSempit, halus, lerp, klem,
} from "../../shared/js/dasar.js";
import { buatCangkir, buatBiji, buatTeko, buatAliranSusu } from "./model.js";

const seksi = document.querySelector("[data-hero-kafe]");
const kanvas = seksi && seksi.querySelector("canvas");
const akar = document.documentElement;
// ?poster: sembunyikan teks dan lapisan, untuk membuat gambar cadangan (tools/tangkap.py)
if (new URLSearchParams(location.search).has("poster")) akar.classList.add("mode-poster");

let progres = 0;
function perbaruiTeks() {
  progres = progresGulir(seksi);
  seksi.style.setProperty("--p", progres.toFixed(4));
  const langkah = progres < 0.28 ? 0 : progres < 0.8 ? 1 : 2;
  seksi.querySelectorAll("[data-langkah]").forEach((el) => {
    el.classList.toggle("aktif", Number(el.getAttribute("data-langkah")) === langkah);
  });
}
if (seksi) {
  addEventListener("scroll", perbaruiTeks, { passive: true });
  addEventListener("resize", perbaruiTeks);
  perbaruiTeks();
}

if (seksi && kanvas && adaWebGL()) {
  putarSaatTerlihat(seksi, { init, gambar, margin: "300px" });
} else {
  akar.classList.add("tanpa-3d");
}

function init() {
  const renderer = buatRenderer(kanvas);
  const scene = new THREE.Scene();
  const LATAR = new THREE.Color(0x1a110c);
  scene.background = LATAR;
  scene.fog = new THREE.Fog(LATAR, 6, 13);
  scene.environment = lingkungan(renderer);
  scene.environmentIntensity = 0.55;

  const kamera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);

  // meja kayu
  const kayu = teksturKayu({ terang: [150, 98, 60], gelap: [70, 40, 24], benih: 4, garis: 18 });
  kayu.warna.repeat.set(1.4, 1.4); kayu.kasar.repeat.copy(kayu.warna.repeat);
  const meja = new THREE.Mesh(new THREE.PlaneGeometry(16, 16),
    new THREE.MeshPhysicalMaterial({ map: kayu.warna, roughnessMap: kayu.kasar, roughness: 0.85, clearcoat: 0.25, clearcoatRoughness: 0.5 }));
  meja.rotation.x = -Math.PI / 2;
  meja.receiveShadow = true;
  scene.add(meja);

  // cangkir
  const cangkir = buatCangkir({ ukuranLatte: layarSempit() ? 512 : 768 });
  cangkir.grup.rotation.y = -0.35;
  scene.add(cangkir.grup);

  // biji kopi: sebagian bertumpuk di kiri belakang, sebagian tercecer
  const biji = buatBiji(layarSempit() ? 40 : 70, (i, r) => {
    if (i < 30) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.55; return [-1.75 + Math.cos(a) * d, -0.9 + Math.sin(a) * d * 0.7]; }
    const a = r() * Math.PI * 2, d = 1.35 + r() * 1.6; return [Math.cos(a) * d, Math.sin(a) * d * 0.8 - 0.2];
  });
  scene.add(biji);

  // teko susu + aliran
  const teko = buatTeko();
  teko.scale.setScalar(0.78);
  scene.add(teko);
  const aliran = buatAliranSusu();
  scene.add(aliran);

  // cahaya: jendela hangat dari kiri belakang, isi lembut, tepi dari kanan
  const kunci = new THREE.DirectionalLight(0xffd7ad, 3.2);
  kunci.position.set(-3.2, 4.6, -1.6);
  kunci.castShadow = true;
  const ukuran = layarSempit() ? 1024 : 2048;
  kunci.shadow.mapSize.set(ukuran, ukuran);
  Object.assign(kunci.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 12 });
  kunci.shadow.radius = 5; kunci.shadow.bias = -0.0004; kunci.shadow.normalBias = 0.02;
  scene.add(kunci);
  const tepi = new THREE.DirectionalLight(0xffe9cf, 1.4);
  tepi.position.set(3, 2.2, -3.5);
  scene.add(tepi);
  scene.add(new THREE.HemisphereLight(0xffe7cf, 0x2a1a10, 0.35));

  const ukurUlang = () => {
    const w = kanvas.clientWidth, h = kanvas.clientHeight;
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    // geser subjek ke kanan di layar lebar supaya teks punya ruang di kiri
    const geser = w > 900 ? -w * 0.17 : 0;
    if (geser) kamera.setViewOffset(w, h, geser, 0, w, h); else kamera.clearViewOffset();
    kamera.updateProjectionMatrix();
  };
  ukurUlang();
  new ResizeObserver(ukurUlang).observe(kanvas);

  akar.classList.add("ada-3d");
  return { renderer, scene, kamera, cangkir, teko, aliran, waktu: 0, pLatte: -1 };
}

const sasaran = new THREE.Vector3();
const ujung = new THREE.Vector3();

function gambar(s, dt) {
  const { renderer, scene, kamera, cangkir, teko, aliran } = s;
  const diam = kurangiGerak.matches;
  if (!diam) s.waktu += dt;
  const p = progres;

  // kamera: sudut rendah -> dekat -> hampir dari atas
  const pDekat = halus(0, 0.3, p), pAtas = halus(0.72, 1, p);
  const jarak = lerp(lerp(5.4, 4.4, pDekat), 3.9, pAtas) * (layarSempit() ? 1.3 : 1);
  const elev = lerp(lerp(0.3, 0.5, pDekat), 1.12, pAtas);
  const az = lerp(0.55, 0.2, pDekat) + lerp(0, -0.25, pAtas) + (diam ? 0 : Math.sin(s.waktu * 0.25) * 0.04);
  kamera.position.set(Math.sin(az) * Math.cos(elev) * jarak, Math.sin(elev) * jarak, Math.cos(az) * Math.cos(elev) * jarak);
  sasaran.set(0, lerp(0.5, 0.45, pAtas), 0);
  if (layarSempit()) sasaran.y += lerp(0.75, 0.15, pAtas);
  kamera.lookAt(sasaran);

  // tuang: teko masuk, miring, susu mengalir, level naik, gambar latte terbentuk
  const masuk = halus(0.2, 0.32, p) * (1 - halus(0.8, 0.9, p));
  const miring = halus(0.3, 0.38, p) * (1 - halus(0.76, 0.82, p));
  const pTuang = klem((p - 0.34) / (0.78 - 0.34));
  const goyang = diam ? 0 : Math.sin(s.waktu * 9) * 0.03 * (pTuang > 0 && pTuang < 0.85 ? 1 : 0);
  teko.visible = masuk > 0.001;
  teko.position.set(lerp(-0.05, -0.18, pTuang) + goyang, lerp(3.2, 1.45, masuk) - miring * 0.15, 0.0);
  teko.rotation.set(0, Math.PI * 0.08, lerp(0, 1.05, miring));

  const level = lerp(0.58, 0.705, halus(0.34, 0.78, p));
  cangkir.aturLevel(level);
  const pL = Math.round(halus(0.36, 0.8, p) * 200) / 200;
  if (pL !== s.pLatte) { cangkir.latte.gambar(pL); s.pLatte = pL; }

  const mengalir = miring > 0.85 && pTuang > 0 && pTuang < 0.97;
  aliran.visible = mengalir;
  if (mengalir) {
    // pangkal di ujung corong teko, ujung di permukaan kopi
    const corong = teko.children[0].children[1];
    corong.getWorldPosition(ujung);
    const yPermukaan = cangkir.permukaan.position.y;
    aliran.position.copy(ujung);
    aliran.scale.set(1, Math.max(0.01, ujung.y - yPermukaan), 1);
    aliran.rotation.set(0, 0, goyang * 0.2);
  }

  if (cangkir.uap) {
    cangkir.uap.userData.uniform.uWaktu.value = s.waktu;
    cangkir.uap.userData.uniform.uKuat.value = lerp(0.55, 1.0, halus(0.7, 1, p)) * (1 - miring * 0.5);
    cangkir.uap.position.y = cangkir.permukaan.position.y;
    cangkir.uap.userData.hadap(kamera);
  }
  renderer.render(scene, kamera);
}
