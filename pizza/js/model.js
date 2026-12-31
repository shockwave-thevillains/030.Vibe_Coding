// Model 3D Bara Loyang: pizza 8 potong (adonan, saus, keju, topping) yang bisa
// "dipanggang" (uniform uBake), tungku kayu bakar dengan api shader, bara, dan
// helai keju yang memanjang saat satu potong ditarik. Semua tekstur dibuat dengan kode.
import * as THREE from "three";
import { buatDerau, keTekstur, acak, klem, halus, lerp } from "../../shared/js/dasar.js";

export const R = 1.5;          // jari-jari pizza
export const POTONG = 8;

// ---------- Tekstur ----------
function kanvas(w, h, f) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  f(c.getContext("2d"), w, h);
  return c;
}
function piksel(ctx, w, h, fn) {
  const img = ctx.getImageData(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    const [r, g, b] = fn(x / w, y / h, img.data[i], img.data[i + 1], img.data[i + 2]);
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b;
  }
  ctx.putImageData(img, 0, 0);
}
function bercak(ctx, r, n, warna, rMin, rMaks, w, h, alfa = 1) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = rMin + r() * (rMaks - rMin);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, warna); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalAlpha = alfa * (0.5 + r() * 0.5);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rad, rad * (0.6 + r() * 0.6), r() * 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function teksturPizza(kecil = false) {
  const { fbm } = buatDerau(21);
  const r = acak(42);
  const S = kecil ? 256 : 512;
  // pinggiran (kerak) matang: keemasan dengan bintik gosong "macan tutul"
  const kerak = kanvas(S, S / 2, (ctx, w, h) => {
    ctx.fillStyle = "#c98b4a"; ctx.fillRect(0, 0, w, h);
    piksel(ctx, w, h, (u, v, R0, G0, B0) => {
      const n = fbm(u * 18, v * 5, 4) - 0.5, atas = Math.sin(v * Math.PI * 2) * 0.5 + 0.5;
      const k = 1 + n * 0.5 - atas * 0.18;
      return [R0 * k, G0 * k * 0.97, B0 * k * 0.9];
    });
    bercak(ctx, r, kecil ? 70 : 160, "rgba(40,22,12,0.95)", 2, 7, w, h);
    bercak(ctx, r, 30, "rgba(250,236,210,0.5)", 3, 10, w, h, 0.6);
  });
  // keju matang: kuning keemasan, gelembung kecokelatan
  const keju = kanvas(S, S, (ctx, w, h) => {
    ctx.fillStyle = "#f1cf72"; ctx.fillRect(0, 0, w, h);
    piksel(ctx, w, h, (u, v, R0, G0, B0) => {
      const n = fbm(u * 9, v * 9, 5) - 0.5;
      return [R0 + n * 40, G0 + n * 50, B0 + n * 60];
    });
    bercak(ctx, r, kecil ? 70 : 160, "rgba(172,98,36,0.9)", S / 120, S / 36, w, h, 0.85);
    bercak(ctx, r, 90, "rgba(120,60,20,0.8)", S / 300, S / 110, w, h);
    bercak(ctx, r, 40, "rgba(255,240,190,0.9)", S / 60, S / 20, w, h, 0.5);
  });
  // saus tomat dengan serpih oregano
  const saus = kanvas(S, S, (ctx, w, h) => {
    ctx.fillStyle = "#b5261a"; ctx.fillRect(0, 0, w, h);
    piksel(ctx, w, h, (u, v, R0, G0, B0) => { const n = fbm(u * 14, v * 14, 4) - 0.5; return [R0 + n * 70, G0 + n * 20, B0 + n * 12]; });
    bercak(ctx, r, 260, "rgba(40,52,20,0.9)", 1, 2.6, w, h);
  });
  // peperoni matang: merah gelap, bintik lemak
  const peperoni = kanvas(128, 128, (ctx, w, h) => {
    ctx.fillStyle = "#8f2218"; ctx.fillRect(0, 0, w, h);
    bercak(ctx, r, 40, "rgba(225,140,110,0.9)", 2, 5, w, h);
    const g = ctx.createRadialGradient(64, 64, 40, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(50,10,5,0.85)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
  const t = {
    kerak: keTekstur(kerak, { ulang: true }), keju: keTekstur(keju), saus: keTekstur(saus), peperoni: keTekstur(peperoni),
  };
  return t;
}

// Material yang bisa "matang": warna mentah -> peta matang sesuai uBake.
export function bahanPanggang(U, mentah, peta, opsi = {}) {
  const m = new THREE.MeshPhysicalMaterial({ map: peta, ...opsi });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBake = U.uBake;
    sh.uniforms.uMentah = { value: new THREE.Color(mentah) };
    sh.fragmentShader = "uniform float uBake; uniform vec3 uMentah;\n" + sh.fragmentShader.replace(
      "#include <map_fragment>",
      `#ifdef USE_MAP
        vec4 texelColor = texture2D( map, vMapUv );
        diffuseColor *= mix( vec4( uMentah, 1.0 ), texelColor, uBake );
      #endif`);
  };
  return m;
}

// ---------- Geometri ----------
// Ring (cakram berlubang kecil) yang dipotong sektor, dengan permukaan bergelombang.
function sektorDatar(r, ts, tl, amp, benih, seg = 18, ring = 10) {
  const { fbm } = buatDerau(benih);
  const geo = new THREE.RingGeometry(0.0001, r, seg, ring, 0, tl);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const d = Math.hypot(x, y) / r;
    p.setZ(i, (fbm(x * 3 + 5, y * 3 + 5, 4) - 0.35) * amp * (1 - d * d * 0.6));
  }
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}
// Catatan sudut: RingGeometry/TorusGeometry setelah rotateX(-90°) menaruh sudut u pada
// arah (cos u, -sin u) di bidang XZ, dan rotateY(ts) menggeser u menjadi u + ts.
// CylinderGeometry memakai theta = u + 90°, jadi thetaStart = 90°.

function kerakBusur(ts, tl, benih) {
  const { fbm } = buatDerau(benih);
  const geo = new THREE.TorusGeometry(R * 0.94, 0.12, 14, 28, tl);
  const p = geo.attributes.position;
  const pusat = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.y, v.x);
    pusat.set(Math.cos(a) * R * 0.94, Math.sin(a) * R * 0.94, 0);
    v.sub(pusat);
    const k = 1 + (fbm((a + ts) * 2.5, v.z * 3 + 3, 3) - 0.5) * 0.4;
    v.multiplyScalar(k).add(pusat);
    p.setXYZ(i, v.x, v.y, v.z * 0.72);
  }
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

