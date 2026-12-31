#!/usr/bin/env python3
"""Gambar ilustrasi vektor TUMPU dan ekspor semua ilustrasi jadi file .svg.

Setara dengan ikon.py di video: ilustrasi digambar lewat skrip, jadi bisa
digambar ulang dengan angka lain tanpa edit tangan.

Yang dilakukan:
1. Menggambar dua ilustrasi pengganti foto:
   - il-ruang     : interior gym dalam perspektif satu titik (slot hero)
   - il-rakhalter : rak halter dua tingkat (slot pita)
   Hasilnya ditulis ke index.html di antara penanda VEKTOR:mulai/selesai.
2. Mengekspor SETIAP <symbol id="il-..."> di index.html menjadi file
   mandiri di assets/ilustrasi/<nama>.svg (dua versi: terang dan gelap),
   siap dipakai di Figma, Illustrator, Canva, atau situs lain.

Pakai:
    python3 tools/gambar_vektor.py
"""
import pathlib
import re

AKAR = pathlib.Path(__file__).resolve().parent.parent
INDEX = AKAR / "index.html"
KELUAR = AKAR / "assets" / "ilustrasi"

SW = 'stroke-width="1.6"'


def f(v: float) -> str:
    return f"{v:.1f}".rstrip("0").rstrip(".")


def garis(x1, y1, x2, y2, extra=""):
    return f'<path d="M{f(x1)} {f(y1)} L{f(x2)} {f(y2)}"{extra}/>'


