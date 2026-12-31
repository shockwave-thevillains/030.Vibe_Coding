// Menu Bara Loyang: harga per ukuran, gambar pizza mini (SVG dibuat dari kode),
// isi pilihan formulir, total contoh, dan teks pesan WhatsApp.
(function () {
  "use strict";
  const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");
  const kartu = Array.from(document.querySelectorAll("[data-pizza]"));
  const data = kartu.map((k) => ({
    id: k.getAttribute("data-pizza"),
    nama: k.querySelector("h3").firstChild.textContent.trim(),
    harga: k.getAttribute("data-harga").split(",").map(Number),
  }));

  // ---- harga sesuai ukuran ----
  let ukuran = 0;
  const tombolUkuran = document.querySelectorAll("[data-ukuran]");
  const tampilHarga = () => kartu.forEach((k, i) => { k.querySelector(".harga").textContent = rupiah(data[i].harga[ukuran]); });
  tombolUkuran.forEach((b, i) => b.addEventListener("click", () => {
    ukuran = i;
    tombolUkuran.forEach((x, j) => x.setAttribute("aria-checked", String(i === j)));
    tampilHarga();
  }));
  tampilHarga();

  // ---- gambar pizza mini ----
  let benih = 3;
  const r = () => ((benih = (benih * 16807) % 2147483647) / 2147483647);
  const TOPPING = {
    basil: [["#2f6b2a", 7, 9, "daun"], ["#fff6dc", 5, 11, "bulat"]],
    peperoni: [["#8f2218", 14, 12, "bulat"], ["#c0392b", 3, 2, "bulat"]],
    jamur: [["#cdb48c", 12, 10, "jamur"], ["#3d2a1e", 3, 6, "bulat"]],
    sapi: [["#5b3324", 14, 9, "iris"], ["#e9d9b4", 8, 7, "iris"]],
    keju: [["#f7e6a8", 14, 12, "bulat"], ["#c88a3a", 10, 6, "bulat"], ["#e9edf0", 6, 7, "bulat"]],
    matah: [["#d9c3a0", 12, 9, "iris"], ["#d7352a", 16, 4, "bulat"], ["#7aa74a", 10, 3, "bulat"]],
  };
  document.querySelectorAll(".gambar-pizza").forEach((el) => {
    const jenis = el.getAttribute("data-topping");
    let s = '<svg viewBox="-110 -110 220 220" aria-hidden="true"><defs>' +
      '<radialGradient id="kr-' + jenis + '"><stop offset=".78" stop-color="#e3a65e"/><stop offset=".9" stop-color="#b06d33"/><stop offset="1" stop-color="#6e3b19"/></radialGradient>' +
      '<radialGradient id="kj-' + jenis + '"><stop offset="0" stop-color="#f6d98a"/><stop offset="1" stop-color="#e0a94c"/></radialGradient></defs>';
    s += '<circle r="104" fill="url(#kr-' + jenis + ')"/>';
    for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 90 + r() * 12; s += `<circle cx="${(Math.cos(a) * d).toFixed(1)}" cy="${(Math.sin(a) * d).toFixed(1)}" r="${(1.5 + r() * 3).toFixed(1)}" fill="#2a170d" opacity=".75"/>`; }
    s += '<circle r="86" fill="#b5261a"/>';
    s += '<path d="' + Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * 6.283, d = 74 + r() * 12; return (i ? "L" : "M") + (Math.cos(a) * d).toFixed(1) + " " + (Math.sin(a) * d).toFixed(1); }).join("") + 'Z" fill="url(#kj-' + jenis + ')"/>';
    for (let i = 0; i < 16; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 70; s += `<circle cx="${(Math.cos(a) * d).toFixed(1)}" cy="${(Math.sin(a) * d).toFixed(1)}" r="${(2 + r() * 5).toFixed(1)}" fill="#a8622a" opacity=".55"/>`; }
    (TOPPING[jenis] || []).forEach(([warna, ukur, n, bentuk]) => {
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996 + r(), d = Math.sqrt((i + 0.5) / n) * 64;
        const x = (Math.cos(a) * d).toFixed(1), y = (Math.sin(a) * d).toFixed(1), rot = (r() * 180).toFixed(0);
        if (bentuk === "daun") s += `<ellipse cx="${x}" cy="${y}" rx="${ukur * 0.55}" ry="${ukur}" transform="rotate(${rot} ${x} ${y})" fill="${warna}"/>`;
        else if (bentuk === "iris") s += `<rect x="${x - ukur / 2}" y="${y - 3}" width="${ukur}" height="6" rx="3" transform="rotate(${rot} ${x} ${y})" fill="${warna}"/>`;
        else if (bentuk === "jamur") s += `<path d="M${x} ${y}m-${ukur / 2} 0a${ukur / 2} ${ukur / 2.4} 0 0 1 ${ukur} 0h-${ukur * 0.32}v${ukur * 0.5}h-${ukur * 0.36}v-${ukur * 0.5}Z" transform="rotate(${rot} ${x} ${y})" fill="${warna}"/>`;
        else s += `<circle cx="${x}" cy="${y}" r="${ukur / 2}" fill="${warna}"/>`;
      }
    });
    el.innerHTML = s + "</svg>";
  });

  // ---- formulir ----
  const form = document.querySelector("form[data-pesan]");
  if (!form) return;
  const pilih = form.querySelector("[data-pilih-pizza]");
  data.forEach((d, i) => { const o = document.createElement("option"); o.value = i; o.textContent = d.nama; pilih.appendChild(o); });
  const totalEl = form.querySelector("[data-total]");
  const hitung = () => {
    const d = data[Number(form.pizza.value)], u = Number(form.ukuran.value), n = Math.max(1, Number(form.jumlah.value) || 1);
    const ongkir = form.cara.value === "Diantar" ? 10000 : 0;
    const total = d.harga[u] * n + ongkir;
    totalEl.textContent = rupiah(total) + (ongkir ? " (termasuk ongkir contoh Rp10.000)" : "");
    return { d, u, n, total };
  };
  form.addEventListener("input", hitung);
  form.addEventListener("change", hitung);
  hitung();
  // klik "pesan" dari kartu menu mengisi formulir
  kartu.forEach((k, i) => k.addEventListener("click", () => { pilih.value = i; form.ukuran.value = ukuran; hitung(); }));

  window.pesanPizza = function () {
    const { d, u, n, total } = hitung();
    const f = new FormData(form);
    return [
      "Halo Bara Loyang, saya mau pesan:",
      `${n}x ${d.nama} (${u ? "besar 33 cm" : "kecil 25 cm"})`,
      `${f.get("cara")}, pukul ${f.get("jam")} WIB`,
      f.get("catatan") ? `Catatan: ${f.get("catatan")}` : null,
      `Total contoh: ${rupiah(total)}`,
      `Atas nama ${f.get("nama")}`,
    ].filter(Boolean).join("\n");
  };
})();
