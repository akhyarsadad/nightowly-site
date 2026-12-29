"""The dry-ink specks that move over the prints on the landing page: a seamless tile, only alpha (the page gives the
colour). python3 tools/print/specks.py"""
import random
from pathlib import Path
from PIL import Image, ImageFilter

N = 420
random.seed(29)
src = Image.new("L", (N, N))
src.putdata([random.randrange(256) for _ in range(N * N)])
big = Image.new("L", (N * 3, N * 3))
for x in range(3):
    for y in range(3):
        big.paste(src, (x * N, y * N))
soft = big.filter(ImageFilter.GaussianBlur(0.9)).crop((N, N, 2 * N, 2 * N))
alpha = soft.point(lambda v: 0 if v < 163 else min(255, (v - 163) * 22))
tile = Image.new("RGBA", (N, N), (0, 0, 0, 0))
tile.putalpha(alpha)
out = Path(__file__).resolve().parents[2] / "site/dutchy/img/print/specks.webp"
tile.save(out, lossless=False, quality=1, alpha_quality=60, method=6)
print(out.stat().st_size, sum(1 for v in alpha.getdata() if v) / N / N)