# ---------------------------------------------------------------------------
# 1. Interior gym, perspektif satu titik
# ---------------------------------------------------------------------------
def ruang() -> str:
    W, H = 600, 600
    vx, vy = 300, 250                  # titik hilang
    bx1, bx2, by1, by2 = 170, 430, 140, 360   # dinding belakang
    out = []

    def ke_vp(x, y, t):
        """titik di garis dari (x,y) menuju titik hilang, t=0 di (x,y), t=1 di VP"""
        return x + (vx - x) * t, y + (vy - y) * t

    # -- rangka ruang
    out.append(f'<rect x="{bx1}" y="{by1}" width="{bx2 - bx1}" height="{by2 - by1}" style="fill:var(--latar-il,#f4f1ea)"/>')
    for (x, y) in [(0, 0), (W, 0), (0, H), (W, H)]:
        tx = bx1 if x == 0 else bx2
        ty = by1 if y == 0 else by2
        out.append(garis(x, y, tx, ty))

    # -- lantai: garis menuju titik hilang
    for bx in range(-260, W + 261, 80):
        # potong garis dari (bx, H) ke VP pada y = by2
        t = (H - by2) / (H - vy)
        x2 = bx + (vx - bx) * t
        out.append(garis(bx, H, x2, by2, ' stroke-width=".8" opacity=".55"'))
    # -- lantai: garis melintang, makin rapat ke belakang
    for t in [0.18, 0.36, 0.52, 0.66, 0.78, 0.88]:
        y = H - (H - by2) * t
        xl = 0 + (bx1 - 0) * (H - y) / (H - by2)
        xr = W - (W - bx2) * (H - y) / (H - by2)
        out.append(garis(xl, y, xr, y, ' stroke-width=".8" opacity=".55"'))

    # -- plafon: rel lampu
    for t in [0.35, 0.7]:
        y = by1 * (1 - t)
        xl = bx1 * t
        xr = W - (W - bx2) * t
        out.append(garis(xl, y, xr, y, ' stroke-width=".8" opacity=".5"'))

    # -- lampu gantung (kerucut)
    def lampu(cx, top, panjang, lebar):
        y = top + panjang
        out.append(garis(cx, top, cx, y))
        out.append(f'<path d="M{f(cx - lebar / 2)} {f(y + lebar * .55)} L{f(cx - lebar * .14)} {f(y)} '
                   f'L{f(cx + lebar * .14)} {f(y)} L{f(cx + lebar / 2)} {f(y + lebar * .55)}z" '
                   f'style="fill:var(--arsir,url(#arsir))"/>')
        out.append(f'<ellipse cx="{f(cx)}" cy="{f(y + lebar * .58)}" rx="{f(lebar * .16)}" ry="{f(lebar * .05)}" '
                   f'style="fill:var(--aksen-il,#b3223f)" stroke="none"/>')

    lampu(235, by1, 26, 30)
    lampu(365, by1, 26, 30)
    lampu(120, 48, 46, 52)
    lampu(480, 48, 46, 52)

    # -- jendela tinggi di dinding belakang
    for i, jx in enumerate([186, 380]):
        out.append(f'<rect x="{jx}" y="{by1 + 18}" width="34" height="120" style="fill:var(--arsir,url(#arsir))" opacity=".75"/>')
        out.append(f'<rect x="{jx}" y="{by1 + 18}" width="34" height="120"/>')
        out.append(garis(jx + 17, by1 + 18, jx + 17, by1 + 138, ' stroke-width=".8"'))
        out.append(garis(jx, by1 + 78, jx + 34, by1 + 78, ' stroke-width=".8"'))

    # -- rak jongkok di dinding belakang
    rx1, rx2, rt, rb = 252, 348, 178, by2
    for x in (rx1, rx2):
        out.append(f'<rect x="{x - 4}" y="{rt}" width="8" height="{rb - rt}" style="fill:var(--latar-il,#f4f1ea)"/>')
        for k in range(8):
            out.append(f'<circle cx="{x}" cy="{rt + 14 + k * 21}" r="1.3" style="fill:currentColor" stroke="none"/>')
    out.append(f'<rect x="{rx1 - 4}" y="{rt - 6}" width="{rx2 - rx1 + 8}" height="7" style="fill:var(--arsir,url(#arsir))"/>')
    out.append(f'<path d="M{rx1 - 14} {rb} h28 M{rx2 - 14} {rb} h28"/>')
    # barbel di rak
    out.append(garis(214, 262, 386, 262, ' stroke-width="2.4"'))
    for x, w in [(222, 9), (232, 7), (368, 7), (378, 9)]:
        h = 46 if w == 9 else 34
        out.append(f'<rect x="{f(x - w / 2)}" y="{f(262 - h / 2)}" width="{w}" height="{h}" rx="2" style="fill:var(--latar-il,#f4f1ea)"/>')
    out.append(f'<rect x="{rx1 + 4}" y="258" width="10" height="8" style="fill:var(--aksen-il,#b3223f)"/>')
    out.append(f'<rect x="{rx2 - 14}" y="258" width="10" height="8" style="fill:var(--aksen-il,#b3223f)"/>')

    # -- dinding kiri: rak halter miring
    def di_dinding_kiri(u, v):
        """u: 0 depan .. 1 belakang, v: 0 lantai .. 1 plafon"""
        xd, yd_lantai, yd_plafon = 0 + (bx1 - 0) * u, H + (by2 - H) * u, 0 + (by1 - 0) * u
        return xd, yd_lantai + (yd_plafon - yd_lantai) * v

    for v in (0.16, 0.30):
        a = di_dinding_kiri(0.30, v)
        b = di_dinding_kiri(0.78, v)
        out.append(garis(*a, *b, ' stroke-width="2"'))
        for k in range(6):
            u = 0.34 + k * 0.075
            x, y = di_dinding_kiri(u, v)
            s = 1 - u * 0.55
            out.append(f'<g transform="translate({f(x)} {f(y)}) scale({f(s)})">'
                       f'<rect x="-3" y="-15" width="6" height="12" rx="1.5" style="fill:var(--latar-il,#f4f1ea)"/>'
                       f'<rect x="9" y="-19" width="6" height="12" rx="1.5" style="fill:var(--arsir,url(#arsir))"/>'
                       f'<path d="M3 -9 L9 -13"/></g>')
    a = di_dinding_kiri(0.32, 0)
    b = di_dinding_kiri(0.32, 0.34)
    out.append(garis(*a, *b))
    a = di_dinding_kiri(0.76, 0)
    b = di_dinding_kiri(0.76, 0.34)
    out.append(garis(*a, *b))

    # -- dinding kanan: cermin dengan pantulan arsir
    def di_dinding_kanan(u, v):
        xd = W - (W - bx2) * u
        yl, yp = H + (by2 - H) * u, 0 + (by1 - 0) * u
        return xd, yl + (yp - yl) * v

    p = [di_dinding_kanan(0.25, 0.14), di_dinding_kanan(0.80, 0.14),
         di_dinding_kanan(0.80, 0.62), di_dinding_kanan(0.25, 0.62)]
    d = "M" + " L".join(f"{f(x)} {f(y)}" for x, y in p) + "z"
    out.append(f'<path d="{d}" style="fill:var(--latar-il,#f4f1ea)"/>')
    for k in range(5):
        u0 = 0.30 + k * 0.1
        a = di_dinding_kanan(u0, 0.2)
        b = di_dinding_kanan(u0 + 0.12, 0.56)
        out.append(garis(*a, *b, ' stroke-width=".8" opacity=".6"'))

    # -- bangku di tengah
    out.append('<path d="M252 404 h96 l10 10 h-116z" style="fill:var(--arsir,url(#arsir))"/>')
    out.append('<path d="M264 414 v28 M336 414 v28 M256 442 h16 M328 442 h16"/>')

    # -- barbel besar di lantai depan
    yb = 500
    out.append(f'<ellipse cx="300" cy="{yb + 72}" rx="230" ry="10" style="fill:currentColor" opacity=".08" stroke="none"/>')
    out.append(garis(78, yb, 522, yb, ' stroke-width="3"'))
    out.append(f'<rect x="196" y="{yb - 5}" width="208" height="10" rx="2" style="fill:var(--aksen-il,#b3223f)"/>')
    for k in range(13):
        x = 204 + k * 15.5
        out.append(garis(x, yb - 5, x, yb + 5, ' stroke-width=".7" opacity=".6"'))
    for side in (-1, 1):
        cx0 = 300 + side * 150
        for j, (r, w) in enumerate([(70, 16), (70, 16), (54, 13), (40, 11)]):
            cx = cx0 + side * (j * 15)
            out.append(f'<rect x="{f(cx - w / 2)}" y="{f(yb - r)}" width="{w}" height="{2 * r}" rx="5" style="fill:var(--latar-il,#f4f1ea)"/>')
            if j in (1, 3):
                out.append(f'<rect x="{f(cx - w / 2)}" y="{f(yb - r)}" width="{w}" height="{2 * r}" rx="5" style="fill:var(--arsir,url(#arsir))"/>')
        out.append(f'<rect x="{f(cx0 - side * 16 - 4)}" y="{yb - 11}" width="8" height="22" rx="2" style="fill:var(--latar-il,#f4f1ea)"/>')

    # -- piringan bersandar + kettlebell di kanan depan
    out.append('<ellipse cx="548" cy="432" rx="16" ry="44" style="fill:var(--latar-il,#f4f1ea)" transform="rotate(-8 548 432)"/>')
    out.append('<ellipse cx="548" cy="432" rx="16" ry="44" style="fill:var(--arsir,url(#arsir))" transform="rotate(-8 548 432)"/>')
    out.append('<ellipse cx="548" cy="432" rx="5" ry="13" style="fill:var(--latar-il,#f4f1ea)" transform="rotate(-8 548 432)"/>')
    out.append('<path d="M60 408 c-6 -26 34 -26 28 0" />')
    out.append('<circle cx="74" cy="420" r="17" style="fill:var(--latar-il,#f4f1ea)"/>')
    out.append('<path d="M74 403 a17 17 0 0 1 0 34 a11 17 0 0 0 0 -34z" style="fill:var(--arsir,url(#arsir))"/>')

    isi = "\n        ".join(out)
    return (f'<symbol id="il-ruang" viewBox="0 0 {W} {H}">\n'
            f'      <g fill="none" stroke="currentColor" {SW} stroke-linejoin="round" stroke-linecap="round">\n'
            f'        {isi}\n      </g>\n    </symbol>')


