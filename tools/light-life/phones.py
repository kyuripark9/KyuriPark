"""Light Life's phones, whole in vectors: assets/images/light-life/phone-make|health|routine.svg, from phones.mjs's
PDFs. The phone stands where it did in the pictures before them (tools/tile-stage/phone.py): its screen 540 wide
at 330, 164.5 in 1200 x 1500. Needs pymupdf.   python phones.py DIR"""
import math
import os
import re
import sys

import pymupdf

GROUND = "#fefdfb"


def fade(core, edge, start, end, rim):
    """screens.css .glow as a gradient's stops: core to start, then a cosine to edge at end, cut at the rim."""
    a, b = ([int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in (core, edge))
    out = [f'<stop offset="{start / rim:.3f}" stop-color="{core}"/>']
    for i in range(1, 13):
        at = start + (rim - start) * i / 12
        t = .5 - .5 * math.cos(math.pi * min(1, (at - start) / (end - start)))
        out.append(f'<stop offset="{at / rim:.3f}" stop-color="rgb({",".join(str(round(p + (q - p) * t)) for p, q in zip(a, b))})"/>')
    return "".join(out)


def glint(name, x, y, strength):
    """A short, thin, bright light on the glass's corner, as on the watch beside it (watch_tone.py)."""
    stops = "".join(f'<stop offset="{i / 10}" stop-color="#fffbf5" stop-opacity="{strength * (.5 + .5 * math.cos(math.pi * i / 10)) ** 1.3:.3f}"/>' for i in range(11))
    return f'<radialGradient id="{name}" gradientUnits="userSpaceOnUse" cx="{x}" cy="{y}" r="112">{stops}</radialGradient>'


# the lamp of screens/make.html, in its 390 x 844: its head's sky, its glass at 60%, its base's amber at 70%
LAMP = f'''<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#3a3d45"/><stop offset="1" stop-color="#5c5a57"/></linearGradient>
<radialGradient id="sun" gradientUnits="userSpaceOnUse" cx="284.7" cy="369.2" r="305"><stop stop-color="#ffe2b2" stop-opacity=".42"/><stop offset=".3" stop-color="#ffe2b2" stop-opacity=".16"/><stop offset=".6" stop-color="#ffe2b2" stop-opacity="0"/></radialGradient>
<radialGradient id="glass">{fade("#ffffff", "#d6d6d1", .12, 1.20, .893)}</radialGradient>
<radialGradient id="amber" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="118" gradientTransform="translate(195 638.2) scale(1 .698)">{fade("#ee8a00", "#f8c491", .14, 1.325, .893)}</radialGradient></defs>
<rect x="77" y="355" width="236" height="236" rx="51.9" fill="url(#sky)"/><rect x="77" y="355" width="236" height="236" rx="51.9" fill="url(#sun)"/>
<circle cx="195" cy="473" r="106.2" fill="url(#glass)"/><rect x="77" y="598.1" width="236" height="80.2" rx="40.1" fill="url(#amber)"/>'''

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/images/light-life")
for name in ("make", "health", "routine"):
    page = pymupdf.open(os.path.join(sys.argv[1], name + ".pdf"))[0]
    w, h = page.rect.width, page.rect.height
    svg = page.get_svg_image(text_as_path=True)
    body = re.search(r"<svg[^>]*>(.*)</svg>", svg, re.S).group(1)
    pics = body.count("<image")
    k = 540 / w
    open(os.path.join(OUT, f"phone-{name}.svg"), "w").write(f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1200 1500" width="1200" height="1500">
<defs><clipPath id="screen"><rect x="330" y="164.5" width="540" height="1168.6" rx="76"/></clipPath>
<linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#343436"/><stop offset=".5" stop-color="#1c1c1e"/><stop offset="1" stop-color="#2a2a2c"/></linearGradient>
{glint("upper", 347, 181.500, 1)}{glint("lower", 853, 1316, .85)}</defs>
<rect width="1200" height="1500"/>
<g fill="#262628"><rect x="314.5" y="348" width="6" height="66" rx="2"/><rect x="314.5" y="446" width="6" height="106" rx="2"/><rect x="314.5" y="574" width="6" height="106" rx="2"/><rect x="879.5" y="462" width="6" height="140" rx="2"/></g>
<rect x="319" y="153.500" width="562" height="1190.6" rx="87" fill="#0a0a0b" stroke="url(#rim)" stroke-width="2.4"/>
<g clip-path="url(#screen)"><rect x="330" y="164" width="540" height="1170" fill="{GROUND}"/><g transform="translate(330 164.5) scale({540 / 390:.5f})">{LAMP if name == "make" else ""}</g><g transform="translate(330 164.5) scale({k:.5f})">{body}</g></g>
<g fill="none" stroke-width="3.2"><rect x="323" y="157.500" width="554" height="1182.6" rx="83" stroke="url(#upper)"/><rect x="323" y="157.500" width="554" height="1182.6" rx="83" stroke="url(#lower)"/></g>
<rect x="516" y="180" width="168" height="49" rx="24.5"/>
</svg>
''')
    print(name, w, h, "pictures inside:", pics, os.path.getsize(os.path.join(OUT, f"phone-{name}.svg")) // 1024, "KB")
