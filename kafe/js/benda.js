// Benda 3D kecil Embun Seduh untuk etalase: biji, penggiling, dripper V60, croissant,
// es kopi susu, kantong biji, cangkir, teko. Semua bentuk dan tekstur dari kode.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { teksturKayu, buatDerau, keTekstur } from "../../shared/js/dasar.js";
import { buatCangkir, buatBiji, buatTeko, bahanKeramik, WARNA_KAFE } from "./model.js";

const v2 = (x, y) => new THREE.Vector2(x, y);
const logam = () => new THREE.MeshPhysicalMaterial({ color: 0xc9cbcd, metalness: 1, roughness: 0.26 });
const kaca = (opsi = {}) => new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 0.12, roughness: 0.04, ior: 1.5, transparent: true, side: THREE.DoubleSide, ...opsi });

let _kayu = null;
const bahanKayu = () => {
  if (!_kayu) {
    const k = teksturKayu({ terang: [168, 112, 70], gelap: [92, 56, 32], benih: 8, lebar: 512, tinggi: 256, garis: 12, distorsi: 1.2 });
    _kayu = new THREE.MeshPhysicalMaterial({ map: k.warna, roughnessMap: k.kasar, roughness: 0.7, clearcoat: 0.3 });
  }
  return _kayu;
};

