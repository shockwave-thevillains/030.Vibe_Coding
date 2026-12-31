// Benda 3D kecil Bara Loyang untuk etalase: tomat, basil, mozarela, cabai,
// botol minyak zaitun, sekop kayu, kotak pizza, dan sepotong pizza. Semua dari kode.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { teksturKayu, buatDerau, keTekstur } from "../../shared/js/dasar.js";
import { buatPizza, aturTahap, POTONG } from "./model.js";

const v2 = (x, y) => new THREE.Vector2(x, y);
const kaca = (opsi = {}) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 0.15, roughness: 0.05, ior: 1.5, transparent: true, side: THREE.DoubleSide, ...opsi });

function daun(skala = 1) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5); s.bezierCurveTo(0.34, -0.3, 0.3, 0.25, 0, 0.55); s.bezierCurveTo(-0.3, 0.25, -0.34, -0.3, 0, -0.5);
  const geo = new THREE.ShapeGeometry(s, 16);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, x * x * 1.6 - (y + 0.5) * 0.12 + Math.sin(y * 9) * 0.01); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0x2f6e2b, roughness: 0.42, sheen: 0.7, sheenColor: new THREE.Color(0x9fe08a), clearcoat: 0.3, side: THREE.DoubleSide }));
  m.scale.setScalar(skala);
  return m;
}