// Satu potong pizza (grup berporos di pusat pizza)
function sektor(i, B, kecil) {
  const tl = (Math.PI * 2) / POTONG, ts = i * tl;
  const g = new THREE.Group();
  const putar = (geo) => { geo.rotateY(ts); return geo; };

  const dasar = new THREE.Mesh(putar(new THREE.CylinderGeometry(R * 0.95, R * 0.92, 0.07, 10, 1, false, Math.PI / 2, tl)), B.adonan);
  dasar.position.y = 0.035;
  const kerak = new THREE.Mesh(putar(kerakBusur(ts, tl, 3 + i)), B.kerak);
  kerak.position.y = 0.075;
  const saus = new THREE.Mesh(putar(sektorDatar(R * 0.86, 0, tl, 0.02, 9 + i, kecil ? 10 : 18, kecil ? 5 : 10)), B.saus);
  saus.position.y = 0.074;
  const keju = new THREE.Mesh(putar(sektorDatar(R * 0.84, 0, tl, 0.06, 30, kecil ? 10 : 20, kecil ? 6 : 12)), B.keju);
  keju.position.y = 0.092;
  [dasar, kerak, saus, keju].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
  g.add(dasar, kerak, saus, keju);
  g.userData = { saus, keju, kerak, dasar, sudut: ts + tl / 2 };
  return g;
}

