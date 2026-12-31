// Halaman awal: tiga kartu, masing-masing dengan pratinjau 3D hidup di kanvasnya
// sendiri. Tiap adegan baru dibuat saat kartunya mendekati layar, hanya digambar
// saat terlihat, dan berputar lebih cepat saat kursor di atas kartu.
import * as THREE from "three";
import { adaWebGL, buatRenderer, lingkungan, kurangiGerak, buatDerau, keTekstur, putarSaatTerlihat } from "../shared/js/dasar.js";
import { buatCangkir, buatBiji } from "../kafe/js/model.js";
import { buatPizza, aturTahap } from "../pizza/js/model.js";

const kartu = Array.from(document.querySelectorAll("[data-pratinjau]"));
const akar = document.documentElement;

// ---- miring kartu mengikuti kursor (tanpa WebGL pun jalan) ----
kartu.forEach((k) => {
  const el = k.closest(".kartu-web");
  if (!el || kurangiGerak.matches) return;
  el.addEventListener("pointermove", (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", (-y * 6).toFixed(2) + "deg");
    el.style.setProperty("--ry", (x * 8).toFixed(2) + "deg");
    el.style.setProperty("--mx", ((x + 0.5) * 100).toFixed(1) + "%");
    el.style.setProperty("--my", ((y + 0.5) * 100).toFixed(1) + "%");
  });
  el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
});

if (kartu.length && adaWebGL()) {
  kartu.forEach((k) => {
    const el = k.closest(".kartu-web");
    let hover = false;
    el.addEventListener("pointerenter", () => { hover = true; });
    el.addEventListener("pointerleave", () => { hover = false; });
    putarSaatTerlihat(k, {
      init: () => { const a = siapkan(k, k.getAttribute("data-pratinjau")); k.classList.add("hidup"); return a; },
      gambar: (a, dt) => {
        if (!kurangiGerak.matches) { a.waktu += dt; a.isi.rotation.y += dt * (hover ? 1.1 : 0.25); }
        a.tiap && a.tiap(a.waktu);
        a.renderer.render(a.scene, a.kamera);
      },
    });
  });
} else {
  akar.classList.add("tanpa-3d");
}

function kettlebell() {
  // besi cor: kasar, sedikit logam, dengan pelat label merah tua TUMPU
  const { fbm } = buatDerau(4);
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const ctx = c.getContext("2d"); const img = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const g = 120 + (fbm(x / 14, y / 14, 4) - 0.5) * 70 + (Math.random() - 0.5) * 12;
    img.data.set([g, g, g, 255], (y * 256 + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  const kasar = keTekstur(c, { warna: false, ulang: true });
  const besi = new THREE.MeshPhysicalMaterial({ color: 0x1d1d1f, metalness: 0.55, roughness: 0.62, roughnessMap: kasar, clearcoat: 0.25, clearcoatRoughness: 0.5 });
  const g = new THREE.Group();
  const prof = [[0, 0], [0.55, 0], [0.62, 0.04], [0.82, 0.3], [0.9, 0.62], [0.86, 0.95], [0.72, 1.2], [0.5, 1.36], [0.2, 1.42], [0, 1.43]].map(([x, y]) => new THREE.Vector2(x, y));
  const badan = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), besi);
  const gagang = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.11, 20, 48, Math.PI), besi);
  gagang.position.y = 1.36;
  for (const s of [-1, 1]) {
    const kaki = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.3, 20), besi);
    kaki.position.set(s * 0.52, 1.28, 0); kaki.rotation.z = s * -0.15; g.add(kaki);
  }
  // pita merah tua melingkar (warna aksen TUMPU)
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.905, 0.9, 0.14, 64, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xb3223f, roughness: 0.35, clearcoat: 0.8, side: THREE.DoubleSide }));
  label.position.y = 0.66;
  g.add(badan, gagang, label);
  g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  g.position.y = 0;
  return g;
}

function bayanganLantai(ukuran = 8, opasitas = 0.35) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ukuran, ukuran), new THREE.ShadowMaterial({ opacity: opasitas }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  return m;
}

function adegan(isi, { kamera: [x, y, z], lihat = [0, 0.5, 0], cahaya = 0xfff1e0, env }) {
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.7;
  const kunci = new THREE.DirectionalLight(cahaya, 2.6);
  kunci.position.set(-2.5, 5, 2.5);
  kunci.castShadow = true;
  kunci.shadow.mapSize.set(1024, 1024);
  Object.assign(kunci.shadow.camera, { left: -2.5, right: 2.5, top: 2.5, bottom: -2.5, near: 1, far: 12 });
  kunci.shadow.radius = 6; kunci.shadow.bias = -0.0005;
  scene.add(kunci, bayanganLantai(), isi);
  const kamera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
  kamera.position.set(x, y, z);
  kamera.lookAt(...lihat);
  return { scene, kamera, isi };
}

function siapkan(kotak, jenis) {
  const kanvas = kotak.querySelector("canvas");
  const renderer = buatRenderer(kanvas, { alpha: true });
  renderer.setClearColor(0x000000, 0);
  const env = lingkungan(renderer);
  let a;
  if (jenis === "tumpu") {
    a = adegan(kettlebell(), { kamera: [2.9, 2.5, 5.4], lihat: [0, 0.85, 0], env, cahaya: 0xffffff });
  } else if (jenis === "kafe") {
    const kafe = new THREE.Group();
    const cangkir = buatCangkir({ ukuranLatte: 256 });
    cangkir.latte.gambar(1);
    cangkir.aturLevel(0.705);
    kafe.add(cangkir.grup);
    kafe.add(buatBiji(14, (i, r) => { const s = r() * Math.PI * 2, d = 1.3 + r() * 0.5; return [Math.cos(s) * d, Math.sin(s) * d * 0.6 - 0.1]; }));
    a = adegan(kafe, { kamera: [0, 2.7, 3.9], lihat: [0, 0.35, 0], env, cahaya: 0xffdcb4 });
    a.tiap = (t) => { cangkir.uap.userData.uniform.uWaktu.value = t; cangkir.uap.userData.hadap(a.kamera); };
  } else {
    const pz = buatPizza({ kecil: true });
    aturTahap(pz, { matang: 1 });
    pz.grup.scale.setScalar(0.92);
    a = adegan(pz.grup, { kamera: [0, 3.3, 3.4], lihat: [0, 0, 0], env, cahaya: 0xffd6a8 });
    const api = new THREE.PointLight(0xff6a1a, 6, 0, 2); api.position.set(0, 1.2, -2.2); a.scene.add(api);
    a.tiap = (t) => { api.intensity = 5 + Math.sin(t * 9) * 0.8; };
  }
  const ukur = () => {
    const w = kanvas.clientWidth, h = kanvas.clientHeight;
    renderer.setSize(w, h, false);
    a.kamera.aspect = w / h; a.kamera.updateProjectionMatrix();
  };
  ukur();
  new ResizeObserver(ukur).observe(kanvas);
  akar.classList.add("ada-3d");
  return { ...a, renderer, waktu: 0 };
}
