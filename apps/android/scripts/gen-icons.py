"""Make the Android launcher icons and splash screens from the game's icons/.
Run from apps/android:  npm run icons   (needs Python 3 with Pillow)"""
from pathlib import Path
from PIL import Image, ImageDraw

APP = Path(__file__).resolve().parent.parent
RES = APP / 'android/app/src/main/res'
GAME = APP.parent.parent
SRC = Image.open(GAME / 'icons/icon-512.png').convert('RGBA')        # square icon (older launchers)
MASK = Image.open(GAME / 'icons/maskable-512.png').convert('RGBA')   # full-bleed, artwork inside the safe zone
BG = (0x07, 0x09, 0x16, 255)
LANCZOS = Image.Resampling.LANCZOS

for name, s in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
    d = RES / f'mipmap-{name}'
    n = round(48 * s)
    SRC.resize((n, n), LANCZOS).save(d / 'ic_launcher.png')
    r = SRC.resize((n, n), LANCZOS)
    mask = Image.new('L', (n * 4, n * 4), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, n * 4 - 1, n * 4 - 1), fill=255)
    out = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    out.paste(r, (0, 0), mask.resize((n, n), LANCZOS))
    out.save(d / 'ic_launcher_round.png')
    # Adaptive icon: the maskable icon fills the whole 108dp foreground (its artwork already sits in the safe zone).
    fg = round(108 * s)
    MASK.resize((fg, fg), LANCZOS).save(d / 'ic_launcher_foreground.png')

for p in RES.glob('drawable*/splash.png'):
    w, h = Image.open(p).size
    img = Image.new('RGBA', (w, h), BG)
    size = min(w, h) // 3
    ic = MASK.resize((size, size), LANCZOS)
    img.paste(ic, ((w - size) // 2, (h - size) // 2))
    img.convert('RGB').save(p)

(RES / 'values/ic_launcher_background.xml').write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#213388</color>\n</resources>\n')
print('icons and splash screens written')
