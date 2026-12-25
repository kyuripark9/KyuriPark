# Archive's pictures of 2026-12-24

- `030-stone.jpg`, the self-checkout: `node screen.mjs DIR` draws its screen (`screen.html`), `python checkout.py shot=DIR/ui.png red=.6 emit=.17 sky=.85 air=#e6e1da wall=#d6d2cc suncol=1,.965,.91 at=4.3,-8.4,5.9 to=.46,-.72,1.5 lens=57 f=1.4 focus=0,-.4,2 win=2.3,1.9,3,.09 winat=.1,-.6,1.5 crinkle=.5 n=128 w=2048 h=1536 out=DIR/a.png` renders the counter, `python finish.py DIR/a.png OUT.jpg .05 .010` adds the film.
- `034-sun.jpg`, the dragon's charms: `python3 charms.py DIR` (needs scipy) cuts them as `archive-grade/keyring.py` does, `python keyring3d.py dir=DIR wall=#d2d0ce ev=0 n=96 w=1800 h=2250 out=DIR/b.png`, then `finish.py DIR/b.png OUT.jpg .03 .010`.
- `029-clean.jpg`, the meerkat without its color fringes: `node meerkat.mjs`.

`python` is one with Blender's `bpy` 5.3 and Pillow. Renders run one at a time (`common.py`).
