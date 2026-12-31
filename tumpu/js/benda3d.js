// Model benda 3D TUMPU, dipakai bersama oleh halaman (js/tiga.js, three.js langsung)
// dan oleh perender SVG cadangan (tools/tiga/benda.js -> tools/render_3d.py).
// bangunBenda(THREE, bahan) mengembalikan pembuat model; bahan(warna) membuat material.
export const WARNA = { KERTAS: 0xf4f1ea, PUTIH: 0xfbf9f4, ABU: 0xe2ddd1, GELAP: 0x55524c, AKSEN: 0xb3223f, GARIS: 0x121212 };

export function bangunBenda(THREE, bahan) {
  const { KERTAS, PUTIH, ABU, GELAP, AKSEN, GARIS } = WARNA;
  const m = (geo, warna) => new THREE.Mesh(geo, bahan(warna));
  const benda = {
    kartu() {
      const g = new THREE.Group();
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
      return { grup: g, kamera: [9, 3, 0.92] };
    },
    gelang() {
      const g = new THREE.Group();
      const cincin = m(new THREE.TorusGeometry(1.1, 0.26, 10, 32), ABU, 40); cincin.rotation.x = 1.05; g.add(cincin);
      const tali = m(new THREE.BoxGeometry(0.16, 0.5, 0.06), GELAP); tali.position.set(0.95, -0.62, 0.6); tali.rotation.z = 0.5; g.add(tali);
      const tag = m(new THREE.BoxGeometry(0.9, 1.2, 0.1), AKSEN); tag.position.set(1.32, -1.35, 0.75); tag.rotation.set(0.1, -0.35, 0.32); g.add(tag);
      const lubang = m(new THREE.CylinderGeometry(0.12, 0.12, 0.12, 16), KERTAS, 40);
      lubang.rotation.x = Math.PI / 2; lubang.position.set(0, 0.38, 0.01); tag.add(lubang);
      const angka = m(new THREE.BoxGeometry(0.5, 0.36, 0.02), PUTIH); angka.position.set(0, -0.15, 0.06); tag.add(angka);
      g.rotation.y = -0.3; g.position.y = 0.45;
      return { grup: g, kamera: [9, 3.6, 0.82] };
    },
    piring() {
      const g = new THREE.Group();
      const profil = [[0.25, -0.22], [1.6, -0.22], [1.7, -0.14], [1.7, 0.14], [1.6, 0.22], [1.25, 0.22], [1.2, 0.12], [0.55, 0.12], [0.5, 0.2], [0.25, 0.2]]
        .map(([x, y]) => new THREE.Vector2(x, y));
      const p = m(new THREE.LatheGeometry(profil, 36), ABU, 30); p.rotation.set(Math.PI / 2 - 0.5, 0, 0.25); g.add(p);
      const tengah = m(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 24), AKSEN, 40); tengah.rotation.copy(p.rotation); g.add(tengah);
      return { grup: g, kamera: [9, 2.6, 0.95] };
    },
    kettlebell() {
      const g = new THREE.Group();
      const badan = m(new THREE.SphereGeometry(1, 16, 10), ABU, 60); badan.scale.set(1, 0.92, 1); g.add(badan);
      const alas = m(new THREE.CylinderGeometry(0.62, 0.68, 0.14, 20), ABU, 40); alas.position.y = -0.9; g.add(alas);
      const gagang = m(new THREE.TorusGeometry(0.62, 0.13, 8, 20, Math.PI), ABU, 50); gagang.position.y = 0.62; g.add(gagang);
      const label = m(new THREE.BoxGeometry(0.62, 0.34, 0.04), AKSEN); label.position.set(0, 0.0, 0.98); g.add(label);
      g.rotation.y = 0.5; g.position.y = -0.05;
      return { grup: g, kamera: [9, 2.4, 0.95] };
    },
    roller() {
      const g = new THREE.Group();
      const prof = [new THREE.Vector2(0.32, -1.6)];
      for (let i = 0; i <= 8; i++) {
        const y = -1.6 + i * 0.4;
        prof.push(new THREE.Vector2(0.82, y + 0.02), new THREE.Vector2(0.82, y + 0.3), new THREE.Vector2(0.74, y + 0.35));
      }
      prof.push(new THREE.Vector2(0.82, 1.6), new THREE.Vector2(0.32, 1.6));
      const r = m(new THREE.LatheGeometry(prof.filter(v => v.y <= 1.6), 22), ABU, 35); g.add(r);
      const inti = m(new THREE.CylinderGeometry(0.31, 0.31, 3.22, 18), AKSEN, 40); g.add(inti);
      g.rotation.order = "ZXY"; g.rotation.set(0.2, 0, Math.PI / 2 - 0.3);
      return { grup: g, kamera: [9, 2.8, 1] };
    },
    halter() {
      const g = new THREE.Group();
      const gagang = m(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 16), ABU, 40); gagang.rotation.z = Math.PI / 2; g.add(gagang);
      const grip = m(new THREE.CylinderGeometry(0.14, 0.14, 0.9, 16), AKSEN, 40); grip.rotation.z = Math.PI / 2; g.add(grip);
      for (const sisi of [-1, 1]) {
        [[0.75, 0.26], [0.62, 0.22], [0.48, 0.18]].forEach(([r, t], i) => {
          const pl = m(new THREE.CylinderGeometry(r, r, t, 8), ABU, 20);
          pl.rotation.z = Math.PI / 2; pl.position.x = sisi * (0.6 + i * 0.25); g.add(pl);
        });
      }
      g.rotation.set(0.25, 0.75, -0.18);
      return { grup: g, kamera: [9, 3, 1] };
    },
  };
  return benda;
}
