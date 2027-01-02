"""Makes every logo and icon file from brand/travvy-logo.png. Needs Pillow and numpy: python3 brand/make.py"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
PUBLIC, APP = ROOT / "frontend/public", ROOT / "frontend/src/app"
ANDROID = ROOT / "mobile/android/app/src/main/res"
IOS = ROOT / "mobile/ios/App/App/Assets.xcassets"

src = np.asarray(Image.open(ROOT / "brand/travvy-logo.png").convert("RGB")).astype(float)
# every blue in the logo has almost no red, so red tells how much white shows through
alpha = np.clip((250 - src[..., 0]) / 250, 0, 1)
alpha[alpha < 0.06] = 0
a = np.maximum(alpha, 1e-3)[..., None]
colour = np.clip((src - (1 - a) * 255) / a, 0, 255)


def image(rgb, al):
    return Image.fromarray(np.dstack([rgb, al * 255]).round().astype("uint8"), "RGBA")


full = image(colour, alpha)
# for dark backgrounds: the dark blues turn white, the bright blue stays
light = np.clip((150 - colour[..., 1]) / 60, 0, 1)[..., None]
on_dark = image(colour * (1 - light) + 255 * light, alpha)

# the T on its own: its three ribbons, each found from a point inside it
mask = Image.fromarray((alpha > 0.3).astype("uint8") * 255).convert("L")
for seed in [(300, 350), (330, 440), (280, 620)]:
    assert mask.getpixel(seed) == 255, seed
    ImageDraw.floodfill(mask, seed, 128)
part = np.asarray(mask) == 128
near = part.copy()  # two pixels more, for the soft edge
for axis in (0, 1):
    for d in (-2, -1, 1, 2):
        near |= np.roll(part, d, axis)
mark = image(colour, np.where(near, alpha, 0))
mark = mark.crop(mark.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox())
box = full.getbbox()
full, on_dark = full.crop(box), on_dark.crop(box)


def fit(im, width):
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


def tile(path, size, share, back=None, radius=0.0, art=mark):
    """`art` centred on a square (or w, h); `share` is how much of the width it fills."""
    w, h = size if isinstance(size, tuple) else (size, size)
    k = 4 if radius else 1
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    if back:
        shape = Image.new("L", (w * k, h * k), 0)
        ImageDraw.Draw(shape).rounded_rectangle((0, 0, w * k - 1, h * k - 1), radius * w * k, fill=255)
        out.paste(Image.new("RGBA", (w, h), back), (0, 0), shape.resize((w, h), Image.LANCZOS))
    im = fit(art, round(w * share))
    out.alpha_composite(im, ((w - im.width) // 2, (h - im.height) // 2))
    (out if not back or radius else out.convert("RGB")).save(path, optimize=True)


WHITE = (255, 255, 255, 255)
(PUBLIC / "brand").mkdir(exist_ok=True)
fit(full, 640).save(PUBLIC / "brand/logo.png", optimize=True)
fit(on_dark, 640).save(PUBLIC / "brand/logo-light.png", optimize=True)
tile(APP / "icon.png", 96, 1)
tile(APP / "apple-icon.png", 180, 0.76, WHITE)
tile(APP / "opengraph-image.png", (1200, 630), 0.72, WHITE, art=full)
tile(PUBLIC / "icons/icon-192.png", 192, 0.76, WHITE, 0.22)
tile(PUBLIC / "icons/icon-512.png", 512, 0.76, WHITE, 0.22)
tile(PUBLIC / "icons/maskable-512.png", 512, 0.6, WHITE)
for name, k in [("mdpi", 1), ("hdpi", 1.5), ("xhdpi", 2), ("xxhdpi", 3), ("xxxhdpi", 4)]:
    d = ANDROID / f"mipmap-{name}"
    tile(d / "ic_launcher_foreground.png", int(108 * k), 0.46)
    tile(d / "ic_launcher.png", int(48 * k), 0.76, WHITE, 0.22)
    tile(d / "ic_launcher_round.png", int(48 * k), 0.66, WHITE, 0.5)
tile(IOS / "AppIcon.appiconset/AppIcon-512@2x.png", 1024, 0.76, WHITE)
tile(IOS / "Splash.imageset/splash.png", 1366, 0.3, WHITE, art=full)