# ---------------------------------------------------------------------------
# 2. Rak halter dua tingkat (tampak depan)
# ---------------------------------------------------------------------------
def rakhalter() -> str:
    out = []
    W, H = 260, 200
    # kaki dan rangka
    out.append('<path d="M30 186 L46 40 M230 186 L214 40" stroke-width="2"/>')
    out.append('<path d="M18 186 h28 M214 186 h28"/>')
    out.append('<path d="M40 92 h180 v8 h-180z" style="fill:var(--arsir,url(#arsir))"/>')
    out.append('<path d="M34 150 h192 v8 h-192z" style="fill:var(--arsir,url(#arsir))"/>')
    # halter tingkat atas (kecil) dan bawah (besar)
    for y0, n, s, x0, x1 in [(92, 6, 0.8, 52, 208), (150, 5, 1.0, 46, 214)]:
        step = (x1 - x0) / n
        for k in range(n):
            cx = x0 + step * (k + 0.5)
            berat = (k + 1) * (2 if y0 == 92 else 4)
            ph, pw, gap = 22 * s, 7 * s, 16 * s
            yc = y0 - ph / 2 - 2
            out.append(garis(cx - gap, yc, cx + gap, yc, ' stroke-width="2"'))
            for side in (-1, 1):
                px = cx + side * gap
                out.append(f'<rect x="{f(px - pw / 2)}" y="{f(yc - ph / 2)}" width="{f(pw)}" height="{f(ph)}" rx="2" style="fill:var(--latar-il,#f4f1ea)"/>')
            if k == n - 2:
                out.append(f'<rect x="{f(cx - 5)}" y="{f(yc - 2.5)}" width="10" height="5" style="fill:var(--aksen-il,#b3223f)" stroke="none"/>')
            out.append(f'<text x="{f(cx)}" y="{f(y0 + 7)}" text-anchor="middle" font-family="Archivo, Arial, sans-serif" '
                       f'font-size="5.5" font-weight="700" style="fill:var(--latar-il,#f4f1ea)" stroke="none">{berat}</text>')
    # papan label
    out.append('<rect x="92" y="14" width="76" height="20" style="fill:var(--latar-il,#f4f1ea)"/>')
    out.append('<text x="130" y="28" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-size="10" '
               'font-weight="800" letter-spacing="1.5" style="fill:currentColor" stroke="none">2–20 KG</text>')
    out.append('<path d="M110 34 L104 46 M150 34 L156 46" stroke-width="1"/>')
    isi = "\n        ".join(out)
    return (f'<symbol id="il-rakhalter" viewBox="0 0 {W} {H}">\n'
            f'      <g fill="none" stroke="currentColor" {SW} stroke-linejoin="round" stroke-linecap="round">\n'
            f'        {isi}\n      </g>\n    </symbol>')


