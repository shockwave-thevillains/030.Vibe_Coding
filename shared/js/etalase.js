// Etalase benda 3D kecil (dipakai kafe dan pizza), cara kerjanya mirip TUMPU:
// - Satu WebGLRenderer di satu kanvas tetap (position: fixed) di atas halaman, tapi
//   hanya menggambar di kotak [data-benda] yang sedang terlihat (viewport + scissor).
// - Benda dibuat saat pertama dibutuhkan, lalu disimpan. Kotak boleh berganti benda
//   (atribut data-benda diubah), misalnya panel langkah yang mengikuti guliran.
// - Seret untuk memutar, sentuh/hover untuk mengangkat dan berputar lebih cepat.
// - "Kurangi gerakan": benda diam kecuali diseret. Tanpa WebGL: ikon SVG di kotak tetap tampil.
import * as THREE from "three";
import { adaWebGL, lingkungan, kurangiGerak, layarSempit } from "./dasar.js";

export function mulaiEtalase(pembuat, { kunci = 0xfff1e0, isi = 0xffe0c0, latarIsi = 0x20140e, elevasi = 0.42 } = {}) {
  const kotak = () => Array.from(document.querySelectorAll("[data-benda]"));
  if (!kotak().length || !adaWebGL()) return;

  let siap = false;
  const io = new IntersectionObserver((e) => {
    if (!siap && e.some((x) => x.isIntersecting)) { siap = true; io.disconnect(); try { jalankan(); } catch (err) { console.warn("Etalase 3D gagal:", err); } }
  }, { rootMargin: "300px" });
  kotak().forEach((k) => io.observe(k));

  function jalankan() {
    const kanvas = document.createElement("canvas");
    kanvas.className = "kanvas-etalase";
    kanvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(kanvas);
    const renderer = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, layarSempit() ? 1.5 : 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setClearColor(0, 0);
    renderer.autoClear = false;

    const scene = new THREE.Scene();
    scene.environment = lingkungan(renderer);
    scene.environmentIntensity = 0.75;
    const dl = new THREE.DirectionalLight(kunci, 2.4); dl.position.set(-3, 5, 4); scene.add(dl);
    const tepi = new THREE.DirectionalLight(isi, 1.2); tepi.position.set(4, 2, -3); scene.add(tepi);
    scene.add(new THREE.HemisphereLight(0xffffff, latarIsi, 0.4));

    // bayangan kontak: cakram dengan gradasi radial
    const cb = document.createElement("canvas"); cb.width = cb.height = 128;
    const g = cb.getContext("2d").createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,.55)"); g.addColorStop(0.6, "rgba(0,0,0,.18)"); g.addColorStop(1, "rgba(0,0,0,0)");
    const cx = cb.getContext("2d"); cx.fillStyle = g; cx.fillRect(0, 0, 128, 128);
    const bayang = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cb), transparent: true, depthWrite: false }));
    bayang.rotation.x = -Math.PI / 2;
    scene.add(bayang);

    const kamera = new THREE.PerspectiveCamera(28, 1, 0.05, 100);
    const simpan = new Map();
    function ambil(nama) {
      if (simpan.has(nama)) return simpan.get(nama);
      const buat = pembuat[nama];
      if (!buat) return null;
      const obj = buat();
      const wadah = new THREE.Group(); wadah.add(obj);
      const box = new THREE.Box3().setFromObject(obj);
      const c = box.getCenter(new THREE.Vector3());
      obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= box.min.y;
      const s = new THREE.Sphere(); new THREE.Box3().setFromObject(wadah).getBoundingSphere(s);
      const ukuran = box.getSize(new THREE.Vector3());
      const data = { wadah, r: s.radius, tinggi: ukuran.y, lebar: Math.max(ukuran.x, ukuran.z) };
      wadah.visible = false; scene.add(wadah);
      simpan.set(nama, data);
      return data;
    }

    // status per kotak (putaran, seret, hover)
    const status = new WeakMap();
    function st(el) {
      if (status.has(el)) return status.get(el);
      const s = { putar: Math.random() * 6, v: 0, seret: false, hover: false, angkat: 0, x0: 0 };
      status.set(el, s);
      el.classList.add("hidup");
      el.addEventListener("pointerdown", (e) => { s.seret = true; s.x0 = e.clientX; s.v = 0; el.setPointerCapture(e.pointerId); minta(); });
      el.addEventListener("pointermove", (e) => { if (!s.seret) return; const d = (e.clientX - s.x0) * 0.012; s.putar += d; s.v = d; s.x0 = e.clientX; minta(); });
      const lepas = () => { s.seret = false; };
      el.addEventListener("pointerup", lepas); el.addEventListener("pointercancel", lepas);
      el.addEventListener("pointerenter", () => { s.hover = true; minta(); });
      el.addEventListener("pointerleave", () => { s.hover = false; minta(); });
      return s;
    }

    const terlihat = new Set();
    const ioLihat = new IntersectionObserver((e) => { e.forEach((x) => x.isIntersecting ? terlihat.add(x.target) : terlihat.delete(x.target)); minta(); }, { rootMargin: "60px" });
    kotak().forEach((k) => { st(k); ioLihat.observe(k); });
    // kotak baru (mis. kartu yang dibuat JS) ikut diamati
    new MutationObserver(() => kotak().forEach((k) => { if (!status.has(k)) { st(k); ioLihat.observe(k); } })).observe(document.body, { childList: true, subtree: true });

    const ukur = () => renderer.setSize(innerWidth, innerHeight, false);
    ukur(); addEventListener("resize", () => { ukur(); minta(); });
    addEventListener("scroll", minta, { passive: true });
    // kotak di dalam laci/modal yang baru dibuka
    new MutationObserver(minta).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.documentElement.classList.add("etalase-aktif");

    let jalan = false, tAkhir = 0, waktu = 0;
    function minta() { if (!jalan) { jalan = true; tAkhir = performance.now(); requestAnimationFrame(loop); } }
    function loop(t) {
      const dt = Math.min(0.05, (t - tAkhir) / 1000); tAkhir = t;
      const diam = kurangiGerak.matches;
      if (!diam) waktu += dt;
      renderer.setScissorTest(false); renderer.clear(); renderer.setScissorTest(true);
      const H = innerHeight;
      let adaGerak = false;
      const modal = document.documentElement.classList.contains("modal-3d");
      terlihat.forEach((el) => {
        if (modal && !el.closest("[data-modal-3d]")) return;
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > H || r.width < 4 || r.height < 4) return;
        const d = ambil(el.getAttribute("data-benda"));
        if (!d) return;
        const s = st(el);
        if (!s.seret) { s.putar += s.v; s.v *= 0.92; if (!diam) s.putar += dt * (s.hover ? 0.9 : 0.28); }
        s.angkat += ((s.hover || s.seret ? 1 : 0) - s.angkat) * Math.min(1, dt * 8);
        if (!diam || s.seret || Math.abs(s.v) > 0.0005 || Math.abs(s.angkat - (s.hover ? 1 : 0)) > 0.01) adaGerak = true;
        const w = d.wadah;
        w.visible = true;
        w.rotation.y = s.putar;
        const ayun = diam ? 0 : Math.sin(waktu * 1.3 + s.putar * 0.1) * 0.03 * d.tinggi;
        w.position.y = d.tinggi * 0.06 * s.angkat + ayun;
        w.scale.setScalar(1 + 0.05 * s.angkat);
        bayang.scale.setScalar(d.lebar * 1.5);
        bayang.position.y = 0.001;
        bayang.material.opacity = 1 - s.angkat * 0.35;
        // kamera: muat benda di kotak
        kamera.aspect = r.width / r.height;
        const fovV = THREE.MathUtils.degToRad(kamera.fov);
        const muatV = d.r / Math.sin(fovV / 2), muatH = d.r / Math.sin(Math.atan(Math.tan(fovV / 2) * kamera.aspect));
        const jarak = Math.max(muatV, muatH) * 1.02;
        const ty = d.tinggi * 0.45;
        kamera.position.set(0, ty + Math.sin(elevasi) * jarak, Math.cos(elevasi) * jarak);
        kamera.lookAt(0, ty, 0);
        kamera.updateProjectionMatrix();
        const y = H - r.bottom;
        renderer.setViewport(r.left, y, r.width, r.height);
        renderer.setScissor(r.left, y, r.width, r.height);
        renderer.render(scene, kamera);
        w.visible = false;
      });
      if (adaGerak && terlihat.size && !document.hidden) requestAnimationFrame(loop);
      else { jalan = false; }
    }
    document.addEventListener("visibilitychange", () => { if (!document.hidden) minta(); });
    minta();
  }
}
