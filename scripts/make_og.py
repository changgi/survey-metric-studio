#!/usr/bin/env python3
"""공유 카드(og.png 1200×630)와 아이콘을 만든다 — 화면과 같은 팔레트, Pillow 만으로.

실행: python scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
ASSETS.mkdir(exist_ok=True)

FONT_BOLD = [
    "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf",
    "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf",
    "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf",
    "/usr/share/fonts/truetype/nanum/NanumGothic.ttf",
]
FONT_SANS = [
    "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf",
    "/usr/share/fonts/truetype/nanum/NanumGothic.ttf",
]

NAVY = (11, 22, 38)
NAVY2 = (16, 32, 58)
LINE = (34, 52, 79)
ON = (232, 238, 247)
MUT = (159, 176, 198)
MINT = (95, 211, 196)
S5 = (11, 107, 99)
S4 = (46, 158, 143)
S3 = (201, 162, 39)
ROSE = (255, 179, 166)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size):
    return _font(FONT_SANS, size)


def bold(size):
    return _font(FONT_BOLD, size)


def make_og(path: pathlib.Path) -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), NAVY)
    d = ImageDraw.Draw(img)

    # 그리드 결
    for x in range(0, W, 40):
        d.line([(x, 0), (x, H)], fill=(14, 27, 45), width=1)
    for y in range(0, H, 40):
        d.line([(0, y), (W, y)], fill=(14, 27, 45), width=1)

    # 상단 강조 띠
    d.rectangle([0, 0, W, 6], fill=MINT)

    # 브랜드
    d.rounded_rectangle([64, 52, 100, 88], 7, fill=(16, 74, 69), outline=(95, 211, 196), width=1)
    for i, (bx, bh) in enumerate([(70, 10), (80, 17), (90, 23)]):
        d.rounded_rectangle([bx, 82 - bh, bx + 5, 80], 1, fill=MINT)
    d.text((114, 52), "Metric", font=bold(30), fill=(255, 255, 255))
    d.text((116, 88), "만족도 설문 다지표 분석", font=sans(17), fill=MUT)

    # 제목
    d.text((64, 152), "같은 데이터,", font=bold(60), fill=(255, 255, 255))
    d.text((64, 224), "다른 점수", font=bold(60), fill=MINT)

    d.text((66, 316), "5점 환산은 「보통」에 50점을 줍니다. 부정이 0명이어도 점수가 깎이고,", font=sans(21), fill=(201, 214, 230))
    d.text((66, 350), "보통이 몰린 문항은 70점대로 보입니다. 네 지표를 나란히 놓으면 그 간격이 보입니다.", font=sans(21), fill=MUT)

    # 왼쪽: 지표 카드
    cards = [("5점 환산", "70.31", ON), ("Top-2 Box", "40.63", ROSE), ("NSS", "40.63", MINT)]
    x = 66
    for label, value, color in cards:
        d.rounded_rectangle([x, 412, x + 208, 520], 8, fill=NAVY2, outline=LINE, width=1)
        d.text((x + 18, 428), label, font=sans(16), fill=MUT)
        d.text((x + 18, 458), value, font=bold(36), fill=color)
        x += 222

    # 오른쪽: 분포 막대 + 해석
    bx, by, bw = 880, 412, 256
    d.text((bx, 386), "Q4 운영 시간 적절성 · 64명", font=sans(15), fill=MUT)
    segs = [(10.9, S5), (29.7, S4), (59.4, S3)]
    cx = bx
    for w, color in segs:
        ww = int(bw * w / 100)
        d.rectangle([cx, by, cx + ww, by + 16], fill=color)
        cx += ww
    d.text((bx, by + 28), "매우 만족 10.9 · 만족 29.7 · 보통 59.4%", font=sans(15), fill=MUT)
    d.text((bx, by + 58), "보통 38명 · 부정 0명", font=sans(15), fill=ON)

    d.text((64, 572), "MIT License · 외부 CDN 0 · 자료 전송 없음", font=sans(17), fill=(120, 138, 160))
    d.text((1136, 572), "changgi.github.io/survey-metric-studio", font=sans(17), fill=MUT, anchor="ra")

    img.save(path, "PNG", optimize=True)


def make_icons() -> None:
    for size, name in ((180, "apple-touch-icon.png"), (32, "favicon-32.png")):
        img = Image.new("RGB", (size, size), (10, 32, 30))
        d = ImageDraw.Draw(img)
        pad = max(1, size // 16)
        d.rounded_rectangle([pad, pad, size - pad - 1, size - pad - 1], radius=max(2, size // 7), outline=MINT, width=max(1, size // 28))
        bars = [(0.30, 0.34), (0.45, 0.52), (0.60, 0.72)]
        bw = max(3, size // 8)
        for fx, fh in bars:
            x0 = int(size * fx)
            y0 = int(size * (0.82 - fh * 0.52))
            d.rounded_rectangle([x0, y0, x0 + bw, int(size * 0.82)], radius=max(1, size // 32), fill=MINT)
        img.save(ASSETS / name, "PNG", optimize=True)


if __name__ == "__main__":
    make_og(ROOT / "og.png")
    make_icons()
    print("og.png", (ROOT / "og.png").stat().st_size // 1024, "KB")
    print("icons ok")
