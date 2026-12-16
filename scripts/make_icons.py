"""Nudge 앱 아이콘 PNG 를 만들어요 (외부 라이브러리 없이).
파란 그라데이션 바탕 + 흰색 상승 막대 3개.  python3 scripts/make_icons.py"""
import os
import struct
import zlib

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "icons")


def png(path, w, h, px):
    raw = b"".join(b"\x00" + bytes(px[y * w * 4:(y + 1) * w * 4]) for y in range(h))

    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)

    data = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0))
    data += chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(data)


def lerp(a, b, t):
    return a + (b - a) * t


def rounded_inside(x, y, x0, y0, x1, y1, r):
    if x < x0 or x > x1 or y < y0 or y > y1:
        return 0.0
    cx = min(max(x, x0 + r), x1 - r)
    cy = min(max(y, y0 + r), y1 - r)
    d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
    return max(0.0, min(1.0, r - d + 0.5))


def make(size, corner, scale):
    """corner: 바탕 모서리 반경 비율 (0이면 꽉 찬 사각형), scale: 막대 그림 크기 비율"""
    px = bytearray(size * size * 4)
    top = (143, 185, 251)  # #8fb9fb
    bot = (27, 100, 218)  # #1b64da
    s = size
    # 막대 3개 (0~1 좌표, 가운데 기준으로 scale)
    bars = [(0.20, 0.58), (0.42, 0.44), (0.64, 0.28)]
    bw, bottom = 0.16, 0.76
    for y in range(s):
        for x in range(s):
            u, v = (x + 0.5) / s, (y + 0.5) / s
            a = rounded_inside(x + 0.5, y + 0.5, 0, 0, s, s, corner * s) if corner else 1.0
            t = min(1.0, max(0.0, (u * 0.35 + v * 0.65)))
            r, g, b = (lerp(top[i], bot[i], t) for i in range(3))
            # 은은한 하이라이트
            hl = max(0.0, 1 - (((u - 0.25) ** 2 + (v - 0.15) ** 2) ** 0.5) / 0.45) * 0.25
            r, g, b = (c + (255 - c) * hl for c in (r, g, b))
            # 막대
            uu, vv = 0.5 + (u - 0.5) / scale, 0.5 + (v - 0.5) / scale
            cov = 0.0
            for bx, by in bars:
                cov = max(cov, rounded_inside(uu * s, vv * s, bx * s, by * s, (bx + bw) * s, bottom * s, 0.04 * s))
            r, g, b = (lerp(c, 255, cov) for c in (r, g, b))
            i = (y * s + x) * 4
            px[i:i + 4] = bytes((int(r), int(g), int(b), int(255 * a)))
    return px


os.makedirs(OUT, exist_ok=True)
for name, size, corner, scale in [
    ("icon-192.png", 192, 0.22, 1.0),
    ("icon-512.png", 512, 0.22, 1.0),
    ("icon-maskable-512.png", 512, 0, 0.78),
    ("apple-touch-icon.png", 180, 0, 0.92),
]:
    png(os.path.join(OUT, name), size, size, make(size, corner, scale))
    print("wrote", name)
