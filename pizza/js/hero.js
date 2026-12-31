// Hero Bara Loyang: pizza dirakit lapis demi lapis saat digulir, lalu dipanggang
// di depan tungku kayu bakar, dan satu potong ditarik dengan helai keju memanjang.
// 0-.16 adonan | .16-.32 saus | .32-.52 keju | .52-.68 topping | .68-.84 panggang | .84-1 tarik potong
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import {
  adaWebGL, buatRenderer, lingkungan, putarSaatTerlihat, progresGulir, teksturKayu, teksturPiksel, buatDerau,
  kurangiGerak, layarSempit, halus, lerp,
} from "../../shared/js/dasar.js";
import { buatPizza, aturTahap, buatTungku, buatHelai, R } from "./model.js";

const seksi = document.querySelector("[data-hero-pizza]");
const kanvas = seksi && seksi.querySelector("canvas");
const akar = document.documentElement;
// ?poster: sembunyikan teks dan lapisan, untuk membuat gambar cadangan (tools/tangkap.py)
if (new URLSearchParams(location.search).has("poster")) akar.classList.add("mode-poster");
const BATAS = [0, 0.16, 0.32, 0.52, 0.68, 0.84, 1];

let progres = 0;
function perbaruiTeks() {
  progres = progresGulir(seksi);
  seksi.style.setProperty("--p", progres.toFixed(4));
  let tahap = 0;
  for (let i = 0; i < 6; i++) if (progres >= BATAS[i] - 0.001) tahap = i;
  seksi.querySelectorAll("[data-tahap]").forEach((el) => el.classList.toggle("aktif", Number(el.getAttribute("data-tahap")) === tahap));
  const nomor = seksi.querySelector("[data-nomor-tahap]");
  if (nomor) nomor.textContent = String(tahap + 1).padStart(2, "0");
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
  const sempit = layarSempit();
  const renderer = buatRenderer(kanvas);
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const LATAR = new THREE.Color(0x0d0907);
  scene.background = LATAR;
  scene.fog = new THREE.Fog(LATAR, 9, 18);
  scene.environment = lingkungan(renderer);
  scene.environmentIntensity = 0.28;

  const kamera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);

  // meja batu gelap bertabur tepung
  const { fbm } = buatDerau(77);
  const batu = teksturPiksel(sempit ? 512 : 1024, sempit ? 512 : 1024, (u, v) => {
    const n = fbm(u * 18, v * 18, 4), bintik = Math.random() < 0.05 ? 25 : 0;
    const dx = u - 0.5, dy = v - 0.62, tepung = Math.max(0, 1 - Math.hypot(dx * 1.4, dy * 2) * 2.4) * fbm(u * 9 + 3, v * 9, 4);
    const g = 26 + n * 30 + bintik;
    return [g + tepung * 170, g + tepung * 160 - 2, g + tepung * 150 - 4];
  });
  const meja = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshPhysicalMaterial({ map: batu, roughness: 0.62, clearcoat: 0.2 }));
  meja.rotation.x = -Math.PI / 2;
  meja.receiveShadow = true;
  scene.add(meja);

  // sekop kayu (peel) di bawah pizza
  const kayu = teksturKayu({ terang: [190, 146, 96], gelap: [140, 98, 58], benih: 12, garis: 9, distorsi: 0.7 });
  const bahanKayu = new THREE.MeshPhysicalMaterial({ map: kayu.warna, roughnessMap: kayu.kasar, roughness: 0.8 });
  const papan = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.1, R * 1.12, 0.06, 64), bahanKayu);
  papan.position.y = 0.03;
  const gagang = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 2.2), bahanKayu);
  gagang.position.set(0, 0.03, R * 1.1 + 0.95);
  [papan, gagang].forEach((m) => { m.castShadow = m.receiveShadow = true; });
  const peel = new THREE.Group(); peel.add(papan, gagang);
  scene.add(peel);

  const pizza = buatPizza({ kecil: sempit });
  pizza.grup.position.y = 0.06;
  peel.add(pizza.grup);
  pizza.bola.position.set(0, 0.5, 0);
  peel.add(pizza.bola);

  const helai = buatHelai(sempit ? 4 : 6);
  helai.helai.forEach((h) => scene.add(h));

  const tungku = buatTungku({ kecil: sempit });
  tungku.grup.position.set(0, 0, -3.6);
  scene.add(tungku.grup);

  // cahaya: lampu gantung hangat dari atas depan + cahaya api dari tungku
  const kunci = new THREE.SpotLight(0xffe2bf, 26, 0, 0.6, 0.7, 2);
  kunci.position.set(2.2, 5.6, 3.4);
  kunci.target.position.set(0, 0, 0);
  kunci.castShadow = true;
  kunci.shadow.mapSize.set(sempit ? 1024 : 2048, sempit ? 1024 : 2048);
  kunci.shadow.radius = 6; kunci.shadow.bias = -0.0003; kunci.shadow.normalBias = 0.02;
  scene.add(kunci, kunci.target);
  scene.add(new THREE.HemisphereLight(0xffd2a8, 0x120806, 0.25));

  // bloom hanya di layar lebar (hemat di ponsel)
  let composer = null;
  if (!sempit) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, kamera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.38, 0.5, 0.9));
    composer.addPass(new OutputPass());
  }

  const ukurUlang = () => {
    const w = kanvas.clientWidth, h = kanvas.clientHeight;
    renderer.setSize(w, h, false);
    if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
    kamera.aspect = w / h;
    const geser = w > 900 ? -w * 0.16 : 0;
    if (geser) kamera.setViewOffset(w, h, geser, 0, w, h); else kamera.clearViewOffset();
    kamera.updateProjectionMatrix();
  };
  ukurUlang();
  new ResizeObserver(ukurUlang).observe(kanvas);

  akar.classList.add("ada-3d");
  return { renderer, composer, scene, kamera, pizza, tungku, helai, peel, waktu: 0 };
}

