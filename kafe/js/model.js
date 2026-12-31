// Model 3D Embun Seduh: cangkir keramik, tatakan, sendok, biji kopi, teko susu,
// uap, dan gambar latte yang "dituang" bertahap. Dipakai hero kafe dan halaman awal.
// Semua bentuk dan tekstur dibuat dengan kode (tanpa model/foto pihak ketiga).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { buatDerau, keTekstur, klem, halus } from "../../shared/js/dasar.js";

export const WARNA_KAFE = {
  glasir: 0x8e9b7f,   // hijau sage
  krim: 0xf1e8da,
  espresso: 0x1c120d,
  biji: 0x3b2217,
};

const v2 = (x, y) => new THREE.Vector2(x, y);

// Lathe dengan warna per titik profil (luar dan dalam beda warna).
function latheBerwarna(titik, segmen, warnaTitik) {
  const geo = new THREE.LatheGeometry(titik.map(([x, y]) => v2(x, y)), segmen);
  const n = titik.length, warna = [];
  for (let i = 0; i <= segmen; i++) for (let j = 0; j < n; j++) {
    const c = new THREE.Color(warnaTitik(j));
    warna.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(warna, 3));
  return geo;
}

// Bump halus untuk glasir keramik (bintik dan gelombang kecil).
let _bumpGlasir = null;
function bumpGlasir() {
  if (_bumpGlasir) return _bumpGlasir;
  const { fbm } = buatDerau(11);
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const ctx = c.getContext("2d"); const img = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const g = 128 + (fbm(x / 22, y / 22, 3) - 0.5) * 60 + (Math.random() < 0.004 ? -70 : 0);
    img.data.set([g, g, g, 255], (y * 256 + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  _bumpGlasir = keTekstur(c, { warna: false, ulang: true });
  _bumpGlasir.repeat.set(6, 3);
  return _bumpGlasir;
}

export function bahanKeramik(warna = 0xffffff, opsi = {}) {
  return new THREE.MeshPhysicalMaterial({
    color: warna, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08,
    bumpMap: bumpGlasir(), bumpScale: 0.35, side: THREE.DoubleSide, ...opsi,
  });
}

// ---------- Gambar latte (kanvas) ----------
// p 0..1: 0 = espresso polos, lalu busa putih tumbuh, garis daun rosetta, hati, tarikan tengah.
export function buatLatte(ukuran = 512) {
  const c = document.createElement("canvas"); c.width = c.height = ukuran;
  const ctx = c.getContext("2d");
  const s = ukuran / 512;
  // dasar crema sekali saja
  const dasar = document.createElement("canvas"); dasar.width = dasar.height = ukuran;
  const d = dasar.getContext("2d");
  const g = d.createRadialGradient(256 * s, 256 * s, 10 * s, 256 * s, 256 * s, 256 * s);
  g.addColorStop(0, "#a8754a"); g.addColorStop(0.55, "#8a5734"); g.addColorStop(0.86, "#6a3d22"); g.addColorStop(1, "#3c2213");
  d.fillStyle = g; d.fillRect(0, 0, ukuran, ukuran);
  const { fbm } = buatDerau(5);
  const img = d.getImageData(0, 0, ukuran, ukuran);
  for (let y = 0; y < ukuran; y++) for (let x = 0; x < ukuran; x++) {
    const i = (y * ukuran + x) * 4;
    const n = (fbm(x / (18 * s), y / (18 * s), 4) - 0.5) * 46 + (Math.random() - 0.5) * 10;
    img.data[i] += n; img.data[i + 1] += n * 0.8; img.data[i + 2] += n * 0.6;
  }
  d.putImageData(img, 0, 0);

  const tekstur = keTekstur(c);
  const BUSA = "#f6eee2";
  const CREMA = "rgba(133,86,52,0.96)";

  function gambar(p) {
    ctx.save();
    ctx.drawImage(dasar, 0, 0);
    ctx.scale(s, s);
    const tA = halus(0.0, 0.35, p);           // busa dasar tumbuh
    const tB = klem((p - 0.35) / 0.45);        // garis daun
    const tC = halus(0.8, 1.0, p);             // hati + tarikan
    const ATAS = 214, BAWAH = 446;
    const lebarDi = (y) => 152 * Math.pow(Math.max(0, Math.sin(Math.PI * (BAWAH - y) / (BAWAH - ATAS))), 0.7);
    if (tA > 0) {
      // badan rosetta: tetes terbalik, tumbuh dari tengah
      ctx.save();
      ctx.translate(256, 330); ctx.scale(0.25 + 0.75 * tA, 0.2 + 0.8 * tA); ctx.translate(-256, -330);
      ctx.shadowColor = BUSA; ctx.shadowBlur = 12; ctx.fillStyle = BUSA;
      ctx.beginPath();
      ctx.moveTo(256, BAWAH);
      ctx.bezierCurveTo(128, BAWAH, 96, 352, 140, 292);
      ctx.bezierCurveTo(176, 244, 226, ATAS + 4, 256, ATAS);
      ctx.bezierCurveTo(286, ATAS + 4, 336, 244, 372, 292);
      ctx.bezierCurveTo(416, 352, 384, BAWAH, 256, BAWAH);
      ctx.fill();
      ctx.restore();
    }
    if (tB > 0) {
      ctx.fillStyle = CREMA; ctx.shadowColor = CREMA; ctx.shadowBlur = 2.5;
      const n = 9, tampak = tB * n;
      for (let k = 0; k < n; k++) {
        const t = klem(tampak - k);
        if (t <= 0) break;
        const y = BAWAH - 26 - k * 23, w = (lebarDi(y - 18) + 6) * (0.35 + 0.65 * t), tebal = 6.5 - k * 0.3, angkat = 20 + k * 0.8;
        // sabit: tebal di tengah, lancip di ujung
        ctx.beginPath();
        ctx.moveTo(256 - w, y - angkat);
        ctx.quadraticCurveTo(256, y + 12, 256 + w, y - angkat);
        ctx.quadraticCurveTo(256, y + 12 - tebal * 2, 256 - w, y - angkat);
        ctx.fill();
      }
      // hati kecil di ujung atas, terpisah dari badan
      const r = 34 * halus(0.55, 1, tB);
      if (r > 1) {
        ctx.shadowColor = BUSA; ctx.shadowBlur = 10; ctx.fillStyle = BUSA;
        ctx.beginPath(); ctx.ellipse(256, 182, r * 1.1, r, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (tC > 0) {
      // tarikan tengah: garis crema yang mengecil, membelah hati dan daun
      ctx.shadowColor = CREMA; ctx.shadowBlur = 2; ctx.fillStyle = CREMA;
      const ujung = 140 + (BAWAH + 4 - 140) * tC;
      ctx.beginPath();
      ctx.moveTo(252, 140); ctx.lineTo(260, 140); ctx.lineTo(257.2, ujung); ctx.lineTo(254.8, ujung); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(238, 140); ctx.quadraticCurveTo(256, 168 + 6 * tC, 274, 140); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    tekstur.needsUpdate = true;
  }
  gambar(0);
  return { tekstur, gambar };
}

// ---------- Uap ----------
export function buatUap(jumlah = 5) {
  const grup = new THREE.Group();
  const uniform = { uWaktu: { value: 0 }, uKuat: { value: 0.8 } };
  const geo = new THREE.PlaneGeometry(0.9, 1.9, 1, 1);
  geo.translate(0, 0.95, 0);
  for (let i = 0; i < jumlah; i++) {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { ...uniform, uBenih: { value: i * 3.17 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uWaktu; uniform float uKuat; uniform float uBenih; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
          return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
        void main(){
          vec2 uv = vUv;
          float t = uWaktu * 0.22 + uBenih;
          float lengkung = (fbm(vec2(uv.y*1.6 - t*0.9, uBenih)) - 0.5) * 0.55 * uv.y;
          float x = (uv.x - 0.5 - lengkung) * 2.0;
          float lebar = mix(0.18, 0.75, uv.y);
          float pita = exp(-x*x/(lebar*lebar));
          float d = fbm(vec2(x*2.2 + uBenih, uv.y*3.2 - t*2.0));
          float wisp = smoothstep(0.42, 0.85, d * pita + pita*0.25);
          float pudar = smoothstep(0.0, 0.18, uv.y) * (1.0 - smoothstep(0.45, 1.0, uv.y));
          float a = wisp * pudar * 0.32 * uKuat;
          gl_FragColor = vec4(vec3(0.97, 0.95, 0.92), a);
        }`,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set((i - (jumlah - 1) / 2) * 0.08, 0, (i % 2 ? 0.05 : -0.05));
    m.renderOrder = 10 + i;
    grup.add(m);
  }
  grup.userData.uniform = uniform;
  // hadapkan ke kamera hanya di sumbu Y
  grup.userData.hadap = (kamera) => {
    const sudut = Math.atan2(kamera.position.x - grup.position.x, kamera.position.z - grup.position.z);
    grup.children.forEach((m, i) => { m.rotation.y = sudut + (i - 2) * 0.12; });
  };
  return grup;
}

// ---------- Cangkir + tatakan + sendok ----------
// Mengembalikan { grup, permukaan (mesh kopi), aturLevel(y), latte, uap }
export function buatCangkir({ ukuranLatte = 512, denganUap = true } = {}) {
  const grup = new THREE.Group();

  const profil = [
    [0.0, 0.045], [0.25, 0.045], [0.27, 0.0], [0.33, 0.0], [0.345, 0.03],
    [0.40, 0.08], [0.50, 0.18], [0.58, 0.32], [0.63, 0.47], [0.655, 0.61], [0.666, 0.72], [0.67, 0.765],
    [0.664, 0.785], [0.65, 0.787], [0.641, 0.772],
    [0.636, 0.70], [0.612, 0.56], [0.556, 0.40], [0.466, 0.26], [0.35, 0.155], [0.19, 0.105], [0.0, 0.098],
  ];
  const tepi = 13; // indeks titik terakhir yang masih "luar"
  const luar = new THREE.Color(WARNA_KAFE.glasir), dalam = new THREE.Color(WARNA_KAFE.krim);
  const geoCangkir = latheBerwarna(profil, 96, (j) => (j <= 2 ? 0xc9b9a3 : j <= tepi ? luar : dalam));
  const cangkir = new THREE.Mesh(geoCangkir, bahanKeramik(0xffffff, { vertexColors: true }));
  cangkir.castShadow = cangkir.receiveShadow = true;
  cangkir.position.y = 0.075;
  grup.add(cangkir);

  // gagang
  const kurva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.6, 0.66, 0), new THREE.Vector3(0.82, 0.70, 0), new THREE.Vector3(0.93, 0.56, 0),
    new THREE.Vector3(0.86, 0.38, 0), new THREE.Vector3(0.62, 0.27, 0),
  ]);
  const gagang = new THREE.Mesh(new THREE.TubeGeometry(kurva, 48, 0.048, 16, false), bahanKeramik(WARNA_KAFE.glasir));
  gagang.scale.z = 0.8;
  gagang.castShadow = true;
  gagang.position.y = 0.075;
  grup.add(gagang);

  // tatakan
  const profilTatakan = [
    [0.0, 0.014], [0.42, 0.014], [0.44, 0.0], [0.5, 0.0], [0.52, 0.03], [0.62, 0.05], [0.95, 0.09],
    [1.12, 0.15], [1.165, 0.172], [1.15, 0.183], [1.1, 0.168], [0.92, 0.112], [0.62, 0.078], [0.5, 0.074],
    [0.47, 0.062], [0.0, 0.062],
  ];
  const tatakan = new THREE.Mesh(latheBerwarna(profilTatakan, 96, (j) => (j <= 3 ? 0xc9b9a3 : WARNA_KAFE.krim)),
    bahanKeramik(0xffffff, { vertexColors: true }));
  tatakan.castShadow = tatakan.receiveShadow = true;
  grup.add(tatakan);
  cangkir.position.y = 0.062;
  gagang.position.y = 0.062;

  // sendok (logam)
  const logam = new THREE.MeshPhysicalMaterial({ color: 0xd9d6d0, metalness: 1, roughness: 0.17 });
  const sendok = new THREE.Group();
  const batang = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.014, 0.66, 3, 0.006), logam);
  batang.position.z = 0.33;
  const mangkuk = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), logam);
  mangkuk.scale.set(0.11, 0.035, 0.16); mangkuk.position.z = -0.08; mangkuk.position.y = 0.03;
  sendok.add(batang, mangkuk);
  sendok.children.forEach((m) => { m.castShadow = true; });
  sendok.rotation.order = "YXZ";
  sendok.rotation.set(-0.15, 1.05, 0);
  sendok.position.set(Math.sin(1.05) * 0.7, 0.1, Math.cos(1.05) * 0.7);
  grup.add(sendok);

  // permukaan kopi dengan gambar latte
  const latte = buatLatte(ukuranLatte);
  const permukaan = new THREE.Mesh(
    new THREE.CircleGeometry(1, 96),
    new THREE.MeshPhysicalMaterial({ map: latte.tekstur, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, sheen: 0.4, sheenColor: new THREE.Color(0xfff3e4) }),
  );
  permukaan.rotation.x = -Math.PI / 2;
  permukaan.rotation.z = Math.PI; // ujung rosetta mengarah ke gagang
  permukaan.receiveShadow = true;
  grup.add(permukaan);

  // jari-jari dalam cangkir pada tinggi y (interpolasi dari profil dalam)
  const dalamProfil = profil.slice(tepi + 1).reverse(); // dari bawah ke atas
  const jariDalam = (y) => {
    for (let i = 0; i < dalamProfil.length - 1; i++) {
      const [x0, y0] = dalamProfil[i], [x1, y1] = dalamProfil[i + 1];
      if (y >= y0 && y <= y1) return x0 + (x1 - x0) * ((y - y0) / (y1 - y0));
    }
    return dalamProfil[dalamProfil.length - 1][0];
  };
  const aturLevel = (y) => {
    const r = jariDalam(y) - 0.004;
    permukaan.position.y = cangkir.position.y + y;
    permukaan.scale.set(r, r, 1);
  };
  aturLevel(0.7);

  let uap = null;
  if (denganUap) {
    uap = buatUap(5);
    uap.position.y = cangkir.position.y + 0.72;
    grup.add(uap);
  }
  return { grup, permukaan, aturLevel, latte, uap, tinggiBibir: cangkir.position.y + 0.787 };
}

// ---------- Biji kopi (InstancedMesh) ----------
export function geoBiji() {
  const geo = new THREE.SphereGeometry(1, 28, 18);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > 0) y *= 0.5;                                  // sisi datar
    const lekuk = Math.exp(-(x * x) / 0.012) * 0.32;      // alur tengah
    if (y > -0.2) y -= lekuk * (y > 0 ? 1 : 0.4) * Math.abs(z) ** 0.25;
    p.setXYZ(i, x * 0.07, y * 0.055, z * 0.1);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buatBiji(jumlah, sebar, benih = 9) {
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35 });
  const inst = new THREE.InstancedMesh(geoBiji(), mat, jumlah);
  inst.castShadow = inst.receiveShadow = true;
  let s = benih;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), sk = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < jumlah; i++) {
    const [x, z] = sebar(i, r);
    const terbalik = r() < 0.45;
    e.set(terbalik ? Math.PI : 0, r() * Math.PI * 2, (r() - 0.5) * 0.3);
    q.setFromEuler(e);
    pos.set(x, 0.03, z);
    const k = 0.85 + r() * 0.3;
    sk.set(k, k, k);
    m.compose(pos, q, sk);
    inst.setMatrixAt(i, m);
    c.setHSL(0.055 + r() * 0.02, 0.45 + r() * 0.15, 0.1 + r() * 0.07);
    inst.setColorAt(i, c);
  }
  return inst;
}

// ---------- Teko susu (pitcher) logam ----------
export function buatTeko() {
  const logam = new THREE.MeshPhysicalMaterial({ color: 0xd2d5d8, metalness: 1, roughness: 0.24, side: THREE.DoubleSide });
  const profil = [[0, 0], [0.33, 0], [0.35, 0.02], [0.36, 0.3], [0.35, 0.62], [0.32, 0.82], [0.31, 0.9], [0.325, 0.93], [0.3, 0.93], [0.29, 0.88]]
    .map(([x, y]) => v2(x, y));
  const badan = new THREE.Mesh(new THREE.LatheGeometry(profil, 64), logam);
  // corong kecil
  const corong = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 24, 1, true), logam);
  corong.rotation.z = Math.PI / 2 + 0.5; corong.position.set(-0.36, 0.88, 0);
  const kurva = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.33, 0.8, 0), new THREE.Vector3(0.56, 0.76, 0), new THREE.Vector3(0.6, 0.45, 0), new THREE.Vector3(0.35, 0.22, 0),
  ]);
  const gagang = new THREE.Mesh(new THREE.TubeGeometry(kurva, 32, 0.035, 10, false), logam);
  const isi = new THREE.Group();
  isi.add(badan, corong, gagang);
  isi.children.forEach((m) => { m.castShadow = true; });
  // poros di ujung corong supaya memiring dengan wajar
  isi.position.set(0.42, -0.9, 0);
  const grup = new THREE.Group();
  grup.add(isi);
  return grup;
}

export function buatAliranSusu() {
  const geo = new THREE.CylinderGeometry(0.014, 0.022, 1, 16, 1, true);
  geo.translate(0, -0.5, 0); // pangkal di atas
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0xfbf6ee, roughness: 0.25, clearcoat: 0.6, sheen: 0.5, sheenColor: new THREE.Color(0xffffff) }));
  return m;
}
