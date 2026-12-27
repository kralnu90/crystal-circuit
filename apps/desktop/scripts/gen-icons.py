"""Make the Windows and Mac icons (build/icon.ico, build/icon-mac.png) from the game's icons/icon-512.png.
Run from apps/desktop:  npm run icons   (needs Python 3 with Pillow)
The picture behind the Mac disk image (build/dmg-background.png and @2x) is a screenshot of scripts/dmg-background.html
at 660 x 480, at 1x and 2x."""
from pathlib import Path
from PIL import Image, ImageDraw

APP = Path(__file__).resolve().parent.parent
SRC = Image.open(APP.parent.parent / 'icons/icon-512.png').convert('RGBA')
LANCZOS = Image.Resampling.LANCZOS


def rounded(size, radius):
    """The icon at `size` pixels with rounded corners (drawn at 4x, so the edge is smooth)."""
    mask = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size * 4 - 1, size * 4 - 1), radius * 4, fill=255)
    out = SRC.resize((size, size), LANCZOS)
    out.putalpha(mask.resize((size, size), LANCZOS))
    return out


# Windows: every size Explorer, the taskbar and the Start menu ask for, each scaled from the original.
sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256]
imgs = [rounded(n, max(2, round(n * .14))) for n in sizes]
imgs[-1].save(APP / 'build/icon.ico', sizes=[(n, n) for n in sizes], append_images=imgs[:-1])

# Mac: Apple's icon grid, an 824 px rounded square in the middle of a clear 1024 px canvas.
mac = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
mac.paste(rounded(824, 185), (100, 100))
mac.save(APP / 'build/icon-mac.png')
print('icons written')