// ---------- Topping ----------
function geoPeperoni() {
  const prof = [[0, 0.02], [0.12, 0.012], [0.135, 0.0], [0.14, 0.016], [0.128, 0.028], [0, 0.036]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(prof, 28);
}
function geoDaun() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.14); s.bezierCurveTo(0.09, -0.08, 0.08, 0.07, 0, 0.15); s.bezierCurveTo(-0.08, 0.07, -0.09, -0.08, 0, -0.14);
  const geo = new THREE.ShapeGeometry(s, 10);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, x * x * 2.2 - y * y * 0.4); }
  geo.rotateX(-Math.PI / 2); geo.computeVertexNormals();
  return geo;
}
function geoJamur() {
  const s = new THREE.Shape();
  s.moveTo(-0.04, -0.1); s.lineTo(0.04, -0.1); s.lineTo(0.035, 0.0);
  s.bezierCurveTo(0.14, 0.0, 0.15, 0.12, 0.0, 0.12); s.bezierCurveTo(-0.15, 0.12, -0.14, 0.0, -0.035, 0.0); s.lineTo(-0.04, -0.1);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 10 });
  geo.rotateX(-Math.PI / 2); geo.computeVertexNormals();
  return geo;
}

export function buatPizza({ kecil = false } = {}) {
  const U = { uBake: { value: 0 } };
  const T = teksturPizza(kecil);
  const B = {
    adonan: bahanPanggang(U, 0xead9b8, T.kerak, { roughness: 0.85 }),
    kerak: bahanPanggang(U, 0xecdcbc, T.kerak, { roughness: 0.78, sheen: 0.3, sheenColor: new THREE.Color(0xfff0d0) }),
    saus: new THREE.MeshPhysicalMaterial({ map: T.saus, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
    keju: bahanPanggang(U, 0xf2e0a6, T.keju, { roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4, transparent: true, opacity: 1, sheen: 0.4, sheenColor: new THREE.Color(0xfff5d8) }),
    peperoni: bahanPanggang(U, 0xc0392b, T.peperoni, { roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    daun: new THREE.MeshPhysicalMaterial({ color: 0x2f6b2a, roughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color(0x8fd07a), side: THREE.DoubleSide }),
    jamur: new THREE.MeshPhysicalMaterial({ color: 0xb89a72, roughness: 0.55, sheen: 0.3, sheenColor: new THREE.Color(0xe8d4b0) }),
    zaitun: new THREE.MeshPhysicalMaterial({ color: 0x17130f, roughness: 0.18, clearcoat: 1 }),
  };
  const grup = new THREE.Group();
  // bola adonan di awal, lalu dibentangkan
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.5, 48, 32), bahanPanggang(U, 0xecdcbc, T.kerak, { roughness: 0.7, sheen: 0.5, sheenColor: new THREE.Color(0xfff6e6) }));
  bola.castShadow = true;
  const potong = [];
  for (let i = 0; i < POTONG; i++) { const s = sektor(i, B, kecil); potong.push(s); grup.add(s); }

  // topping dibagi ke potong sesuai sudutnya
  const r = acak(7);
  const topping = [];
  const geo = { peperoni: geoPeperoni(), daun: geoDaun(), jamur: geoJamur(), zaitun: new THREE.TorusGeometry(0.045, 0.022, 10, 18).rotateX(Math.PI / 2) };
  const jumlah = { peperoni: kecil ? 12 : 18, jamur: kecil ? 6 : 10, zaitun: kecil ? 8 : 12, daun: kecil ? 6 : 9 };
  let urut = 0;
  for (const [jenis, n] of Object.entries(jumlah)) {
    for (let k = 0; k < n; k++) {
      // sebaran merata dengan sedikit acak (spiral emas)
      const idx = k + 0.5, a = idx * 2.399963 + r() * 0.4 + (jenis.length * 1.3);
      const d = Math.sqrt(idx / n) * R * 0.72 + (r() - 0.5) * 0.08;
      const x = Math.cos(a) * d, z = -Math.sin(a) * d;
      let sudut = Math.atan2(-z, x); if (sudut < 0) sudut += Math.PI * 2;
      const i = Math.min(POTONG - 1, Math.floor(sudut / ((Math.PI * 2) / POTONG)));
      const m = new THREE.Mesh(geo[jenis], B[jenis]);
      m.castShadow = true; m.receiveShadow = true;
      m.rotation.y = r() * Math.PI * 2;
      if (jenis === "daun") m.rotation.x = (r() - 0.5) * 0.3;
      const yAkhir = 0.13 + (jenis === "daun" ? 0.03 : 0) + r() * 0.008;
      m.position.set(x, yAkhir, z);
      m.userData = { yAkhir, tunda: (urut++ % 24) / 24, jenis };
      potong[i].add(m);
      topping.push(m);
    }
  }

  // parutan keju yang jatuh (sebelum meleleh)
  const nParut = kecil ? 140 : 320;
  const parut = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.018, 0.13), new THREE.MeshPhysicalMaterial({ color: 0xf2e0a6, roughness: 0.6, transparent: true }), nParut);
  parut.castShadow = true;
  const dataParut = [];
  for (let k = 0; k < nParut; k++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.82;
    dataParut.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, ry: r() * Math.PI, rx: (r() - 0.5) * 0.6, tunda: r() });
  }
  grup.add(parut);

  const tmp = new THREE.Object3D();
  function aturParut(jatuh, leleh) {
    parut.visible = jatuh > 0 && leleh < 1;
    parut.material.opacity = 1 - leleh;
    for (let k = 0; k < nParut; k++) {
      const d = dataParut[k];
      const t = halus(d.tunda * 0.6, d.tunda * 0.6 + 0.4, jatuh);
      tmp.position.set(d.x, lerp(2.6, 0.11, t), d.z);
      tmp.rotation.set(d.rx * (1 - leleh), d.ry + (1 - t) * 3, 0);
      tmp.scale.set(1 + leleh * 2.5, Math.max(0.15, 1 - leleh), 1 + leleh * 0.4);
      tmp.updateMatrix();
      parut.setMatrixAt(k, tmp.matrix);
    }
    parut.instanceMatrix.needsUpdate = true;
  }

  return { grup, potong, topping, aturParut, U, B, bola };
}

