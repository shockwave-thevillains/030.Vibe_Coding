#!/usr/bin/env python3
"""Olah foto untuk slot TUMPU: hitam-putih, kontras, digelapkan, dipotong.

Setara dengan terang.py / foto2.py di video: foto diolah lewat skrip,
bukan diedit tangan, supaya bisa diulang dan diatur angkanya.

Pakai:
    python3 tools/olah_foto.py FOTO_ASLI.jpg hero      # -> assets/foto/hero.jpg
    python3 tools/olah_foto.py FOTO_ASLI.jpg pita --gelap 0.75

Slot yang dipakai index.html: hero (rasio 4:5). Slot pita kini ilustrasi vektor.
Butuh Pillow (pip install pillow).
"""
import argparse
import pathlib

from PIL import Image, ImageEnhance, ImageOps

SLOT = {
    "hero": (1200, 1500),
    "pita": (460, 400),
}


def olah(src: pathlib.Path, slot: str, gelap: float, kontras: float) -> pathlib.Path:
    ukuran = SLOT[slot]
    img = Image.open(src)
    img = ImageOps.exif_transpose(img).convert("L")          # hitam-putih
    img = ImageOps.fit(img, ukuran, Image.LANCZOS, centering=(0.5, 0.4))
    img = ImageOps.autocontrast(img, cutoff=1)
    img = ImageEnhance.Contrast(img).enhance(kontras)
    img = ImageEnhance.Brightness(img).enhance(gelap)         # < 1 = lebih gelap

    # gradasi gelap ke bawah supaya teks putih di hero tetap terbaca
    if slot == "hero":
        w, h = img.size
        masker = Image.linear_gradient("L").resize((w, h))
        hitam = Image.new("L", (w, h), 0)
        img = Image.composite(hitam, img, masker.point(lambda v: int(v * 0.55)))

    tujuan = pathlib.Path(__file__).resolve().parent.parent / "assets" / "foto" / f"{slot}.jpg"
    tujuan.parent.mkdir(parents=True, exist_ok=True)
    img.convert("RGB").save(tujuan, "JPEG", quality=82, optimize=True, progressive=True)
    return tujuan


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("foto", type=pathlib.Path)
    ap.add_argument("slot", choices=sorted(SLOT))
    ap.add_argument("--gelap", type=float, default=0.82, help="kecerahan, 1 = asli (default 0.82)")
    ap.add_argument("--kontras", type=float, default=1.15, help="kontras, 1 = asli (default 1.15)")
    a = ap.parse_args()
    hasil = olah(a.foto, a.slot, a.gelap, a.kontras)
    print(f"Tersimpan: {hasil} ({hasil.stat().st_size // 1024} kB)")


if __name__ == "__main__":
    main()
