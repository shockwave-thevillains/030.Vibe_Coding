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
import * as THREE from "./vendor/three/three.module.min.js";
import { WARNA, bangunBenda } from "./benda3d.js";

const kotak = Array.from(document.querySelectorAll("[data-3d]"));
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
    const pivot = new THREE.Group();
    pivot.add(grup);
    const scene = new THREE.Scene();
    scene.add(pivot);
    const [jarak, tinggi, zoom] = kamera;
    const cam = new THREE.PerspectiveCamera(20 / zoom, 1, 0.1, 100);
    cam.position.set(jarak * 0.55, tinggi, jarak);
    cam.lookAt(0, 0, 0);
    model[nama] = { scene, pivot, cam };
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
    keadaan.set(el, { dasar: 0, putar: 0, fase: i * 1.7, miring: 0, seret: null, hover: false, kec: 0 });
    el.classList.add("hidup-3d");
    io.observe(el);
    pasangInteraksi(el);
  });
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
    terlihat.forEach((el) => {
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
