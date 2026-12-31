#!/usr/bin/env python3
"""Render benda 3D three.js (tools/tiga/benda.js) menjadi SVG, lalu beri arsiran.

Langkah:
1. Melayani tools/tiga/ lewat server lokal (localhost) dan membukanya di browser
   headless (WebKitGTK). three.js dipasang di tools/tiga/node_modules:
       cd tools/tiga && npm install three@0.172.0
2. benda.js memodelkan tiap benda dan merendernya dengan SVGRenderer, lalu
   mengirim hasilnya kembali ke skrip ini.
3. Skrip ini membersihkan SVG, menambahkan arsiran diagonal pada sisi yang gelap
   (supaya mirip gambar teknik), dan menyimpannya ke assets/3d/<nama>.svg.

Pakai (butuh xvfb-run, python3-gi, gir1.2-webkit2-4.1):
    xvfb-run -a python3 tools/render_3d.py
"""
import functools
import http.server
import json
import pathlib
import re
import threading

AKAR = pathlib.Path(__file__).resolve().parent.parent
SUMBER = AKAR / "tools" / "tiga"
KELUAR = AKAR / "assets" / "3d"
HASIL = {}


class Penangan(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        HASIL.update(json.loads(self.rfile.read(n)))
        self.send_response(204)
        self.end_headers()

    def log_message(self, *a):
        pass


POLA = ('<defs><pattern id="h3" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
        '<line x1="0" y1="0" x2="0" y2="5" stroke="#121212" stroke-width="0.9"/></pattern>'
        '<pattern id="h3r" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
        '<line x1="0" y1="0" x2="0" y2="3" stroke="#121212" stroke-width="0.8"/></pattern></defs>')


def bulatkan(teks: str) -> str:
    """bulatkan angka koordinat ke 1 desimal supaya file kecil"""
    return re.sub(r'-?\d+\.\d+', lambda m: f"{float(m.group(0)):.1f}".rstrip("0").rstrip("."), teks)


def isi_svg(svg: str) -> str:
    return re.sub(r'<svg[^>]*>', '', svg, count=1).replace('</svg>', '')


def rapikan(data: dict, nama: str) -> str:
    svg = isi_svg(data["bidang"])
    garis = bulatkan(isi_svg(data["garis"]))
    garis = re.sub(r'<rect[^>]*/?>(</rect>)?', '', garis)
    svg = bulatkan(svg)
    # ambang arsiran relatif terhadap terang-gelap benda itu sendiri:
    # 35% bidang tergelap diarsir tipis, 12% tergelap diarsir rapat
    terang = sorted(
        0.2126 * int(r) + 0.7152 * int(g) + 0.0722 * int(b)
        for r, g, b in re.findall(r'fill:\s*rgb\((\d+),\s*(\d+),\s*(\d+)\)', svg)
        if not (int(r) > 120 and int(g) < 90) and 0.2126 * int(r) + 0.7152 * int(g) + 0.0722 * int(b) > 60)
    ambang = terang[int(len(terang) * .35)] if terang else 0
    ambang_rapat = terang[int(len(terang) * .12)] if terang else 0
    out, siluet = [], []
    for m in re.finditer(r'<path[^>]*/?>(?:</path>)?|<line[^>]*/?>(?:</line>)?', svg):
        el = m.group(0)
        fm = re.search(r'fill:\s*rgb\((\d+),\s*(\d+),\s*(\d+)\)', el)
        if fm:
            # tutup celah antar-bidang dengan garis berwarna sama
            warna = f"rgb({fm.group(1)},{fm.group(2)},{fm.group(3)})"
            el = el.replace("style=\"", f"style=\"stroke:{warna};stroke-width:.7;", 1)
            d0 = re.search(r'd="([^"]+)"', el)
            if d0:
                siluet.append(d0.group(1))
        out.append(el)
        if fm and 'fill-opacity:0' not in el:
            r, g, b = map(int, fm.groups())
            lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
            d = re.search(r'd="([^"]+)"', el)
            if d and 60 < lum < ambang and not (r > 120 and g < 90):      # bukan bidang merah
                pola = "h3r" if lum <= ambang_rapat else "h3"
                op = ".45" if lum <= ambang_rapat else ".3"
                out.append(f'<path d="{d.group(1)}" fill="url(#{pola})" opacity="{op}"/>')
    # garis luar: semua bidang digambar dulu dengan garis hitam tebal di bawahnya,
    # bidang aslinya menutup bagian dalam, jadi yang tersisa hanya siluet
    luar = ('<g fill="#121212" stroke="#121212" stroke-width="4.5" stroke-linejoin="round">'
            + "".join(f'<path d="{d}"/>' for d in siluet) + "</g>")
    isi = luar + "".join(out) + garis
    isi = isi.replace('id="h3"', f'id="{nama}-h3"')
    defs = POLA.replace('id="h3"', f'id="{nama}-h3"').replace('id="h3r"', f'id="{nama}-h3r"')
    isi = isi.replace("url(#h3r)", f"url(#{nama}-h3r)").replace("url(#h3)", f"url(#{nama}-h3)")
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-230 -200 460 400" '
            f'stroke-linejoin="round" stroke-linecap="round">{defs}{isi}</svg>\n')


def main():
    import gi
    gi.require_version("Gtk", "3.0")
    gi.require_version("WebKit2", "4.1")
    from gi.repository import GLib, Gtk, WebKit2

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Penangan, directory=str(AKAR)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    win = Gtk.OffscreenWindow()
    wv = WebKit2.WebView()
    win.add(wv)
    win.show_all()

    def cek():
        if HASIL:
            Gtk.main_quit()
            return False
        return True

    GLib.timeout_add(300, cek)
    GLib.timeout_add(60000, Gtk.main_quit)
    wv.load_uri(f"http://127.0.0.1:{srv.server_address[1]}/tools/tiga/render.html")
    Gtk.main()
    srv.shutdown()
    if not HASIL:
        raise SystemExit("Gagal: browser tidak mengirim hasil render.")
    KELUAR.mkdir(parents=True, exist_ok=True)
    for nama, data in HASIL.items():
        p = KELUAR / f"{nama}.svg"
        p.write_text(rapikan(data, nama), encoding="utf-8")
        print(f"{p.relative_to(AKAR)}  {p.stat().st_size / 1024:.1f} kB")


if __name__ == "__main__":
    main()