# ---------------------------------------------------------------------------
# 3. Atlet mengangkat barbel di atas kepala (hero), gaya foto studio hitam-putih
#    Diterangi dua lampu tepi (rim light) + lampu atas, diberi arsiran halus,
#    butiran, dan vinyet. Badan digambar setengah lalu dicerminkan.
# ---------------------------------------------------------------------------
def atlet() -> str:
    A = "#b3223f"      # aksen merah tua
    G = []             # defs
    G.append(f'''<radialGradient id="at-sorot" cx="62%" cy="10%" r="78%">
          <stop offset="0" stop-color="#4a4844"/><stop offset=".45" stop-color="#1d1c1b"/><stop offset="1" stop-color="#070707"/></radialGradient>
        <linearGradient id="at-kulit" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#efe9dc"/><stop offset=".07" stop-color="#8d887e"/><stop offset=".24" stop-color="#2f2e2c"/><stop offset="1" stop-color="#131313"/></linearGradient>
        <linearGradient id="at-otot" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#bdb7aa"/><stop offset=".28" stop-color="#4f4c47"/><stop offset="1" stop-color="#181817"/></linearGradient>
        <linearGradient id="at-atas" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#d8d2c5" stop-opacity=".55"/><stop offset=".6" stop-color="#d8d2c5" stop-opacity="0"/></linearGradient>
        <linearGradient id="at-piring" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#101010"/><stop offset=".55" stop-color="#3b3a37"/><stop offset=".8" stop-color="#8f8a80"/><stop offset="1" stop-color="#2a2927"/></linearGradient>
        <linearGradient id="at-besi" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f1ece0"/><stop offset=".5" stop-color="#7d786f"/><stop offset="1" stop-color="#1c1b1a"/></linearGradient>
        <linearGradient id="at-celana" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#3a3836"/><stop offset=".25" stop-color="#151515"/><stop offset="1" stop-color="#0b0b0b"/></linearGradient>
        <radialGradient id="at-wajah" cx="50%" cy="18%" r="85%">
          <stop offset="0" stop-color="#8c877d"/><stop offset=".4" stop-color="#2c2b29"/><stop offset="1" stop-color="#0f0f0f"/></radialGradient>
        <radialGradient id="at-vinyet" cx="55%" cy="40%" r="75%">
          <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient>
        <pattern id="at-titik" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <circle cx="3.5" cy="3.5" r="1.05" fill="#ffffff"/></pattern>
        <pattern id="at-gores" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)">
          <line x1="0" y1="0" x2="0" y2="4" stroke="#000" stroke-width="1.1"/></pattern>
        <radialGradient id="at-titik-masker-g" cx="65%" cy="12%" r="55%">
          <stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
        <mask id="at-titik-masker"><rect width="600" height="700" fill="url(#at-titik-masker-g)"/></mask>
        <filter id="at-butir" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/>
          <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0"/></filter>''')

    # --- setengah badan kiri (dicerminkan untuk kanan) ---
    kiri = f'''<g id="at-kiri">
          <!-- piringan beban, tampak samping (tebal) -->
          <rect x="20" y="-96" width="26" height="330" rx="7" fill="url(#at-piring)"/>
          <rect x="48" y="-96" width="26" height="330" rx="7" fill="url(#at-piring)"/>
          <rect x="76" y="-70" width="20" height="278" rx="6" fill="url(#at-piring)"/>
          <rect x="98" y="-34" width="14" height="206" rx="5" fill="url(#at-piring)"/>
          <path d="M44 -90 V228 M72 -90 V228" stroke="#d8d2c5" stroke-width="1.2" opacity=".55"/>
          <rect x="20" y="-96" width="92" height="330" fill="url(#at-gores)" opacity=".35"/>
          <text x="58" y="150" transform="rotate(-90 58 150)" font-family="Archivo, Arial, sans-serif" font-weight="900" font-size="15" letter-spacing="3" fill="#8f8a80" opacity=".7">25 KG</text>
          <!-- kerah merah -->
          <rect x="114" y="54" width="16" height="36" rx="3" fill="{A}"/>
          <rect x="114" y="54" width="16" height="10" rx="3" fill="#e46b84" opacity=".55"/>
          <!-- batang -->
          <rect x="-40" y="64" width="340" height="14" fill="url(#at-besi)"/>
          <path d="M150 64 v14 M156 64 v14 M162 64 v14 M168 64 v14 M174 64 v14 M246 64 v14 M252 64 v14" stroke="#1c1b1a" stroke-width="1" opacity=".5"/>
          <!-- lengan -->
          <path d="M168 112 C158 142, 164 172, 176 196 C184 214, 180 236, 190 258 L246 266 C236 238, 228 214, 216 192 C206 168, 204 140, 202 112 Z" fill="url(#at-kulit)"/>
          <path d="M168 112 C158 142, 164 172, 176 196 C184 214, 180 236, 190 258" fill="none" stroke="#f3eee2" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
          <path d="M206 132 C210 160, 214 180, 222 198" fill="none" stroke="#0e0e0e" stroke-width="3" opacity=".55" stroke-linecap="round"/>
          <path d="M168 112 C158 142, 164 172, 176 196 C184 214, 180 236, 190 258 L246 266 C236 238, 228 214, 216 192 C206 168, 204 140, 202 112 Z" fill="url(#at-gores)" opacity=".18"/>
          <!-- tangan menggenggam + balutan pergelangan merah -->
          <rect x="160" y="50" width="48" height="44" rx="12" fill="url(#at-otot)"/>
          <path d="M166 62 h36 M166 72 h36 M166 82 h36" stroke="#141414" stroke-width="1.2" opacity=".55"/>
          <rect x="162" y="92" width="44" height="24" rx="4" fill="{A}"/>
          <path d="M162 100 h44 M162 108 h44" stroke="#5e0f20" stroke-width="1.2"/>
          <rect x="162" y="92" width="10" height="24" rx="4" fill="#e46b84" opacity=".5"/>
          <!-- badan setengah kiri -->
          <path d="M236 262 C252 252, 266 246, 280 238 L300 238 L300 486 L258 486 C256 466, 252 446, 248 428 C236 386, 228 344, 232 316 C232 296, 232 280, 236 262 Z" fill="url(#at-kulit)"/>
          <path d="M232 316 C228 344, 236 386, 248 428 C252 446, 256 466, 258 486" fill="none" stroke="#f3eee2" stroke-width="2.2" opacity=".75"/>
          <!-- bahu (deltoid) -->
          <ellipse cx="216" cy="282" rx="38" ry="44" transform="rotate(-18 216 282)" fill="url(#at-otot)"/>
          <path d="M186 254 C176 276, 178 300, 196 320" fill="none" stroke="#f3eee2" stroke-width="2.4" opacity=".85" stroke-linecap="round"/>
          <path d="M240 266 C248 290, 246 312, 236 326" fill="none" stroke="#0d0d0d" stroke-width="3" opacity=".6" stroke-linecap="round"/>
          <!-- dada -->
          <path d="M244 300 C262 290, 290 294, 300 300 L300 354 C282 362, 258 358, 242 346 C236 330, 238 314, 244 300 Z" fill="url(#at-otot)"/>
          <path d="M242 346 C258 358, 282 362, 300 354" fill="none" stroke="#0b0b0b" stroke-width="4" opacity=".7"/>
          <path d="M248 304 C266 296, 288 298, 298 302" fill="none" stroke="#e9e4d8" stroke-width="1.4" opacity=".45"/>
          <!-- perut -->
          <rect x="270" y="372" width="27" height="25" rx="9" fill="url(#at-otot)" opacity=".42"/>
          <rect x="272" y="402" width="25" height="25" rx="9" fill="url(#at-otot)" opacity=".34"/>
          <rect x="274" y="432" width="23" height="26" rx="9" fill="url(#at-otot)" opacity=".26"/>
          <path d="M262 372 C258 400, 262 436, 270 470" fill="none" stroke="#0b0b0b" stroke-width="2.4" opacity=".6"/>
          <!-- lat & serratus -->
          <path d="M240 356 l16 8 M242 372 l16 7 M246 388 l15 6" stroke="#0b0b0b" stroke-width="2" opacity=".5" stroke-linecap="round"/>
          <path d="M232 300 C232 280, 232 280, 236 262 L300 238 L300 486 L258 486 Z" fill="url(#at-gores)" opacity=".14"/>
          <!-- celana -->
          <path d="M256 486 L300 486 L300 590 L294 606 L292 700 L226 700 C230 640, 244 560, 256 486 Z" fill="url(#at-celana)"/>
          <path d="M256 486 C244 560, 230 640, 226 700" fill="none" stroke="#8f8a80" stroke-width="1.6" opacity=".6"/>
          <path d="M244 560 l6 110" stroke="{A}" stroke-width="5"/>
        </g>'''

    tengah = f'''<g>
          <!-- leher -->
          <path d="M276 236 C278 252, 280 262, 282 272 L318 272 C320 262, 322 252, 324 236 Z" fill="url(#at-wajah)"/>
          <path d="M284 244 L298 268 M316 244 L302 268" stroke="#0b0b0b" stroke-width="2" opacity=".5"/>
          <!-- kepala -->
          <ellipse cx="300" cy="200" rx="31" ry="40" fill="url(#at-wajah)"/>
          <ellipse cx="270" cy="206" rx="6" ry="11" fill="#5c5953"/>
          <ellipse cx="330" cy="206" rx="6" ry="11" fill="#3b3936"/>
          <path d="M270 190 C268 160, 290 152, 300 152 C312 152, 332 160, 330 190 C326 176, 316 168, 300 168 C286 168, 274 176, 270 190 Z" fill="#111"/>
          <path d="M271 188 C270 166, 286 156, 300 155" fill="none" stroke="#d8d2c5" stroke-width="1.6" opacity=".7"/>
          <!-- wajah dalam bayangan, hanya disentuh cahaya tepi -->
          <path d="M270 196 C270 224, 282 240, 300 240" fill="none" stroke="#d8d2c5" stroke-width="1.8" opacity=".75"/>
          <path d="M330 196 C330 224, 318 240, 300 240" fill="none" stroke="#d8d2c5" stroke-width="1.8" opacity=".75"/>
          <path d="M300 206 v14" stroke="#6b665e" stroke-width="1.2" opacity=".45"/>
          <!-- garis tengah badan -->
          <path d="M300 300 V478" stroke="#0b0b0b" stroke-width="2.2" opacity=".6"/>
          <path d="M276 400 h48 M278 430 h44" stroke="#0b0b0b" stroke-width="2.4" opacity=".55"/>
          <!-- sabuk merah -->
          <rect x="252" y="474" width="96" height="22" rx="3" fill="{A}"/>
          <rect x="252" y="474" width="96" height="6" rx="3" fill="#e46b84" opacity=".45"/>
          <rect x="288" y="477" width="24" height="16" rx="2" fill="none" stroke="#e9e4d8" stroke-width="2"/>
        </g>'''

    isi = f'''<defs>
        {chr(10).join(G)}
      </defs>
      <rect width="600" height="700" fill="url(#at-sorot)"/>
      <rect width="600" height="700" fill="url(#at-titik)" mask="url(#at-titik-masker)" opacity=".09"/>
      <g opacity=".14" style="color:#d8d2c5;--latar-il:transparent;--arsir:none;--aksen-il:transparent">
        <use href="#il-rak" x="-40" y="300" width="300" height="230"/>
        <use href="#il-rak" x="380" y="320" width="280" height="215"/>
      </g>
      <ellipse cx="360" cy="150" rx="240" ry="190" fill="#d8d2c5" opacity=".05"/>
      <g transform="translate(70 -30) scale(1.2)">
        {kiri}
        <use href="#at-kiri" transform="translate(600 0) scale(-1 1)"/>
        {tengah}
      </g>
      <rect width="600" height="700" fill="url(#at-vinyet)"/>
      <rect width="600" height="700" filter="url(#at-butir)" opacity=".07"/>'''
    return f'<symbol id="il-atlet" viewBox="0 0 600 700">\n      {isi}\n    </symbol>'