// Atur tahap pizza 0..1 per lapisan (dipakai hero dan halaman awal)
export function aturTahap(pz, { bentang = 1, saus = 1, jatuhKeju = 1, leleh = 1, topping = 1, matang = 0 }) {
  // bola adonan memipih, lalu cakram pizza melebar
  const tb = klem(bentang / 0.55), tp = klem((bentang - 0.4) / 0.6);
  pz.bola.visible = bentang < 0.6;
  pz.bola.scale.set(lerp(1, 1.5, tb), lerp(1, 0.22, tb), lerp(1, 1.5, tb));
  pz.bola.position.y = lerp(0.5, 0.1, tb);
  pz.potong.forEach((p) => { p.visible = bentang > 0.4; });
  const sx = lerp(0.6, 1, tp);
  pz.grup.scale.set(sx, 1, sx);
  pz.grup.rotation.y = (1 - tp) * 1.2;
  const sk = Math.max(0.001, saus);
  pz.potong.forEach((p) => {
    p.userData.saus.visible = saus > 0.001;
    p.userData.saus.scale.set(sk, 1, sk);
    p.userData.saus.rotation.y = (1 - saus) * 2.5;
    p.userData.keju.visible = leleh > 0.001;
    p.userData.keju.scale.set(lerp(0.85, 1, leleh), lerp(2.5, 1, leleh), lerp(0.85, 1, leleh));
  });
  pz.B.keju.opacity = leleh;
  pz.B.keju.transparent = leleh < 0.999;
  pz.B.keju.depthWrite = leleh > 0.5;
  pz.aturParut(jatuhKeju, leleh);
  pz.topping.forEach((m) => {
    const d = m.userData;
    const t = klem((topping - d.tunda * 0.55) / 0.45);
    const e = t < 1 ? 1 - Math.pow(1 - t, 3) : 1;
    const pantul = t > 0.7 && t < 1 ? Math.sin((t - 0.7) / 0.3 * Math.PI) * 0.04 : 0;
    m.visible = t > 0;
    m.position.y = lerp(2.4, d.yAkhir, e) + pantul;
  });
  pz.U.uBake.value = matang;
}