const lihat = new THREE.Vector3();

function gambar(s, dt) {
  const { renderer, composer, scene, kamera, pizza, tungku, helai } = s;
  const diam = kurangiGerak.matches;
  if (!diam) s.waktu += dt;
  const p = progres, t = s.waktu;
  const b = (i) => halus(BATAS[i], BATAS[i + 1], p); // progres di dalam tahap i

  aturTahap(pizza, {
    bentang: halus(0.02, 0.15, p),
    saus: b(1),
    jatuhKeju: halus(0.32, 0.45, p),
    leleh: halus(0.44, 0.52, p),
    topping: halus(0.52, 0.67, p),
    matang: b(4),
  });

  // tungku makin panas saat memanggang
  const panas = lerp(0.6, 1.0, halus(0.6, 0.8, p));
  tungku.U.uWaktu.value = t;
  tungku.U.uPanas.value = panas;
  tungku.cahaya.intensity = (12 + 24 * halus(0.6, 0.8, p)) * (diam ? 1 : 0.9 + 0.1 * Math.sin(t * 11) * Math.sin(t * 3.7));

  // satu potong ditarik keluar, naik, dan sedikit miring
  const tarik = b(5);
  const pt = pizza.potong[6]; // potong yang mengarah ke kamera
  const arah = pt.userData.sudut;
  pt.position.set(Math.cos(arah) * tarik * 1.1, tarik * 0.55, -Math.sin(arah) * tarik * 1.1);
  pt.rotation.set(0, 0, 0);
  pt.rotateOnAxis(new THREE.Vector3(Math.sin(arah), 0, Math.cos(arah)), -tarik * 0.22);
  pizza.grup.updateMatrixWorld(true);
  helai.perbarui(pt, tarik);

  // kamera: dari atas-depan, turun mendekat saat memanggang, lalu mengikuti potong
  const sempit = layarSempit();
  const ayun = diam ? 0 : Math.sin(t * 0.3) * 0.08;
  const posA = new THREE.Vector3(0.2 + ayun, 3.6, 5.6), posB = new THREE.Vector3(-0.7 + ayun, 2.7, 5.2), posC = new THREE.Vector3(2.3 + ayun, 2.7, 4.4);
  const pos = posA.clone().lerp(posB, halus(0.5, 0.8, p)).lerp(posC, halus(0.82, 1, p));
  // layar sempit (tegak): mundur sesuai rasio supaya pizza utuh di bingkai
  pos.multiplyScalar(Math.min(2.1, Math.max(1, 0.95 / kamera.aspect)));
  kamera.position.copy(pos);
  lihat.set(0, 0.45, -1.0).lerp(new THREE.Vector3(0.3, 0.45, 0.3), halus(0.82, 1, p));
  if (sempit) lihat.y += 0.9;
  kamera.lookAt(lihat);

  if (composer) composer.render(); else renderer.render(scene, kamera);
}