// Lempengan di sepanjang kurva dengan jari-jari berubah (untuk croissant)
function tabungBerubah(kurva, jari, n = 80, m = 28, pipih = 0.75) {
  const pos = [], idx = [];
  const frames = kurva.computeFrenetFrames(n, false);
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = kurva.getPointAt(t), N = frames.normals[i], B = frames.binormals[i], r = jari(t);
    for (let j = 0; j <= m; j++) {
      const a = (j / m) * Math.PI * 2;
      const cx = Math.cos(a), sy = Math.sin(a);
      const k = r * (sy < 0 ? pipih : 1);
      pos.push(p.x + (N.x * cx + B.x * sy) * k, p.y + (N.y * cx + B.y * sy) * k, p.z + (N.z * cx + B.z * sy) * k);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const a = i * (m + 1) + j, b = a + m + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

function labelKanvas(baris, { lebar = 512, tinggi = 512, latar = "#c9a77c", tinta = "#2a1a12" } = {}) {
  const c = document.createElement("canvas"); c.width = lebar; c.height = tinggi;
  const ctx = c.getContext("2d");
  ctx.fillStyle = latar; ctx.fillRect(0, 0, lebar, tinggi);
  const { fbm } = buatDerau(13);
  const img = ctx.getImageData(0, 0, lebar, tinggi);
  for (let y = 0; y < tinggi; y += 1) for (let x = 0; x < lebar; x += 1) {
    const i = (y * lebar + x) * 4, n = (fbm(x / 40, y / 40, 3) - 0.5) * 30 + (Math.random() - 0.5) * 16;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  ctx.fillStyle = tinta; ctx.textAlign = "center";
  baris.forEach(([teks, ukuran, y, gaya]) => { ctx.font = `${gaya || "600"} ${ukuran}px Georgia, serif`; ctx.fillText(teks, lebar / 2, y); });
  return keTekstur(c);
}

export const bendaKafe = {
  biji() {
    const g = new THREE.Group();
    const b = buatBiji(11, (i) => { const a = i * 2.4, d = i ? 0.06 + Math.sqrt(i) * 0.06 : 0; return [Math.cos(a) * d, Math.sin(a) * d]; }, 5);
    g.add(b);
    g.scale.setScalar(2.2);
    return g;
  },
  penggiling() {
    const g = new THREE.Group();
    const badan = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.85, 0.9, 4, 0.06), bahanKayu());
    badan.position.y = 0.425;
    const laci = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.26, 0.04, 3, 0.015), bahanKayu());
    laci.position.set(0, 0.3, 0.46);
    const kenop = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), logam()); kenop.position.set(0, 0.3, 0.5);
    const mangkuk = new THREE.Mesh(new THREE.LatheGeometry([v2(0.12, 0), v2(0.4, 0.02), v2(0.44, 0.18), v2(0.43, 0.2), v2(0.12, 0.04)], 48), logam());
    mangkuk.position.y = 0.85;
    const poros = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 12), logam()); poros.position.y = 1.03;
    const lengan = new THREE.Group();
    const batang = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 10), logam()); batang.rotation.z = Math.PI / 2; batang.position.x = 0.3;
    const siku = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 10), logam()); siku.position.set(0.6, 0.08, 0);
    const pegang = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14), bahanKayu()); pegang.scale.y = 1.5; pegang.position.set(0.6, 0.2, 0);
    lengan.add(batang, siku, pegang); lengan.position.y = 1.2; lengan.rotation.y = -0.6;
    const biji = buatBiji(14, (i) => { const a = i * 2.4, d = Math.sqrt(i) * 0.08; return [Math.cos(a) * d, Math.sin(a) * d]; }, 3);
    biji.position.y = 0.88; biji.scale.setScalar(0.9);
    g.add(badan, laci, kenop, mangkuk, poros, lengan, biji);
    return g;
  },
  v60() {
    const g = new THREE.Group();
    // server kaca dengan kopi
    const server = new THREE.Mesh(new THREE.LatheGeometry([v2(0, 0), v2(0.42, 0), v2(0.46, 0.08), v2(0.47, 0.4), v2(0.4, 0.62), v2(0.34, 0.7), v2(0.37, 0.74)], 64), kaca());
    const kopi = new THREE.Mesh(new THREE.LatheGeometry([v2(0, 0.02), v2(0.42, 0.02), v2(0.45, 0.08), v2(0.455, 0.3), v2(0, 0.3)], 64), new THREE.MeshPhysicalMaterial({ color: 0x3a1c0c, roughness: 0.1, transmission: 0.3, thickness: 0.5, clearcoat: 1 }));
    const pegangan = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 12, 24, Math.PI * 1.2), kaca()); pegangan.position.set(0.5, 0.38, 0); pegangan.rotation.z = -Math.PI * 0.6;
    // dripper keramik
    const dripper = new THREE.Mesh(new THREE.LatheGeometry([v2(0.1, 0.0), v2(0.12, 0.0), v2(0.6, 0.62), v2(0.63, 0.66), v2(0.58, 0.66), v2(0.08, 0.05)], 64), bahanKeramik(0xf4f0ea));
    dripper.position.y = 0.76;
    const alas = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.04, 48), bahanKeramik(0xf4f0ea)); alas.position.y = 0.76;
    const kertas = new THREE.Mesh(new THREE.LatheGeometry([v2(0.02, 0.06), v2(0.55, 0.64), v2(0.6, 0.72)], 48), new THREE.MeshStandardMaterial({ color: 0xf3ece0, roughness: 0.95, side: THREE.DoubleSide }));
    kertas.position.y = 0.76;
    const ampas = new THREE.Mesh(new THREE.CircleGeometry(0.42, 48), new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: 1 }));
    ampas.rotation.x = -Math.PI / 2; ampas.position.y = 1.2;
    g.add(server, kopi, pegangan, dripper, alas, kertas, ampas);
    return g;
  },
  croissant() {
    const kurva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.9, 0.05, 0.35), new THREE.Vector3(-0.55, 0.22, -0.1), new THREE.Vector3(0, 0.3, -0.3),
      new THREE.Vector3(0.55, 0.22, -0.1), new THREE.Vector3(0.9, 0.05, 0.35),
    ]);
    const jari = (t) => { const dasar = Math.pow(Math.sin(Math.PI * t), 0.75) * 0.36 + 0.03; const ruas = 1 + 0.12 * Math.pow(Math.abs(Math.sin(t * Math.PI * 7)), 0.6); return dasar * ruas; };
    const geo = tabungBerubah(kurva, jari, 120, 36, 0.6);
    // warna: keemasan, lebih gelap di punggung
    const { fbm } = buatDerau(6);
    const p = geo.attributes.position, warna = [];
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), n = fbm(p.getX(i) * 4, p.getZ(i) * 4, 3);
      const k = Math.min(1, Math.max(0, (y - 0.05) / 0.5)) * 0.7 + n * 0.3;
      const c = new THREE.Color(0xe3a85a).lerp(new THREE.Color(0x8a4a1c), k);
      warna.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(warna, 3));
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color(0xffd08a) }));
    const g = new THREE.Group(); g.add(m);
    return g;
  },
  eskopi() {
    const g = new THREE.Group();
    const gelas = new THREE.Mesh(new THREE.LatheGeometry([v2(0, 0), v2(0.34, 0), v2(0.36, 0.04), v2(0.42, 1.3), v2(0.4, 1.3), v2(0.34, 0.08), v2(0, 0.08)], 64), kaca({ thickness: 0.05 }));
    const lapis = (r0, r1, y0, y1, warna, rough = 0.2) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, 48), new THREE.MeshPhysicalMaterial({ color: warna, roughness: rough, transmission: 0.15, thickness: 0.4 }));
      m.position.y = (y0 + y1) / 2; return m;
    };
    const rAt = (y) => 0.34 + (0.4 - 0.34) * (y - 0.08) / 1.22 - 0.012;
    g.add(gelas, lapis(rAt(0.08), rAt(0.28), 0.08, 0.28, 0x4b2410), lapis(rAt(0.28), rAt(0.78), 0.28, 0.78, 0xe9d6b8, 0.35), lapis(rAt(0.78), rAt(1.0), 0.78, 1.0, 0x8a5434));
    const es = new THREE.MeshPhysicalMaterial({ color: 0xf2f6f8, transmission: 0.9, roughness: 0.12, thickness: 0.2, ior: 1.31 });
    [[0.08, 1.02, 0.05, 0.4], [-0.12, 0.98, -0.06, 1.1], [0.02, 0.9, 0.12, 2.2], [-0.05, 1.1, -0.14, 0.7]].forEach(([x, y, z, r]) => {
      const c = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.2, 0.2, 2, 0.04), es); c.position.set(x, y, z); c.rotation.set(r, r * 1.3, r * 0.4); g.add(c);
    });
    const sedotan = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 16, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x8e9b7f, roughness: 0.4, side: THREE.DoubleSide }));
    sedotan.position.set(0.12, 1.1, 0.05); sedotan.rotation.z = -0.22;
    g.add(sedotan);
    return g;
  },
  kantong() {
    const g = new THREE.Group();
    const peta = labelKanvas([["EMBUN", 64, 170, "700"], ["SEDUH", 64, 240, "italic 400"], ["Biji rumah", 30, 330], ["Pangalengan · 200 g", 26, 372], ["contoh label", 20, 460]]);
    const kertas = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: peta, roughness: 0.85, sheen: 0.3 });
    const polos = new THREE.MeshPhysicalMaterial({ color: 0xc9a77c, roughness: 0.85 });
    const badan = new THREE.Mesh(new RoundedBoxGeometry(0.85, 1.25, 0.42, 5, 0.12), [polos, polos, polos, polos, kertas, polos]);
    badan.position.y = 0.62;
    // lipatan atas
    const lipat = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.12, 0.2, 3, 0.04), polos); lipat.position.y = 1.3;
    const klip = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.05, 0.22, 2, 0.02), new THREE.MeshPhysicalMaterial({ color: 0x5f6b52, roughness: 0.5 })); klip.position.y = 1.36;
    g.add(badan, lipat, klip);
    return g;
  },
  cangkir() {
    const c = buatCangkir({ ukuranLatte: 256, denganUap: false });
    c.latte.gambar(1); c.aturLevel(0.705);
    return c.grup;
  },
  teko() {
    const t = buatTeko();
    t.children[0].position.set(0, 0, 0);
    return t;
  },
};

// ikon cadangan (dipakai di HTML sebagai <use href="#ik-...">), tidak perlu di sini
export { WARNA_KAFE };