// ---------- Helai keju saat potong ditarik ----------
export function buatHelai(jumlah = 6) {
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xf0c662, roughness: 0.35, clearcoat: 0.5 });
  const helai = [];
  for (let i = 0; i < jumlah; i++) {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    m.castShadow = true;
    helai.push(m);
  }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
  function perbarui(potong, tarik) {
    const tl = (Math.PI * 2) / POTONG;
    helai.forEach((m, i) => {
      const sisi = potong.userData.sudut + (i % 2 ? tl : -tl) / 2;   // dua sisi lurus potong
      const rr = R * (0.25 + 0.6 * ((Math.floor(i / 2) + 0.5) / (jumlah / 2)));
      // titik di tepi potong (lokal potong = koordinat pizza) dan titik di pizza
      a.set(Math.cos(sisi) * rr, 0.1, -Math.sin(sisi) * rr);
      b.copy(a);
      potong.localToWorld(a);
      potong.parent.localToWorld(b);
      const jarak = a.distanceTo(b);
      const tebal = 0.024 * klem(1.25 - jarak / 1.4) * (0.7 + 0.3 * Math.sin(i * 7.1));
      m.visible = tarik > 0.02 && tebal > 0.002;
      if (!m.visible) return;
      t1.lerpVectors(a, b, 0.33); t1.y -= jarak * 0.18;
      t2.lerpVectors(a, b, 0.66); t2.y -= jarak * 0.16;
      const kurva = new THREE.CatmullRomCurve3([a.clone(), t1.clone(), t2.clone(), b.clone()]);
      m.geometry.dispose();
      m.geometry = new THREE.TubeGeometry(kurva, 20, tebal, 6, false);
    });
  }
  return { helai, perbarui };
}

