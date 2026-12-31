#!/usr/bin/env python3
"""Gabungkan index.html + CSS + JS + foto jadi SATU file HTML (seperti rangka.html di video).

Hasil:
    dist/tumpu.html        satu file, bisa dibuka atau dikirim langsung
    dist/tumpu-situs.zip   isi folder situs untuk diunggah ke hosting statis

Pakai:
    python3 tools/bundel.py
"""
import base64
import mimetypes
import pathlib
import re
import zipfile

AKAR = pathlib.Path(__file__).resolve().parent.parent
DIST = AKAR / "dist"


def data_uri(path: pathlib.Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode()}"


def main() -> None:
    html = (AKAR / "index.html").read_text(encoding="utf-8")
    css = (AKAR / "css" / "style.css").read_text(encoding="utf-8")
    js = (AKAR / "js" / "main.js").read_text(encoding="utf-8")

    html = html.replace('<link rel="stylesheet" href="css/style.css">', f"<style>\n{css}\n</style>")
    html = html.replace('<script src="js/main.js"></script>', f"<script>\n{js}\n</script>")
    # three.js langsung tidak ikut di file tunggal (modul dan ~700 kB pustaka):
    # di sini benda 3D tampil sebagai SVG hasil render three.js
    html = html.replace('\n<script type="module" src="js/tiga.js"></script>', "")

    # foto: tanam sebagai base64 kalau filenya ada, kosongkan kalau tidak
    def ganti_foto(m: re.Match) -> str:
        p = AKAR / m.group(1)
        return f'data-foto="{data_uri(p)}"' if p.exists() else 'data-foto=""'

    html = re.sub(r'data-foto="([^"]+)"', ganti_foto, html)

    # gambar 3D dan favicon: tanam sebagai data URI
    def ganti_src(m: re.Match) -> str:
        p = AKAR / m.group(2)
        return f'{m.group(1)}="{data_uri(p)}"' if p.exists() else m.group(0)

    html = re.sub(r'(src|href)="((?:assets/(?:3d|ikon)/[^"]+)|favicon\.svg)"', ganti_src, html)
    html = html.replace('<link rel="manifest" href="site.webmanifest">\n', "")

    DIST.mkdir(exist_ok=True)
    satu = DIST / "tumpu.html"
    satu.write_text(html, encoding="utf-8")

    zipf = DIST / "tumpu-situs.zip"
    with zipfile.ZipFile(zipf, "w", zipfile.ZIP_DEFLATED) as z:
        z.write(satu, "index.html")
        for extra in ("favicon.svg", "site.webmanifest"):
            z.write(AKAR / extra, extra)
        for f in sorted((AKAR / "assets").rglob("*")):
            if f.is_file() and f.name != ".gitkeep" and "node_modules" not in f.parts:
                z.write(f, f.relative_to(AKAR).as_posix())

    print(f"{satu.relative_to(AKAR)}  {satu.stat().st_size / 1024:.0f} kB")
    print(f"{zipf.relative_to(AKAR)}  {zipf.stat().st_size / 1024:.0f} kB")


if __name__ == "__main__":
    main()
