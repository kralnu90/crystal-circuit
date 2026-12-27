"""Print small copies of a folder's screenshots into the build log (work branches only), so they can be looked at without
downloading the build's files. Usage: python shots-to-log.py <folder>   (needs Pillow)"""
import base64, glob, io, os, sys
from PIL import Image

for f in sorted(glob.glob(os.path.join(sys.argv[1], '*.png'))):
    im = Image.open(f).convert('RGB')
    im.thumbnail((900, 900))
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=60)
    print('SHOT', os.path.basename(f), base64.b64encode(b.getvalue()).decode())
