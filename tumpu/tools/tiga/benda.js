// Benda 3D TUMPU: dimodelkan dengan three.js lalu dirender ke SVG (vektor)
// lewat SVGRenderer. Dijalankan oleh tools/render_3d.py di browser headless.
import * as THREE from "three";
import { SVGRenderer } from "three/addons/renderers/SVGRenderer.js";
import { WARNA, bangunBenda } from "/js/benda3d.js";

const { GARIS } = WARNA;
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

const pembuat = bangunBenda(THREE, bahan);
const benda = Object.fromEntries(Object.entries(pembuat).map(([n, f]) => [n, () => {
  const { grup, kamera: k } = f();
  const s = adegan();
  s.add(grup);
  return [s, kamera(...k)];
}]));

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