# ---------------------------------------------------------------------------
# 4. Tulis ke index.html dan ekspor file .svg mandiri
# ---------------------------------------------------------------------------
MULAI, SELESAI = "<!-- VEKTOR:mulai -->", "<!-- VEKTOR:selesai -->"

TEMA = {
    "terang": {"garis": "#121212", "latar": "#f4f1ea", "aksen": "#b3223f", "arsir": "#121212"},
    "gelap": {"garis": "#e6e2d8", "latar": "#121212", "aksen": "#b3223f", "arsir": "#e6e2d8"},
}


def tulis_index() -> str:
    html = INDEX.read_text(encoding="utf-8")
    blok = f"{MULAI}\n    {ruang()}\n\n    {rakhalter()}\n\n    {atlet()}\n    {SELESAI}"
    if MULAI in html:
        html = re.sub(re.escape(MULAI) + r".*?" + re.escape(SELESAI), lambda _: blok, html, flags=re.S)
    else:
        html = html.replace("    <!-- Ikon kartu harga -->", f"    {blok}\n\n    <!-- Ikon kartu harga -->", 1)
    INDEX.write_text(html, encoding="utf-8")
    return html


def ekspor(html: str) -> list:
    KELUAR.mkdir(parents=True, exist_ok=True)
    hasil = []
    for m in re.finditer(r'<symbol id="(il-[a-z]+)" viewBox="([^"]+)">(.*?)</symbol>', html, flags=re.S):
        nama, vb, isi = m.group(1), m.group(2), m.group(3)
        # barcode kartu diisi JS di halaman; di file mandiri digambar statis
        if "class=\"barcode\"" in isi:
            batang, x, seed = [], 42.0, 7
            while x < 230:
                seed = (seed * 9301 + 49297) % 233280
                lebar = 1 + seed % 3
                batang.append(f'<rect x="{f(x)}" y="108" width="{lebar}" height="30"/>')
                x += lebar + 1 + (seed >> 3) % 3
            isi = re.sub(r'<g class="barcode"[^>]*></g>',
                         '<g style="fill:currentColor" stroke="none">' + "".join(batang) + "</g>", isi)
        for tema, w in TEMA.items():
            pola = (f'<pattern id="arsir" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
                    f'<line x1="0" y1="0" x2="0" y2="6" stroke="{w["arsir"]}" stroke-width="1.1"/></pattern>'
                    f'<pattern id="arsir-rapat" width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
                    f'<line x1="0" y1="0" x2="0" y2="3.5" stroke="{w["arsir"]}" stroke-width=".9"/></pattern>')
            svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" '
                   f'style="color:{w["garis"]};background:{w["latar"]};'
                   f'--latar-il:{w["latar"]};--aksen-il:{w["aksen"]};--arsir:url(#arsir);--arsir-rapat:url(#arsir-rapat)">'
                   f'<defs>{pola}</defs>'
                   f'<rect width="100%" height="100%" fill="{w["latar"]}"/>{isi}</svg>\n')
            # var() tidak dipahami semua editor vektor: ganti ke nilai jadi
            svg_jadi = (svg.replace("var(--latar-il,#f4f1ea)", w["latar"])
                           .replace("var(--aksen-il,#b3223f)", w["aksen"])
                           .replace("var(--arsir,url(#arsir))", "url(#arsir)")
                           .replace("var(--arsir-rapat,url(#arsir-rapat))", "url(#arsir-rapat)")
                           .replace("currentColor", w["garis"]))
            p = KELUAR / f"{nama[3:]}-{tema}.svg"
            p.write_text(svg_jadi, encoding="utf-8")
            hasil.append(p)
    return hasil


def main() -> None:
    html = tulis_index()
    for p in ekspor(html):
        print(f"{p.relative_to(AKAR)}  {p.stat().st_size / 1024:.1f} kB")


if __name__ == "__main__":
    main()
