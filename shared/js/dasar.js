// Alat bersama untuk adegan three.js di ketiga web (kafe, pizza, halaman awal).
// Semua tekstur dibuat sendiri dengan kanvas (tanpa unduhan model atau foto pihak ketiga).
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const kurangiGerak = matchMedia("(prefers-reduced-motion: reduce)");
export const layarSempit = () => innerWidth < 760;

export function adaWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch (e) {
    return false;
  }
}

// Renderer dengan setelan "foto": ACES, sRGB, bayangan lembut, pixel ratio dibatasi.
export function buatRenderer(kanvas, { alpha = false, bayangan = true } = {}) {
  const r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, alpha, powerPreference: "high-performance" });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, layarSempit() ? 1.5 : 1.75));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  if (bayangan) {
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  return r;
}

// Pencahayaan lingkungan (pantulan halus di keramik, logam, saus) dari RoomEnvironment.
export function lingkungan(renderer, intensitas = 0.04) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(new RoomEnvironment(), intensitas).texture;
  pmrem.dispose();
  return tex;
}

// Jalankan fungsi gambar hanya saat elemen terlihat dan tab aktif.
// Dibuat (init) pertama kali saat elemen mendekati layar.
export function putarSaatTerlihat(el, { init, gambar, margin = "150px" }) {
  let siap = null, terlihat = false, jalan = false, tAkhir = 0;
  const loop = (t) => {
    if (!terlihat || document.hidden) { jalan = false; return; }
    const dt = Math.min(0.05, (t - (tAkhir || t)) / 1000);
    tAkhir = t;
    gambar(siap, dt, t / 1000);
    requestAnimationFrame(loop);
  };
  const mulai = () => {
    if (jalan || !siap) return;
    jalan = true; tAkhir = 0;
    requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver((entri) => {
    terlihat = entri[entri.length - 1].isIntersecting;
    if (terlihat && !siap) {
      try { siap = init(); } catch (e) { console.warn("Adegan 3D gagal dibuat:", e); io.disconnect(); return; }
    }
    if (terlihat) mulai();
  }, { rootMargin: margin });
  io.observe(el);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && terlihat) mulai(); });
  return { gambarSekali: () => siap && gambar(siap, 0, performance.now() / 1000) };
}

// Progres gulir 0..1 untuk seksi "lengket" (sticky): 0 saat seksi mulai, 1 saat selesai.
export function progresGulir(seksi) {
  const r = seksi.getBoundingClientRect();
  const jarak = r.height - innerHeight;
  if (jarak <= 0) return 0;
  return Math.min(1, Math.max(0, -r.top / jarak));
}

export const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const halus = (a, b, x) => { const t = klem((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

// ---------- Derau (noise) untuk tekstur prosedural ----------
export function acak(benih = 1) {
  let s = benih >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

export function buatDerau(benih = 7) {
  const r = acak(benih);
  const p = new Uint8Array(512);
  const perm = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const nilai = new Float32Array(256).map(() => r());
  const f = (t) => t * t * (3 - 2 * t);
  const n2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const X = xi & 255, Y = yi & 255;
    const a = nilai[p[p[X] + Y]], b = nilai[p[p[X + 1] + Y]];
    const c = nilai[p[p[X] + Y + 1]], d = nilai[p[p[X + 1] + Y + 1]];
    const u = f(xf), v = f(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, oktaf = 5) => {
    let s = 0, amp = 0.5, frek = 1, tot = 0;
    for (let i = 0; i < oktaf; i++) { s += amp * n2(x * frek, y * frek); tot += amp; amp *= 0.5; frek *= 2; }
    return s / tot;
  };
  return { n2, fbm };
}

// Kanvas -> tekstur. fungsiPiksel(u, v) mengembalikan [r, g, b] 0..255 (opsional a).
export function teksturPiksel(lebar, tinggi, fungsiPiksel, { warna = true, ulang = false } = {}) {
  const c = document.createElement("canvas");
  c.width = lebar; c.height = tinggi;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(lebar, tinggi);
  const d = img.data;
  for (let y = 0; y < tinggi; y++) {
    for (let x = 0; x < lebar; x++) {
      const w = fungsiPiksel(x / lebar, y / tinggi);
      const i = (y * lebar + x) * 4;
      d[i] = w[0]; d[i + 1] = w[1]; d[i + 2] = w[2]; d[i + 3] = w.length > 3 ? w[3] : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return keTekstur(c, { warna, ulang });
}

export function keTekstur(kanvas, { warna = true, ulang = false } = {}) {
  const t = new THREE.CanvasTexture(kanvas);
  if (warna) t.colorSpace = THREE.SRGBColorSpace;
  if (ulang) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// Serat kayu: dua peta (warna dan kekasaran) dari satu pola.
export function teksturKayu({ terang = [176, 121, 78], gelap = [92, 55, 33], benih = 3, lebar = 1024, tinggi = 512, garis = 26, distorsi = 2.2 } = {}) {
  const { fbm } = buatDerau(benih);
  const nilai = new Float32Array(lebar * tinggi);
  for (let y = 0; y < tinggi; y++) for (let x = 0; x < lebar; x++) {
    const u = x / lebar, v = y / tinggi;
    const dist = fbm(u * 3, v * 14, 4) * distorsi;
    const serat = Math.sin((v * garis + dist) * Math.PI * 2) * 0.5 + 0.5;
    const pori = fbm(u * 60, v * 300, 2);
    const bercak = fbm(u * 2 + 9, v * 3, 3);
    nilai[y * lebar + x] = Math.min(1, Math.max(0, serat * 0.55 + pori * 0.25 + bercak * 0.35 - 0.1));
  }
  const peta = (f) => {
    const c = document.createElement("canvas"); c.width = lebar; c.height = tinggi;
    const ctx = c.getContext("2d"); const img = ctx.createImageData(lebar, tinggi);
    for (let i = 0; i < nilai.length; i++) { const w = f(nilai[i]); img.data.set([w[0], w[1], w[2], 255], i * 4); }
    ctx.putImageData(img, 0, 0); return c;
  };
  const warna = keTekstur(peta((t) => terang.map((a, i) => a + (gelap[i] - a) * t)), { ulang: true });
  const kasar = keTekstur(peta((t) => { const g = 120 + t * 90; return [g, g, g]; }), { warna: false, ulang: true });
  return { warna, kasar };
}

// Butiran film untuk lapisan CSS (data URI SVG feTurbulence), dipakai bila perlu dari JS.
export const butiranSVG = "data:image/svg+xml;utf8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .9 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>');
