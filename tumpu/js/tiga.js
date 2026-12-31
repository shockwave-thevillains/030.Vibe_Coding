// TUMPU: benda 3D langsung dengan three.js (0.172.0, disalin ke js/vendor/three).
//
// Cara kerja singkat:
// - Satu WebGLRenderer bersama di satu kanvas tetap (position: fixed) di belakang
//   navigasi. Tiap kotak [data-3d] digambar di posisinya sendiri dengan scissor,
//   jadi hanya ada satu konteks WebGL walau bendanya belasan (pita digandakan).
// - Baru dibuat saat kotak 3D pertama masuk layar, dan hanya menggambar kotak
//   yang sedang terlihat.
// - Gaya sketsa: shader sendiri (bidang terang + arsiran di sisi gelap) ditambah
//   garis tepi dari EdgesGeometry dan siluet dari "kulit" terbalik.
// - Seret untuk memutar, berputar pelan saat diam. Kalau pengguna memilih
//   "kurangi gerakan", benda diam dan hanya bergerak saat diseret.
// - Kalau WebGL tidak ada atau modul gagal dimuat, gambar SVG tetap tampil.
import * as THREE from "../../shared/vendor/three/three.module.min.js";
import { WARNA, bangunBenda } from "./benda3d.js";
import { buatHalter } from "./halter3d.js";

const kotak = Array.from(document.querySelectorAll("[data-3d], [data-halter]"));
if (kotak.length && adaWebGL()) siapkan();

function adaWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch (e) {
    return false;
  }
}

function siapkan() {
  let mulai = false;
  const io = new IntersectionObserver((entri) => {
    if (!mulai && entri.some((e) => e.isIntersecting)) {
      mulai = true;
      io.disconnect();
      jalankan();
    }
  }, { rootMargin: "200px" });
  kotak.forEach((k) => io.observe(k));
}

function bahanSketsa(warna, dpr) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uWarna: { value: new THREE.Color(warna) },
      uTinta: { value: new THREE.Color(WARNA.GARIS) },
      uCahaya: { value: new THREE.Vector3(-0.45, 0.75, 0.5).normalize() },
      uJarak: { value: 5.0 * dpr },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vPos = mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uWarna; uniform vec3 uTinta; uniform vec3 uCahaya; uniform float uJarak;
      varying vec3 vPos;
      void main() {
        vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));       // bidang datar (flat)
        vec3 l = normalize((viewMatrix * vec4(uCahaya, 0.0)).xyz);
        float d = max(dot(n, l), 0.0);
        vec3 c = uWarna * mix(0.78, 1.04, smoothstep(0.15, 0.6, d));
        float s = gl_FragCoord.x + gl_FragCoord.y;
        float g1 = step(0.62, fract(s / uJarak));
        float g2 = step(0.62, fract((gl_FragCoord.x - gl_FragCoord.y) / uJarak));
        if (d < 0.42) c = mix(c, uTinta, g1 * 0.55);
        if (d < 0.16) c = mix(c, uTinta, g2 * 0.45);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

function hiasi(grup) {
  const tinta = new THREE.LineBasicMaterial({ color: WARNA.GARIS });
  const kulit = new THREE.MeshBasicMaterial({ color: WARNA.GARIS, side: THREE.BackSide });
  const mesh = [];
  grup.traverse((o) => { if (o.isMesh) mesh.push(o); });
  mesh.forEach((o) => {
    if (o.userData.tanpaGaris) return;
    o.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 28), tinta));
    const k = new THREE.Mesh(o.geometry, kulit);
    k.scale.setScalar(1.035);
    o.add(k);
  });
}

