# Wave Length's two spreads on Editorial's page, flat, as printed: the letter Q (its grid, and the letter
# finished) and the alphabet. Run from the repo's root: python3 tools/editorial/wave.py FOLDER_OF_THE_BOOK'S_PAGES
import glob
import sys
from PIL import Image

H = 2048
for name, pages in (('q', (54, 55)), ('az', (76, 77))):
    half = []
    for n in pages:
        im = Image.open(glob.glob(f'{sys.argv[1]}/19011868*_page-{n:04d}.jpg')[0]).convert('RGB')
        half.append(im.resize((round(im.width * H / im.height), H), Image.LANCZOS))
    out = Image.new('RGB', (half[0].width + half[1].width, H))
    out.paste(half[0], (0, 0))
    out.paste(half[1], (half[0].width, 0))
    out.save(f'assets/images/pieces/editorial-wave-{name}.jpg', quality=90)
    print(name, out.size)