// ---------- Tungku kayu bakar ----------
export function buatTungku({ kecil = false } = {}) {
  const grup = new THREE.Group();
  const U = { uWaktu: { value: 0 }, uPanas: { value: 0.6 } };

  // dinding bata dengan mulut melengkung
  const bata = kanvas(512, 512, (ctx, w, h) => {
    ctx.fillStyle = "#1b1310"; ctx.fillRect(0, 0, w, h);
    const r = acak(3);
    const bh = 32, bw = 96;
    for (let y = 0; y < h; y += bh) for (let x = -((y / bh) % 2) * bw / 2; x < w; x += bw) {
      const l = 22 + r() * 26;
      ctx.fillStyle = `rgb(${l + 34},${l + 12},${l})`;
      ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);
    }
    piksel(ctx, w, h, (u, v, R0, G0, B0) => { const k = 0.7 + Math.random() * 0.5; return [R0 * k, G0 * k, B0 * k]; });
  });
  const tBata = keTekstur(bata, { ulang: true }); tBata.repeat.set(3, 2);
  const bentuk = new THREE.Shape();
  bentuk.moveTo(-6, -1); bentuk.lineTo(6, -1); bentuk.lineTo(6, 6); bentuk.lineTo(-6, 6); bentuk.lineTo(-6, -1);
  const lubang = new THREE.Path();
  lubang.moveTo(-1.7, -0.2); lubang.lineTo(-1.7, 0.7); lubang.absarc(0, 0.7, 1.7, Math.PI, 0, true); lubang.lineTo(1.7, -0.2); lubang.lineTo(-1.7, -0.2);
  bentuk.holes.push(lubang);
  const geoDinding = new THREE.ShapeGeometry(bentuk, 24);
  // UV dari posisi supaya bata tidak melar
  const p = geoDinding.attributes.position, uv = geoDinding.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 6, p.getY(i) / 6);
  const dinding = new THREE.Mesh(geoDinding, new THREE.MeshStandardMaterial({ map: tBata, roughness: 0.92, color: 0x9a8a80 }));
  grup.add(dinding);

  // api di dalam tungku (shader)
  const api = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.4), new THREE.ShaderMaterial({
    uniforms: U, transparent: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uWaktu; uniform float uPanas; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.07; a*=0.5; } return s; }
      void main(){
        vec2 uv = vUv;
        float t = uWaktu;
        // bara di dasar, lidah api naik di kiri belakang
        float dasar = smoothstep(0.42, 0.12, uv.y);
        vec2 q = vec2(uv.x * 7.0, uv.y * 3.0 - t * 1.4);
        float f = fbm(q + fbm(q * 1.7 + t * 0.3));
        float lidah = smoothstep(0.95, 0.05, uv.y + (f - 0.5) * 0.9 - (1.0 - abs(uv.x - 0.42) * 3.5) * 0.25);
        float panas = clamp(lidah * (0.55 + f) + dasar * (0.6 + 0.4 * fbm(vec2(uv.x * 30.0, t * 0.6))), 0.0, 1.6) * uPanas;
        vec3 warna = mix(vec3(0.05, 0.015, 0.0), vec3(0.85, 0.22, 0.03), smoothstep(0.05, 0.5, panas));
        warna = mix(warna, vec3(1.0, 0.62, 0.2), smoothstep(0.5, 1.0, panas));
        warna = mix(warna, vec3(1.0, 0.92, 0.7), smoothstep(1.0, 1.5, panas));
        gl_FragColor = vec4(warna * 0.95, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  api.position.set(0, 1.4, -0.9);
  grup.add(api);
  const cahaya = new THREE.PointLight(0xff7a2a, 30, 0, 2);
  cahaya.position.set(0, 1.0, 0.6);
  grup.add(cahaya);

  // bara melayang (Points, aditif)
  const nBara = kecil ? 70 : 180;
  const pos = new Float32Array(nBara * 3), benih = new Float32Array(nBara);
  const r = acak(19);
  for (let i = 0; i < nBara; i++) { pos[i * 3] = (r() - 0.5) * 3.2; pos[i * 3 + 1] = r() * 4; pos[i * 3 + 2] = r() * 2.5; benih[i] = r(); }
  const geoBara = new THREE.BufferGeometry();
  geoBara.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geoBara.setAttribute("benih", new THREE.BufferAttribute(benih, 1));
  const bara = new THREE.Points(geoBara, new THREE.ShaderMaterial({
    uniforms: { ...U, uSkala: { value: kecil ? 34 : 60 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uWaktu; uniform float uSkala; uniform float uPanas; attribute float benih; varying float vA;
      void main(){
        vec3 p = position;
        float hidup = fract(benih + uWaktu * (0.08 + benih * 0.07));
        p.y = hidup * 4.2;
        p.x += sin(uWaktu * (0.6 + benih) + benih * 30.0) * 0.35 * hidup;
        p.z += hidup * 1.6;
        vA = (1.0 - hidup) * smoothstep(0.0, 0.08, hidup) * uPanas;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uSkala * (0.35 + benih * 0.65) / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA;
        gl_FragColor = vec4(vec3(1.0, 0.55, 0.15) * 3.0, a); }`,
  }));
  bara.position.set(0, 0.1, -0.6);
  grup.add(bara);

  return { grup, U, cahaya };
}