function jalankan() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const kanvas = document.createElement("canvas");
  kanvas.className = "kanvas-3d";
  kanvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(kanvas);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: "low-power" });
  } catch (e) {
    kanvas.remove();
    return;
  }
  renderer.setPixelRatio(dpr);
  renderer.setScissorTest(true);
  renderer.setClearColor(0x000000, 0);

  const pembuat = bangunBenda(THREE, (w) => bahanSketsa(w, dpr));
  const model = {};
  for (const [nama, buat] of Object.entries(pembuat)) {
    const { grup, kamera } = buat();
    hiasi(grup);
    // untuk efek bongkar saat disentuh: simpan posisi asal tiap bagian
    const pusat = new THREE.Box3().setFromObject(grup).getCenter(new THREE.Vector3());
    grup.children.forEach((c, i) => { c.userData.asal = c.position.clone(); c.userData.urutan = i; });
    grup.userData.pusat = pusat.applyMatrix4(grup.matrixWorld.clone().invert());
    const pivot = new THREE.Group();
    pivot.add(grup);
    const scene = new THREE.Scene();
    scene.add(pivot);
    const [jarak, tinggi, zoom] = kamera;
    const cam = new THREE.PerspectiveCamera(20 / zoom, 1, 0.1, 100);
    cam.position.set(jarak * 0.55, tinggi, jarak);
    cam.lookAt(0, 0, 0);
    model[nama] = { scene, pivot, cam, grup };
  }

  const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)");
  const terlihat = new Set();
  const keadaan = new Map();
  const io = new IntersectionObserver((entri) => {
    entri.forEach((e) => (e.isIntersecting ? terlihat.add(e.target) : terlihat.delete(e.target)));
    minta();
  });

  document.querySelectorAll("[data-3d]").forEach((el, i) => {
    if (!model[el.dataset["3d"]]) return;
    keadaan.set(el, { dasar: 0, putar: 0, fase: i * 1.7, miring: 0, seret: null, hover: false, kec: 0, bongkar: 0 });
    el.classList.add("hidup-3d");
    io.observe(el);
    pasangInteraksi(el);
  });
  // halter besar dengan animasi rakit yang mengikuti gulir
  const elHalter = document.querySelector("[data-halter]");
  const halter = elHalter ? buatHalter(THREE, dpr) : null;
  const langkah = Array.from(document.querySelectorAll(".langkah-daftar li"));
  let progres = 0, progresTampil = 0, rakitUlang = 0;
  if (halter) {
    elHalter.classList.add("hidup-3d");
    io.observe(elHalter);
    elHalter.addEventListener("click", () => { rakitUlang = 1; minta(); });
  }
  document.documentElement.classList.add("tiga-aktif");

  function pasangInteraksi(el) {
    const st = keadaan.get(el);
    el.addEventListener("pointerdown", (e) => {
      st.seret = { x: e.clientX, y: e.clientY, putar: st.putar, miring: st.miring };
      st.dasar = st.putar - Math.sin(st.fase) * 0.55;
      el.setPointerCapture(e.pointerId);
      minta();
    });
    el.addEventListener("pointermove", (e) => {
      if (!st.seret) return;
      st.putar = st.seret.putar + (e.clientX - st.seret.x) * 0.012;
      st.dasar = st.putar - Math.sin(st.fase) * 0.55;
      st.miring = Math.max(-0.6, Math.min(0.6, st.seret.miring + (e.clientY - st.seret.y) * 0.008));
      st.kec = (e.movementX || 0) * 0.002;
      minta();
    });
    const lepas = () => { st.seret = null; minta(); };
    el.addEventListener("pointerup", lepas);
    el.addEventListener("pointercancel", lepas);
    el.addEventListener("pointerenter", () => { st.hover = true; minta(); });
    el.addEventListener("pointerleave", () => { st.hover = false; minta(); });
  }

  let jalan = false, waktu = performance.now();
  function minta() {
    if (!jalan) { jalan = true; waktu = performance.now(); requestAnimationFrame(gambar); }
  }
  const mintaSaja = () => minta();
  window.addEventListener("scroll", mintaSaja, { passive: true });
  window.addEventListener("resize", mintaSaja);

  function gambar(t) {
    const dt = Math.min(0.05, (t - waktu) / 1000);
    waktu = t;
    const w = window.innerWidth, h = window.innerHeight;
    const ukuran = renderer.getSize(new THREE.Vector2());
    if (ukuran.x !== w || ukuran.y !== h) renderer.setSize(w, h, false);
    renderer.setScissor(0, 0, w, h);
    renderer.setViewport(0, 0, w, h);
    renderer.clear();

    const gerak = !kurangiGerak.matches;
    let masihBergerak = false;

    if (halter && terlihat.has(elHalter)) {
      const sek = elHalter.closest("section") || elHalter;
      const rs = sek.getBoundingClientRect();
      progres = gerak ? Math.max(0, Math.min(1, (h * 0.85 - rs.top) / (h * 0.95))) : 1;
      if (rakitUlang > 0) {                       // ketuk: bongkar lalu rakit lagi
        rakitUlang = Math.max(0, rakitUlang - dt * 0.45);
        progres = Math.min(progres, 1 - Math.sin(rakitUlang * Math.PI) * 0.9);
      }
      progresTampil += (progres - progresTampil) * (gerak ? Math.min(1, dt * 6) : 1);
      halter.atur(progresTampil, t / 1000, gerak);
      const aktif = Math.min(langkah.length - 1, Math.floor(progresTampil * langkah.length * 0.999));
      langkah.forEach((li, i) => li.classList.toggle("aktif", i === aktif));
      const r = elHalter.getBoundingClientRect();
      halter.cam.aspect = r.width / r.height;
      halter.cam.updateProjectionMatrix();
      const y = h - r.bottom;
      renderer.setViewport(r.left, y, r.width, r.height);
      renderer.setScissor(r.left, y, r.width, r.height);
      renderer.render(halter.scene, halter.cam);
      if (gerak || Math.abs(progres - progresTampil) > 1e-3 || rakitUlang > 0) masihBergerak = true;
    }
    terlihat.forEach((el) => {
      if (el === elHalter) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > h || r.right < 0 || r.left > w || r.width < 2) return;
      const st = keadaan.get(el), md = model[el.dataset["3d"]];
      if (!st.seret) {
        // diam: bergoyang pelan kiri-kanan; habis diseret: meluncur lalu melambat
        if (gerak) st.fase += dt * (st.hover ? 1.6 : 0.55);
        st.dasar += st.kec;
        st.kec *= 0.92;
        st.putar = st.dasar + Math.sin(st.fase) * 0.55;
        st.miring *= gerak ? 0.96 : 1;
      }
      md.pivot.rotation.set(st.miring, st.putar, 0);
      // bongkar: bagian-bagian merenggang dari pusat saat disentuh/diseret
      const targetB = (st.hover || st.seret) ? 1 : 0;
      st.bongkar += (targetB - st.bongkar) * Math.min(1, dt * (gerak ? 5 : 60));
      const pusat = md.grup.userData.pusat;
      md.grup.children.forEach((c) => {
        const a = c.userData.asal;
        if (!a) return;
        c.position.set(
          a.x + (a.x - pusat.x) * 0.35 * st.bongkar,
          a.y + (a.y - pusat.y) * 0.35 * st.bongkar,
          a.z + (a.z - pusat.z) * 0.35 * st.bongkar + c.userData.urutan * 0.06 * st.bongkar);
      });
      if (Math.abs(targetB - st.bongkar) > 1e-3) masihBergerak = true;
      const s = st.hover ? 1.06 : 1;
      md.pivot.scale.setScalar(s);
      md.cam.aspect = r.width / r.height;
      md.cam.updateProjectionMatrix();
      const y = h - r.bottom;
      renderer.setViewport(r.left, y, r.width, r.height);
      renderer.setScissor(r.left, y, r.width, r.height);
      renderer.render(md.scene, md.cam);
      if (gerak || st.seret || Math.abs(st.kec) > 1e-4) masihBergerak = true;
    });
    // gambar ulang terus hanya selama ada yang bergerak (putaran, seretan, pita berjalan)
    if (terlihat.size && masihBergerak) {
      requestAnimationFrame(gambar);
    } else {
      jalan = false;
    }
  }
  minta();
}
