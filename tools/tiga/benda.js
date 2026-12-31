// Benda 3D TUMPU: dimodelkan dengan three.js lalu dirender ke SVG (vektor)
// lewat SVGRenderer. Dijalankan oleh tools/render_3d.py di browser headless.
import * as THREE from "three";
import { SVGRenderer } from "three/addons/renderers/SVGRenderer.js";

const KERTAS = 0xf4f1ea, PUTIH = 0xfbf9f4, ABU = 0xe2ddd1, GELAP = 0x55524c, AKSEN = 0xb3223f, GARIS = 0x121212;
const W = 460, H = 400;

function bahan(warna) { return new THREE.MeshLambertMaterial({ color: warna, flatShading: true }); }
function tepi(mesh) { return mesh; }

// Garis yang terlihat saja: siluet (satu sisi menghadap kamera, satu membelakangi)
// dan lipatan tajam pada sisi yang menghadap kamera. Dihitung sendiri karena
// SVGRenderer tidak punya depth buffer, jadi garis di belakang tidak bisa disembunyikan.
function garisTerlihat(scene, cam, sudut = 28) {
  scene.updateMatrixWorld(true);
  const batas = Math.cos(THREE.MathUtils.degToRad(sudut));
  const hasil = [];
  const kunci = v => `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
  scene.traverse(o => {
    if (!o.isMesh || o.userData.tanpaGaris) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    const p = g.attributes.position, peta = new Map();
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) {
      A.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      B.fromBufferAttribute(p, i + 1).applyMatrix4(o.matrixWorld);
      C.fromBufferAttribute(p, i + 2).applyMatrix4(o.matrixWorld);
      const n = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A));
      if (n.lengthSq() < 1e-12) continue;
      n.normalize();
      const pusat = new THREE.Vector3().add(A).add(B).add(C).multiplyScalar(1 / 3);
      const depan = n.dot(new THREE.Vector3().subVectors(cam.position, pusat)) > 0;
      for (const [u, v] of [[A, B], [B, C], [C, A]]) {
        const k1 = kunci(u), k2 = kunci(v);
        if (k1 === k2) continue;
        const k = k1 < k2 ? k1 + "|" + k2 : k2 + "|" + k1;
        if (!peta.has(k)) peta.set(k, { u: u.clone(), v: v.clone(), sisi: [] });
        peta.get(k).sisi.push({ n, depan });
      }
    }
    for (const { u, v, sisi } of peta.values()) {
      let ambil = false;
      if (sisi.length === 1) ambil = sisi[0].depan;
      else {
        const [a, b] = sisi;
        const siluet = a.depan !== b.depan;
        const lipat = a.n.dot(b.n) < batas;
        ambil = siluet || (lipat && (a.depan || b.depan));
      }
      if (ambil) hasil.push(u.x, u.y, u.z, v.x, v.y, v.z);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(hasil, 3));
  const s = new THREE.Scene();
  s.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: GARIS, linewidth: 1.5 })));
  return s;
}

function m(geo, warna, sudut) { return tepi(new THREE.Mesh(geo, bahan(warna)), sudut); }

function adegan() {
  const s = new THREE.Scene();
  s.add(new THREE.AmbientLight(0xffffff, 0.42));
  const d = new THREE.DirectionalLight(0xffffff, 0.68); d.position.set(-3, 5, 4); s.add(d);
  return s;
}
function kamera(jarak = 9, tinggi = 3.2, zoom = 1) {
  const k = new THREE.PerspectiveCamera(20 / zoom, W / H, 0.1, 100);
  k.position.set(jarak * 0.55, tinggi, jarak); k.lookAt(0, 0, 0);
  return k;
}

const benda = {
  kartu() {
    const s = adegan(), g = new THREE.Group();
    g.add(m(new THREE.BoxGeometry(3.4, 2.14, 0.07), PUTIH));
    const strip = m(new THREE.BoxGeometry(0.22, 2.14, 0.08), AKSEN); strip.position.x = -1.59; g.add(strip);
    const chip = m(new THREE.BoxGeometry(0.42, 0.32, 0.02), ABU); chip.position.set(-1.0, 0.42, 0.045); g.add(chip);
    const judul = m(new THREE.BoxGeometry(1.5, 0.16, 0.02), GELAP); judul.position.set(0.0, 0.62, 0.045); g.add(judul);
    const sub = m(new THREE.BoxGeometry(0.9, 0.07, 0.02), ABU); sub.position.set(-0.3, 0.38, 0.045); g.add(sub);
    let x = -1.2, seed = 7;
    while (x < 1.45) {
      seed = (seed * 9301 + 49297) % 233280;
      const w = 0.025 + (seed % 3) * 0.022;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 0.02), bahan(GARIS));
      b.position.set(x + w / 2, -0.5, 0.045); b.userData.tanpaGaris = true; g.add(b);
      x += w + 0.03 + ((seed >> 3) % 3) * 0.015;
    }
    g.rotation.set(-0.55, 0.62, 0.16);
    s.add(g);
    return [s, kamera(9, 3, 0.92)];
  },
  gelang() {
    const s = adegan(), g = new THREE.Group();
    const cincin = m(new THREE.TorusGeometry(1.1, 0.26, 10, 32), ABU, 40); cincin.rotation.x = 1.05; g.add(cincin);
    const tali = m(new THREE.BoxGeometry(0.16, 0.5, 0.06), GELAP); tali.position.set(0.95, -0.62, 0.6); tali.rotation.z = 0.5; g.add(tali);
    const tag = m(new THREE.BoxGeometry(0.9, 1.2, 0.1), AKSEN); tag.position.set(1.32, -1.35, 0.75); tag.rotation.set(0.1, -0.35, 0.32); g.add(tag);
    const lubang = m(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 16), KERTAS, 40);
    lubang.rotation.x = Math.PI / 2; lubang.position.set(0, 0.38, 0.01); tag.add(lubang);
    const angka = m(new THREE.BoxGeometry(0.5, 0.36, 0.02), PUTIH); angka.position.set(0, -0.15, 0.06); tag.add(angka);
    g.rotation.y = -0.3; g.position.y = 0.45;
    s.add(g);
    return [s, kamera(9, 3.6, 0.82)];
  },
  piring() {
    const s = adegan(), g = new THREE.Group();
    const profil = [[0.25, -0.22], [1.6, -0.22], [1.7, -0.14], [1.7, 0.14], [1.6, 0.22], [1.25, 0.22], [1.2, 0.12], [0.55, 0.12], [0.5, 0.2], [0.25, 0.2]]
      .map(([x, y]) => new THREE.Vector2(x, y));
    const p = m(new THREE.LatheGeometry(profil, 36), ABU, 30); p.rotation.set(Math.PI / 2 - 0.5, 0, 0.25); g.add(p);
    const tengah = m(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 24), AKSEN, 40); tengah.rotation.copy(p.rotation); g.add(tengah);
    s.add(g);
    return [s, kamera(9, 2.6, 0.95)];
  },
  kettlebell() {
    const s = adegan(), g = new THREE.Group();
    const badan = m(new THREE.SphereGeometry(1, 16, 10), ABU, 60); badan.scale.set(1, 0.92, 1); g.add(badan);
    const alas = m(new THREE.CylinderGeometry(0.62, 0.68, 0.14, 20), ABU, 40); alas.position.y = -0.9; g.add(alas);
    const gagang = m(new THREE.TorusGeometry(0.62, 0.13, 8, 20, Math.PI), ABU, 50); gagang.position.y = 0.62; g.add(gagang);
    const label = m(new THREE.BoxGeometry(0.62, 0.34, 0.04), AKSEN); label.position.set(0, 0.0, 0.98); g.add(label);
    g.rotation.y = 0.5; g.position.y = -0.05;
    s.add(g);
    return [s, kamera(9, 2.4, 0.95)];
  },
  roller() {
    const s = adegan(), g = new THREE.Group();
    const prof = [new THREE.Vector2(0.32, -1.6)];
    for (let i = 0; i <= 8; i++) {
      const y = -1.6 + i * 0.4;
      prof.push(new THREE.Vector2(0.82, y + 0.02), new THREE.Vector2(0.82, y + 0.3), new THREE.Vector2(0.74, y + 0.35));
    }
    prof.push(new THREE.Vector2(0.82, 1.6), new THREE.Vector2(0.32, 1.6));
    const r = m(new THREE.LatheGeometry(prof.filter(v => v.y <= 1.6), 22), ABU, 35); g.add(r);
    const inti = m(new THREE.CylinderGeometry(0.31, 0.31, 3.22, 18), AKSEN, 40); g.add(inti);
    g.rotation.order = "ZXY"; g.rotation.set(0.2, 0, Math.PI / 2 - 0.3);
    s.add(g);
    return [s, kamera(9, 2.8, 1)];
  },
  halter() {
    const s = adegan(), g = new THREE.Group();
    const gagang = m(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 16), ABU, 40); gagang.rotation.z = Math.PI / 2; g.add(gagang);
    const grip = m(new THREE.CylinderGeometry(0.14, 0.14, 0.9, 16), AKSEN, 40); grip.rotation.z = Math.PI / 2; g.add(grip);
    for (const sisi of [-1, 1]) {
      [[0.75, 0.26], [0.62, 0.22], [0.48, 0.18]].forEach(([r, t], i) => {
        const pl = m(new THREE.CylinderGeometry(r, r, t, 8), ABU, 20);
        pl.rotation.z = Math.PI / 2; pl.position.x = sisi * (0.6 + i * 0.25); g.add(pl);
      });
    }
    g.rotation.set(0.25, 0.75, -0.18);
    s.add(g);
    return [s, kamera(9, 3, 1)];
  },
};

const hasil = {};
for (const [nama, buat] of Object.entries(benda)) {
  const [s, k] = buat();
  const r = new SVGRenderer();
  r.setSize(W, H);
  r.setQuality("high");
  r.render(s, k);
  const bidang = r.domElement.outerHTML;
  const r2 = new SVGRenderer();
  r2.setSize(W, H);
  r2.render(garisTerlihat(s, k), k);
  hasil[nama] = { bidang, garis: r2.domElement.outerHTML };
}
fetch("/simpan", { method: "POST", body: JSON.stringify(hasil) }).then(() => { document.title = "selesai"; });
