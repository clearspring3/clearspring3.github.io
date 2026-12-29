"""Generate ClearSpring Research Lab V3 brand assets.

Exact 3D Hyperbolic Astroid (Octahedral Superquadric, p = 2/3):
  |x|^(2/3) + |y|^(2/3) + |z|^(2/3) = 1
  x = cos^3(u) cos^3(v),  y = sin^3(u) cos^3(v),  z = sin^3(v)

Six razor-sharp mathematical cusps and eight sweeping concave hyperbolic faces,
rendered as fine optical stippled meridian caustics in alabaster & palladium.
"""

import math
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets")
os.makedirs(OUT_DIR, exist_ok=True)


def rot3(x, y, z, rx=0.46, ry=0.62, rz=0.22):
    cx, sx = math.cos(rx), math.sin(rx)
    y, z = y * cx - z * sx, y * sx + z * cx
    cy, sy = math.cos(ry), math.sin(ry)
    x, z = x * cy + z * sy, -x * sy + z * cy
    cz, sz = math.cos(rz), math.sin(rz)
    x, y = x * cz - y * sz, x * sz + y * cz
    return x, y, z


def astroid_point(u, v):
    cu, su = math.cos(u), math.sin(u)
    cv, sv = math.cos(v), math.sin(v)
    cv3 = cv * cv * cv
    x = (cu * cu * cu) * cv3
    y = (su * su * su) * cv3
    z = sv * sv * sv
    return x, y, z


