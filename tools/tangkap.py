#!/usr/bin/env python3
"""Tangkapan layar halaman lewat WebKitGTK (WebGL aktif), untuk cek tampilan desktop dan ponsel.

Butuh: python3-gi, gir1.2-webkit2-4.1, python3-gi-cairo, python3-pil, dan layar (Xvfb).

Pakai (dari akar repo):
    xvfb-run -a -s "-screen 0 1920x1080x24" python3 tools/tangkap.py tugas.json

tugas.json berisi daftar:
    [{"url": "/kafe/", "lebar": 1440, "tinggi": 900, "gulir": 0.35, "tunggu": 2500,
      "keluar": "docs/tangkapan/kafe-desktop.jpg", "potong": null}]
- url: path relatif terhadap akar repo (disajikan server http lokal)
- gulir: angka 0..1 = bagian dari tinggi halaman, ">#id" = gulir ke elemen, atau piksel (int > 1)
- potong: [x, y, w, h] dalam piksel CSS (opsional)
- webgl: false untuk menguji tampilan cadangan tanpa WebGL (opsional)
- js: skrip yang dijalankan setelah halaman dimuat, sebelum digulir (opsional), misalnya klik tombol
"""
import functools
import http.server
import json
import pathlib
import sys
import threading

import gi

gi.require_version("Gtk", "3.0")
gi.require_version("WebKit2", "4.1")
gi.require_foreign("cairo")
from gi.repository import GLib, Gtk, WebKit2  # noqa: E402
from PIL import Image  # noqa: E402

AKAR = pathlib.Path(__file__).resolve().parent.parent


class Diam(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    tugas = json.loads(pathlib.Path(sys.argv[1]).read_text())
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Diam, directory=str(AKAR)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    dasar = f"http://127.0.0.1:{srv.server_address[1]}"

    win = Gtk.OffscreenWindow()
    wv = WebKit2.WebView()
    s = wv.get_settings()
    s.set_enable_webgl(True)
    s.set_hardware_acceleration_policy(WebKit2.HardwareAccelerationPolicy.ALWAYS)
    s.set_enable_write_console_messages_to_stdout(True)
    win.add(wv)
    win.show_all()

    antre = list(tugas)

    def berikut():
        if not antre:
            Gtk.main_quit()
            return
        t = antre.pop(0)
        lebar, tinggi = t.get("lebar", 1440), t.get("tinggi", 900)
        s.set_enable_webgl(t.get("webgl", True))
        win.resize(lebar, tinggi)
        wv.set_size_request(lebar, tinggi)
        url = dasar + t["url"]
        print(f"-> {t['keluar']}  ({lebar}x{tinggi}, gulir {t.get('gulir', 0)})", flush=True)

        def setelah_muat(*_):
            gulir = t.get("gulir", 0)
            if isinstance(gulir, str) and gulir.startswith(">"):
                js = f"document.querySelector('{gulir[1:]}').scrollIntoView({{block:'start', behavior:'instant'}});"
            elif isinstance(gulir, float) or gulir in (0, 1):
                js = f"window.scrollTo({{top: (document.documentElement.scrollHeight - innerHeight) * {float(gulir)}, behavior:'instant'}});"
            else:
                js = f"window.scrollTo({{top: {int(gulir)}, behavior:'instant'}});"
            if t.get("js"):
                js = t["js"] + ";" + js
            # matikan animasi "muncul" supaya tangkapan tidak kosong
            js += "document.querySelectorAll('[data-muncul]').forEach(e=>e.classList.add('tampak'));"
            wv.run_javascript(js, None, None, None)
            GLib.timeout_add(t.get("tunggu", 2500), ambil)

        def ambil():
            wv.get_snapshot(WebKit2.SnapshotRegion.VISIBLE, WebKit2.SnapshotOptions.NONE, None, selesai)
            return False

        def selesai(obj, hasil):
            surf = wv.get_snapshot_finish(hasil)
            png = pathlib.Path("/tmp/_tangkap.png")
            surf.write_to_png(str(png))
            img = Image.open(png).convert("RGB")
            if t.get("potong"):
                x, y, w, h = t["potong"]
                img = img.crop((x, y, x + w, y + h))
            keluar = AKAR / t["keluar"]
            keluar.parent.mkdir(parents=True, exist_ok=True)
            img.save(keluar, quality=84, optimize=True, progressive=True)
            GLib.idle_add(berikut)

        state = {"done": False}

        def on_load(view, event):
            if event == WebKit2.LoadEvent.FINISHED and not state["done"]:
                state["done"] = True
                wv.disconnect(hid)
                GLib.timeout_add(t.get("tunggu_muat", 1500), lambda: (setelah_muat(), False)[1])

        hid = wv.connect("load-changed", on_load)
        wv.load_uri(url)
        return False

    GLib.idle_add(berikut)
    GLib.timeout_add(600000, Gtk.main_quit)
    Gtk.main()
    srv.shutdown()


if __name__ == "__main__":
    main()