function tabungMeruncing(kurva, jari, n = 60, m = 20) {
  const pos = [], idx = [];
  const fr = kurva.computeFrenetFrames(n, false);
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = kurva.getPointAt(t), N = fr.normals[i], B = fr.binormals[i], r = jari(t);
    for (let j = 0; j <= m; j++) { const a = (j / m) * Math.PI * 2; pos.push(p.x + (N.x * Math.cos(a) + B.x * Math.sin(a)) * r, p.y + (N.y * Math.cos(a) + B.y * Math.sin(a)) * r, p.z + (N.z * Math.cos(a) + B.z * Math.sin(a)) * r); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export const bendaPizza = {
  tomat() {
    const g = new THREE.Group();
    const geo = new THREE.SphereGeometry(0.6, 64, 48);
    const p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const a = Math.atan2(v.z, v.x), h = v.y / 0.6;
      const lobus = 1 + 0.05 * Math.cos(a * 5) * (1 - Math.abs(h));
      v.x *= lobus; v.z *= lobus;
      v.y *= 0.82; if (h > 0.85) v.y -= (h - 0.85) * 0.35;  // lekuk atas
      p.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    const tomat = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0xd42a1a, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 }));
    tomat.position.y = 0.5;
    const kelopak = new THREE.Shape();
    for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI * 2, r = k % 2 ? 0.06 : 0.24; const x = Math.cos(a) * r, y = Math.sin(a) * r; k ? kelopak.lineTo(x, y) : kelopak.moveTo(x, y); }
    const hijau = new THREE.MeshPhysicalMaterial({ color: 0x3f7a2c, roughness: 0.5, side: THREE.DoubleSide });
    const kel = new THREE.Mesh(new THREE.ShapeGeometry(kelopak), hijau); kel.rotation.x = -Math.PI / 2; kel.position.y = 0.97;
    const tangkai = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.16, 10), hijau); tangkai.position.y = 1.04; tangkai.rotation.z = 0.25;
    g.add(tomat, kel, tangkai);
    // tomat kedua, dibelah
    const belah = new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), tomat.material);
    belah.rotation.x = -Math.PI / 2 + 0.25; belah.position.set(0.75, 0.42, 0.3); belah.scale.y = 0.85;
    const dalam = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshPhysicalMaterial({ color: 0xef5a3c, roughness: 0.25, clearcoat: 1 }));
    dalam.rotation.x = 0.25; dalam.position.set(0.75, 0.42, 0.305);
    // biji di penampang
    const biji = new THREE.MeshPhysicalMaterial({ color: 0xf2d27a, roughness: 0.3, clearcoat: 1 });
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), biji); b.scale.z = 0.4; b.position.set(0.75 + Math.cos(a) * 0.2, 0.42 + Math.sin(a) * 0.2 * Math.cos(0.25), 0.31 + Math.sin(a) * 0.2 * Math.sin(0.25) * -1); g.add(b); }
    g.add(belah, dalam);
    return g;
  },
  basil() {
    const g = new THREE.Group();
    const batang = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.1, 10), new THREE.MeshPhysicalMaterial({ color: 0x4f7d34, roughness: 0.5 }));
    batang.position.y = 0.55; g.add(batang);
    [[0.95, 0, 0.9], [0.75, 2.1, 0.85], [0.55, 4.2, 0.8], [0.4, 1.0, 0.7], [0.3, 3.2, 0.65], [1.05, 3.6, 0.6]].forEach(([y, a, s]) => {
      const d = daun(s * 0.8);
      d.position.set(Math.cos(a) * 0.05, y, Math.sin(a) * 0.05);
      d.rotation.set(-0.9, a, 0, "YXZ");
      d.translateY(0.38 * s);
      g.add(d);
    });
    return g;
  },
  mozarela() {
    const g = new THREE.Group();
    const bahan = new THREE.MeshPhysicalMaterial({ color: 0xfbf7ee, roughness: 0.32, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.2 });
    const bola = new THREE.Mesh(new THREE.SphereGeometry(0.55, 64, 48), bahan); bola.scale.y = 0.86; bola.position.y = 0.47;
    const kecil = new THREE.Mesh(new THREE.SphereGeometry(0.3, 48, 32), bahan); kecil.scale.y = 0.8; kecil.position.set(0.66, 0.24, 0.3);
    const piring = new THREE.Mesh(new THREE.LatheGeometry([v2(0, 0.02), v2(0.9, 0.02), v2(1.05, 0.1), v2(1.02, 0.12), v2(0.88, 0.05), v2(0, 0.05)], 64),
      new THREE.MeshPhysicalMaterial({ color: 0x2b2420, roughness: 0.35, clearcoat: 0.8 }));
    piring.position.y = -0.03;
    const minyak = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32), new THREE.MeshPhysicalMaterial({ color: 0x8a7a1a, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.55 }));
    minyak.rotation.x = -Math.PI / 2; minyak.position.set(-0.3, 0.025, 0.25); minyak.scale.set(1, 0.6, 1);
    g.add(piring, bola, kecil, minyak);
    const d = daun(0.45); d.rotation.set(-1.2, 0.5, 0); d.position.set(-0.1, 0.92, 0.05); g.add(d);
    return g;
  },
  cabai() {
    const g = new THREE.Group();
    const kurva = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.8, 0.18, 0), new THREE.Vector3(-0.2, 0.2, 0.08), new THREE.Vector3(0.4, 0.15, 0.05), new THREE.Vector3(0.85, 0.06, -0.25)]);
    const jari = (t) => 0.13 * Math.pow(Math.min(1, (1 - t) * 1.25), 0.65) + 0.004;
    const merah = new THREE.MeshPhysicalMaterial({ color: 0xc8160f, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
    const c1 = new THREE.Mesh(tabungMeruncing(kurva, jari), merah);
    const hijau = new THREE.MeshPhysicalMaterial({ color: 0x3d6b22, roughness: 0.5 });
    const kel = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), hijau); kel.rotation.z = Math.PI / 2; kel.position.set(-0.8, 0.18, 0);
    const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.3, 8), hijau); tk.rotation.z = Math.PI / 2 - 0.4; tk.position.set(-0.98, 0.24, 0);
    const c2 = c1.clone(); c2.material = merah.clone(); c2.material.color.set(0x2f8f2a);
    c2.position.set(0.1, 0, 0.45); c2.rotation.y = 0.8; c2.scale.setScalar(0.85);
    const kel2 = kel.clone(); const tk2 = tk.clone();
    const g2 = new THREE.Group(); g2.add(kel2, tk2); g2.position.copy(c2.position); g2.rotation.copy(c2.rotation); g2.scale.copy(c2.scale);
    g.add(c1, kel, tk, c2, g2);
    return g;
  },
  minyak() {
    const g = new THREE.Group();
    const prof = [v2(0, 0), v2(0.38, 0), v2(0.42, 0.06), v2(0.42, 1.0), v2(0.36, 1.2), v2(0.14, 1.42), v2(0.12, 1.7), v2(0.14, 1.74), v2(0.12, 1.76)];
    const botol = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), kaca({ color: 0xdfe9d4, attenuationColor: new THREE.Color(0x9fb88a), attenuationDistance: 2 }));
    const isi = new THREE.Mesh(new THREE.LatheGeometry([v2(0, 0.03), v2(0.39, 0.03), v2(0.395, 0.95), v2(0.34, 1.12), v2(0, 1.12)], 48),
      new THREE.MeshPhysicalMaterial({ color: 0xc9a227, transmission: 0.75, thickness: 0.8, roughness: 0.05, attenuationColor: new THREE.Color(0x9a7a12), attenuationDistance: 0.6 }));
    const tutup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.22, 24), new THREE.MeshPhysicalMaterial({ color: 0xb08a5a, roughness: 0.8 })); tutup.position.y = 1.84;
    const label = (() => {
      const c = document.createElement("canvas"); c.width = 512; c.height = 256; const x = c.getContext("2d");
      x.fillStyle = "#f5efe4"; x.fillRect(0, 0, 512, 256); x.fillStyle = "#ff6a1a"; x.fillRect(0, 0, 512, 18); x.fillRect(0, 238, 512, 18);
      x.fillStyle = "#14100d"; x.textAlign = "center"; x.font = "800 52px Arial"; x.fillText("BARA LOYANG", 256, 108);
      x.font = "500 28px Arial"; x.fillText("Minyak zaitun · contoh", 256, 160); x.font = "500 22px Arial"; x.fillText("250 ml", 256, 200);
      return keTekstur(c);
    })();
    const lbl = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.45, 48, 1, true, -1.2, 2.4), new THREE.MeshPhysicalMaterial({ map: label, roughness: 0.7, side: THREE.DoubleSide }));
    lbl.position.y = 0.5;
    g.add(isi, botol, tutup, lbl);
    return g;
  },
  sekop() {
    const k = teksturKayu({ terang: [196, 152, 102], gelap: [146, 104, 62], benih: 21, lebar: 512, tinggi: 256, garis: 8, distorsi: 0.6 });
    const kayu = new THREE.MeshPhysicalMaterial({ map: k.warna, roughnessMap: k.kasar, roughness: 0.75 });
    const g = new THREE.Group();
    const papan = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.92, 0.05, 64), kayu); papan.position.y = 0.025;
    const gagang = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.05, 1.5, 3, 0.02), kayu); gagang.position.set(0, 0.025, 1.55);
    const lubang = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.015, 8, 20), new THREE.MeshStandardMaterial({ color: 0x3a2a1a })); lubang.rotation.x = Math.PI / 2; lubang.position.set(0, 0.052, 2.2);
    const tepung = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), new THREE.MeshStandardMaterial({ color: 0xf6f0e4, roughness: 1, transparent: true, opacity: 0.5 }));
    tepung.rotation.x = -Math.PI / 2; tepung.position.y = 0.052;
    g.add(papan, gagang, lubang, tepung);
    g.rotation.y = 0.6;
    return g;
  },
  kotak() {
    const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d");
    x.fillStyle = "#c9a27a"; x.fillRect(0, 0, 512, 512);
    const { fbm } = buatDerau(31); const img = x.getImageData(0, 0, 512, 512);
    for (let y = 0; y < 512; y++) for (let i = 0; i < 512; i++) { const k = (y * 512 + i) * 4, n = (fbm(i / 30, y / 30, 3) - 0.5) * 28 + (Math.random() - 0.5) * 12; img.data[k] += n; img.data[k + 1] += n; img.data[k + 2] += n; }
    x.putImageData(img, 0, 0);
    x.strokeStyle = "#1a0f09"; x.lineWidth = 10; x.beginPath(); x.arc(256, 230, 120, 0, Math.PI * 2); x.stroke();
    x.fillStyle = "#1a0f09"; x.beginPath(); x.moveTo(256, 140); x.bezierCurveTo(300, 200, 330, 230, 330, 270); x.arc(256, 270, 74, 0, Math.PI); x.bezierCurveTo(182, 230, 212, 200, 256, 140); x.fill();
    x.font = "900 54px Arial"; x.textAlign = "center"; x.fillText("BARA LOYANG", 256, 420); x.font = "600 26px Arial"; x.fillText("pizza kayu bakar · contoh", 256, 462);
    const sablon = keTekstur(c);
    const karton = new THREE.MeshPhysicalMaterial({ color: 0xc9a27a, roughness: 0.9 });
    const atasM = new THREE.MeshPhysicalMaterial({ map: sablon, roughness: 0.9 });
    const g = new THREE.Group();
    const dasar = new THREE.Mesh(new THREE.BoxGeometry(2, 0.22, 2), karton); dasar.position.y = 0.11;
    const dalam = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.92), new THREE.MeshPhysicalMaterial({ color: 0xe6d2b4, roughness: 1 })); dalam.rotation.x = -Math.PI / 2; dalam.position.y = 0.225;
    const engsel = new THREE.Group(); engsel.position.set(0, 0.22, -1);
    const tutup = new THREE.Mesh(new THREE.BoxGeometry(2, 0.03, 2), [karton, karton, atasM, karton, karton, karton]); tutup.position.z = 1; tutup.rotation.y = Math.PI;
    engsel.add(tutup); engsel.rotation.x = -1.15;
    const pz = buatPizza({ kecil: true }); aturTahap(pz, { matang: 1 }); pz.grup.scale.setScalar(0.6); pz.grup.position.y = 0.2;
    g.add(dasar, dalam, engsel, pz.grup);
    return g;
  },
  potong() {
    const pz = buatPizza({ kecil: true }); aturTahap(pz, { matang: 1 });
    const g = new THREE.Group();
    const p = pz.potong[6]; pz.grup.remove(p); g.add(p);
    const a = p.userData.sudut;
    p.position.set(-Math.cos(a) * 0.75, 0, Math.sin(a) * 0.75);
    return g;
  },
  pizza() {
    const pz = buatPizza({ kecil: true }); aturTahap(pz, { matang: 1 });
    return pz.grup;
  },
};