def render_astroid_png(size, transparent=False, bg=(5, 5, 6)):
    ss = 2
    W = size * ss
    buf_r = [0.0] * (W * W)
    buf_g = [0.0] * (W * W)
    buf_b = [0.0] * (W * W)
    buf_a = [0.0] * (W * W)

    state = 81913
    def rnd():
        nonlocal state
        state = (state * 1664525 + 1013904223) & 0xFFFFFFFF
        return state / 4294967296.0

    cx0, cy0 = W * 0.5, W * 0.5
    scale = W * 0.435

    def splat(sx, sy, cr, cg, cb, intensity, rad_px):
        ix0 = max(1, int(sx - rad_px * 1.9))
        ix1 = min(W - 2, int(sx + rad_px * 1.9))
        iy0 = max(1, int(sy - rad_px * 1.9))
        iy1 = min(W - 2, int(sy + rad_px * 1.9))
        inv2 = 1.0 / (2.0 * (rad_px * 0.68) ** 2)
        for iy in range(iy0, iy1 + 1):
            dy = iy - sy
            row = iy * W
            for ix in range(ix0, ix1 + 1):
                dx = ix - sx
                w = math.exp(-(dx * dx + dy * dy) * inv2)
                if w > 0.015:
                    idx = row + ix
                    buf_r[idx] += cr * w
                    buf_g[idx] += cg * w
                    buf_b[idx] += cb * w
                    buf_a[idx] += intensity * w

    # 1. Primary longitude meridians on the 3D Hyperbolic Astroid (crisp cusped ridges + luminous concave sails)
    n_u = 48
    n_v = 160 if size >= 256 else 100
    for iu in range(n_u):
        u = (iu / n_u) * 2.0 * math.pi
        is_ridge = (iu % 12 == 0)  # The 4 primary concave ridge arcs meeting all 6 cusps
        for iv in range(n_v):
            v = -math.pi * 0.5 + (iv / (n_v - 1)) * math.pi
            px, py, pz = astroid_point(u, v)
            x, y, z = rot3(px, py, pz)
            persp = 1.0 / (1.0 - z * 0.24)
            sx = cx0 + x * scale * persp
            sy = cy0 + y * scale * persp

            r_norm = math.sqrt(px * px + py * py + pz * pz)
            cusp_boost = 0.65 + 0.80 * (r_norm ** 1.2)
            depth = max(0.18, min(1.40, 0.78 + 0.56 * z))
            ridge_mul = 1.55 if is_ridge else 0.92
            inten = depth * cusp_boost * ridge_mul * (0.48 if size >= 256 else 0.62)

            # Subtle palladium warmth on the 4 primary concave ridges; pure optical alabaster elsewhere
            if is_ridge:
                cr, cg, cb = 0.99 * inten, 0.94 * inten, 0.85 * inten
            else:
                cr, cg, cb = 0.96 * inten, 0.96 * inten, 0.95 * inten

            rad_px = (1.05 + 0.55 * max(0.0, z)) * (W / 512.0) * (1.22 if is_ridge else 0.92)
            splat(sx, sy, cr, cg, cb, inten, rad_px)

    # 2. Latitude contour rings across the concave diamond faces
    n_lat = 15
    n_lon = 160 if size >= 256 else 100
    for il in range(1, n_lat):
        v = -math.pi * 0.44 + (il / n_lat) * math.pi * 0.88
        is_eq = (il == n_lat // 2)
        for j in range(n_lon):
            u = (j / n_lon) * 2.0 * math.pi
            px, py, pz = astroid_point(u, v)
            x, y, z = rot3(px, py, pz)
            persp = 1.0 / (1.0 - z * 0.24)
            sx = cx0 + x * scale * persp
            sy = cy0 + y * scale * persp
            depth = max(0.12, min(1.25, 0.66 + 0.54 * z))
            inten = depth * (0.72 if is_eq else 0.34) * (0.45 if size >= 256 else 0.55)
            cr, cg, cb = (0.98 * inten, 0.93 * inten, 0.84 * inten) if is_eq else (0.94 * inten, 0.95 * inten, 0.96 * inten)
            rad_px = (0.95 + 0.45 * max(0.0, z)) * (W / 512.0)
            splat(sx, sy, cr, cg, cb, inten, rad_px)

    # 3. Delicate tilted orbital astrolabe horizon ring (subtle spatial frame)
    n_ring = 360 if size >= 256 else 200
    for k in range(n_ring):
        a = (k / n_ring) * 2.0 * math.pi
        rx0, ry0, rz0 = 0.92 * math.cos(a), 0.92 * math.sin(a), 0.0
        # Tilt sharply across the astroid
        x, y, z = rot3(rx0, ry0, rz0, rx=1.18, ry=-0.42, rz=0.32)
        persp = 1.0 / (1.0 - z * 0.24)
        sx = cx0 + x * scale * persp
        sy = cy0 + y * scale * persp
        depth = max(0.10, min(1.0, 0.50 + 0.50 * z))
        inten = depth * 0.38
        splat(sx, sy, 0.96 * inten, 0.90 * inten, 0.80 * inten, inten, 0.95 * (W / 512.0))

    img = Image.new("RGBA", (W, W), (0, 0, 0, 0) if transparent else (*bg, 255))
    px_out = img.load()
    for y in range(W):
        row = y * W
        for x in range(W):
            idx = row + x
            if buf_a[idx] <= 0.001:
                continue
            r = 1.0 - math.exp(-buf_r[idx] * 1.55)
            g = 1.0 - math.exp(-buf_g[idx] * 1.55)
            b = 1.0 - math.exp(-buf_b[idx] * 1.55)
            if transparent:
                al = min(1.0, max(r, g, b) * 1.15)
                if al > 0.004:
                    px_out[x, y] = (
                        int(min(255, (r / al) * 255)),
                        int(min(255, (g / al) * 255)),
                        int(min(255, (b / al) * 255)),
                        int(min(255, al * 255)),
                    )
            else:
                px_out[x, y] = (
                    int(min(255, bg[0] + (255 - bg[0]) * r)),
                    int(min(255, bg[1] + (255 - bg[1]) * g)),
                    int(min(255, bg[2] + (255 - bg[2]) * b)),
                    255,
                )
    return img.resize((size, size), Image.Resampling.LANCZOS)


def render_astroid_svg(filename, size=144, with_bg=True):
    cx0, cy0 = size * 0.5, size * 0.5
    scale = size * (0.41 if with_bg else 0.45)
    segs = []

    # 20 longitude meridians + 7 latitude contours
    for iu in range(20):
        u = (iu / 20.0) * 2.0 * math.pi
        is_ridge = (iu % 5 == 0)
        pts = []
        for iv in range(44):
            v = -math.pi * 0.5 + (iv / 43.0) * math.pi
            px, py, pz = astroid_point(u, v)
            x, y, z = rot3(px, py, pz)
            p = 1.0 / (1.0 - z * 0.24)
            pts.append((cx0 + x * scale * p, cy0 + y * scale * p, z))
        for k in range(len(pts) - 1):
            x1, y1, z1 = pts[k]
            x2, y2, z2 = pts[k + 1]
            segs.append((0.5 * (z1 + z2), x1, y1, x2, y2, is_ridge))

    segs.sort(key=lambda t: t[0])
    lines = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">']
    if with_bg:
        lines.append(f'  <rect width="{size}" height="{size}" rx="28" fill="#050506"/>')
    lines.append('  <g fill="none" stroke-linecap="round">')
    for zm, x1, y1, x2, y2, is_ridge in segs:
        d = max(0.0, min(1.0, (zm + 0.95) / 1.9))
        op = (0.28 + 0.70 * d) if is_ridge else (0.10 + 0.55 * (d ** 1.3))
        sw = (0.75 + 0.85 * d) if is_ridge else (0.45 + 0.55 * d)
        col = "#e5d7be" if is_ridge else "#f5f4f0"
        lines.append(f'    <line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{col}" stroke-opacity="{op:.2f}" stroke-width="{sw:.2f}"/>')
    lines.append('  </g>')
    lines.append('</svg>')
    with open(os.path.join(OUT_DIR, filename), "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


def render_og_card(art_img):
    W, H = 1200, 630
    bg = (5, 5, 6)
    card = Image.new("RGBA", (W, H), (*bg, 255))
    art = art_img.resize((470, 470), Image.Resampling.LANCZOS)
    card.alpha_composite(art, (685, 80))

    def get_font(size, bold=False):
        cands = (
            ["C:/Windows/Fonts/segoeuib.ttf", "C:/Windows/Fonts/arialbd.ttf"]
            if bold
            else ["C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf"]
        )
        for p in cands:
            if os.path.exists(p):
                return ImageFont.truetype(p, size)
        return ImageFont.load_default()

    draw = ImageDraw.Draw(card)
    draw.text((84, 134), "CLEARSPRING RESEARCH LAB", fill=(214, 199, 174, 255), font=get_font(20, False))
    draw.text((84, 180), "Formal intelligence &\nquantum discovery.", fill=(245, 244, 240, 255), font=get_font(62, True))
    draw.text(
        (84, 354),
        "Verified quantum circuits, bare-metal Z3 superoptimizers,\nand zero-RAG weight-space systems.",
        fill=(164, 163, 158, 255),
        font=get_font(24, False),
    )
    draw.line((84, 468, 595, 468), fill=(36, 36, 36, 255), width=1)
    draw.text((84, 492), "QArena #1 Worldwide  ·  30G 57S 2B  ·  90 Public Records", fill=(224, 223, 218, 255), font=get_font(19, False))
    card.convert("RGB").save(os.path.join(OUT_DIR, "og-card.png"), optimize=True)


if __name__ == "__main__":
    print("Rendering 3D Hyperbolic Astroid PNGs...")
    a512 = render_astroid_png(512, transparent=True)
    a512.save(os.path.join(OUT_DIR, "astroid-512.png"), optimize=True)
    a512.resize((144, 144), Image.Resampling.LANCZOS).save(os.path.join(OUT_DIR, "astroid-144.png"), optimize=True)
    a512.resize((72, 72), Image.Resampling.LANCZOS).save(os.path.join(OUT_DIR, "astroid-72.png"), optimize=True)
    render_astroid_png(144, transparent=False).save(os.path.join(OUT_DIR, "astroid-icon-144.png"), optimize=True)

    print("Rendering 3D Hyperbolic Astroid SVGs...")
    render_astroid_svg("astroid-icon.svg", size=144, with_bg=True)
    render_astroid_svg("astroid-mark.svg", size=144, with_bg=False)

    print("Rendering V3 OG card...")
    render_og_card(a512)
    print("V3 brand assets generated successfully!")
