// Halter besar di seksi "Empat langkah": model three.js dengan animasi rakit.
// Saat digulir, piringan yang tadinya terpencar (gambar sketsa berarsir) meluncur
// ke batang satu per satu, lalu bahannya berubah dari sketsa menjadi karet hitam,
// pegangan merah, dan kerah krom. progres 0 = terbongkar, 1 = terpasang.

const lerp = (a, b, t) => a + (b - a) * t;
const klem = (v) => Math.max(0, Math.min(1, v));
const halus = (t) => t * t * (3 - 2 * t);

export function buatHalter(THREE, dpr) {
  const tinta = 0x121212;

  // satu shader untuk semua bagian: campuran gaya sketsa (uPadat=0) dan bahan asli (uPadat=1)
  function bahan(sketsa, padat, kilap) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uSketsa: { value: new THREE.Color(sketsa) },
        uPadat: { value: new THREE.Color(padat) },
        uKilap: { value: kilap },
        uCampur: { value: 0 },
        uTinta: { value: new THREE.Color(tinta) },
        uCahaya: { value: new THREE.Vector3(-0.35, 0.85, 0.55).normalize() },
        uJarak: { value: 4.5 * dpr },
      },
      vertexShader: /* glsl */ `
        varying vec3 vN; varying vec3 vPos;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vPos = mv.xyz;
          vN = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uSketsa; uniform vec3 uPadat; uniform float uKilap; uniform float uCampur;
        uniform vec3 uTinta; uniform vec3 uCahaya; uniform float uJarak;
        varying vec3 vN; varying vec3 vPos;
        void main() {
          vec3 nDatar = normalize(cross(dFdx(vPos), dFdy(vPos)));
          vec3 n = normalize(vN);
          if (!gl_FrontFacing) n = -n;
          vec3 l = normalize((viewMatrix * vec4(uCahaya, 0.0)).xyz);
          vec3 v = normalize(-vPos);
          // gaya sketsa: bidang datar + arsiran di sisi gelap
          float ds = max(dot(nDatar, l), 0.0);
          vec3 cs = uSketsa * mix(0.8, 1.04, smoothstep(0.15, 0.6, ds));
          float g1 = step(0.6, fract((gl_FragCoord.x + gl_FragCoord.y) / uJarak));
          float g2 = step(0.6, fract((gl_FragCoord.x - gl_FragCoord.y) / uJarak));
          if (ds < 0.45) cs = mix(cs, uTinta, g1 * 0.55);
          if (ds < 0.18) cs = mix(cs, uTinta, g2 * 0.45);
          // bahan asli: lambert halus + kilau Blinn + cahaya tepi tipis
          float d = max(dot(n, l), 0.0);
          vec3 h = normalize(l + v);
          float spek = pow(max(dot(n, h), 0.0), mix(18.0, 90.0, uKilap)) * mix(0.25, 1.1, uKilap);
          float tepi = pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.18;
          vec3 cp = uPadat * (0.22 + 0.85 * d) + vec3(spek + tepi);
          gl_FragColor = vec4(mix(cs, cp, uCampur), 1.0);
          #include <colorspace_fragment>
        }`,
    });
  }

  const KARET = [0xece8de, 0x1b1b1b, 0.15];
  const MERAH = [0xb3223f, 0xb3223f, 0.35];
  const KROM = [0xe2ddd1, 0xbdbdbd, 0.95];

  const tintaGaris = () => new THREE.LineBasicMaterial({ color: tinta, transparent: true });
  const kulitBahan = () => new THREE.MeshBasicMaterial({ color: tinta, side: THREE.BackSide, transparent: true });

  // bagian: mesh + garis tepi + siluet, yang memudar saat bahan asli muncul
  function bagian(geo, jenis, sumbuX = true) {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(geo, bahan(...jenis));
    const garis = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), tintaGaris());
    const kulit = new THREE.Mesh(geo, kulitBahan());
    kulit.scale.setScalar(1.03);
    g.add(mesh, garis, kulit);
    if (sumbuX) g.rotation.z = Math.PI / 2;      // sumbu bubut (Y) dijadikan sumbu X
    const luar = new THREE.Group();
    luar.add(g);
    luar.userData = { mesh, garis, kulit };
    return luar;
  }

  function setCampur(b, t) {
    const { mesh, garis, kulit } = b.userData;
    mesh.material.uniforms.uCampur.value = t;
    garis.material.opacity = 1 - t;
    kulit.material.opacity = 1 - t;
    garis.visible = kulit.visible = t < 0.999;
  }

  function piringan(R, T) {
    // profil karet: lubang, hub, bidang cekung, bibir luar membulat
    const p = [
      [0.13, -T * 0.5], [0.3 * R, -T * 0.5], [0.34 * R, -T * 0.36], [0.86 * R, -T * 0.36],
      [0.94 * R, -T * 0.5], [R, -T * 0.42], [R, T * 0.42], [0.94 * R, T * 0.5],
      [0.86 * R, T * 0.36], [0.34 * R, T * 0.36], [0.3 * R, T * 0.5], [0.13, T * 0.5],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const geo = new THREE.LatheGeometry(p, 48);
    geo.computeVertexNormals();
    return geo;
  }

  const akar = new THREE.Group();
  const halter = new THREE.Group();
  akar.add(halter);

  // batang dan pegangan
  const batang = bagian(new THREE.CylinderGeometry(0.11, 0.11, 4.6, 24), KROM);
  halter.add(batang);
  const pegangan = bagian(new THREE.CylinderGeometry(0.16, 0.16, 1.5, 32), MERAH);
  halter.add(pegangan);
  const ulir = [];
  for (const s of [-1, 1]) {
    const u = bagian(new THREE.CylinderGeometry(0.135, 0.135, 0.42, 20, 6), KROM);
    u.position.x = s * 2.15;
    halter.add(u);
    ulir.push(u);
  }

  // per sisi: kerah dalam, empat piringan, kerah luar (mur)
  const urut = [];
  const R = [1.0, 0.93, 0.82, 0.7], T = 0.3;
  for (const s of [-1, 1]) {
    const kd = bagian(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 28), KROM);
    kd.position.x = s * 0.81;
    halter.add(kd);
    let x = 0.88;
    R.forEach((r, i) => {
      const pl = bagian(piringan(r, T), KARET);
      const akhir = s * (x + T / 2);
      x += T + 0.012;
      pl.userData.akhir = akhir;
      pl.userData.awal = s * (2.6 + i * 0.95);                 // terpencar ke arah luar
      pl.userData.putarAwal = s * (0.9 + i * 0.35);
      pl.userData.indeks = i;
      halter.add(pl);
      urut.push(pl);
    });
    const mur = bagian(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 6), KROM);
    mur.userData.akhir = s * (x + 0.09);
    mur.userData.awal = s * 3.2;
    mur.userData.indeks = 4;
    halter.add(mur);
    urut.push(mur);
  }

  // bayangan lembut di lantai
  const kanv = document.createElement("canvas");
  kanv.width = kanv.height = 128;
  const ctx = kanv.getContext("2d");
  const gr = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, "rgba(18,18,18,.55)");
  gr.addColorStop(1, "rgba(18,18,18,0)");
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 128, 128);
  const bayangan = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(kanv), transparent: true, depthWrite: false }));
  bayangan.rotation.x = -Math.PI / 2;
  bayangan.position.y = -1.18;
  akar.add(bayangan);

  const scene = new THREE.Scene();
  scene.add(akar);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  cam.position.set(3.0, 3.1, 10.5);
  cam.lookAt(0, -0.25, 0);

  // p: 0..1 (gulir), waktu: detik (untuk goyang halus)
  function atur(p, waktu, gerak) {
    // batang & pegangan menjadi padat di awal
    setCampur(batang, halus(klem((p - 0.55) / 0.25)));
    ulir.forEach((u) => setCampur(u, halus(klem((p - 0.82) / 0.15))));
    setCampur(pegangan, halus(klem((p - 0.05) / 0.2)));
    halter.children.forEach((b) => {
      if (b.userData.akhir === undefined && b !== batang && b !== pegangan && !ulir.includes(b)) {
        setCampur(b, halus(klem((p - 0.1) / 0.2)));          // kerah dalam
      }
    });
    // piringan meluncur satu per satu dari dalam ke luar, lalu berubah bahan
    urut.forEach((b) => {
      const i = b.userData.indeks;
      const mulai = 0.08 + i * 0.15, lama = 0.3;
      const t = halus(klem((p - mulai) / lama));
      b.position.x = lerp(b.userData.awal, b.userData.akhir, t);
      b.position.y = lerp(0.35 * (i % 2 ? 1 : -1) * (1 - i * 0.1), 0, t);
      b.rotation.y = lerp((b.userData.putarAwal || 0) * 0.5, 0, t);
      setCampur(b, halus(klem((t - 0.75) / 0.25)));
    });
    // kamera mengitari sedikit seiring rakitan
    halter.rotation.y = lerp(-0.62, 0.18, halus(p));
    halter.rotation.z = lerp(0.12, -0.04, halus(p));
    halter.position.y = gerak ? Math.sin(waktu * 1.2) * 0.04 : 0;
    bayangan.material.opacity = lerp(0.55, 1, p);
  }

  return { scene, cam, atur };
}
