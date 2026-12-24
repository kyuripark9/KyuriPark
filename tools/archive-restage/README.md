# Archive's pictures of 2026-12-24

- `030-check.jpg`, the self-checkout: `node screen.mjs DIR` draws its screen (`screen.html`), `python checkout.py shot=DIR/ui.png red=1.2 n=128 w=2048 h=1536 out=DIR/a.png` renders the counter, `python finish.py DIR/a.png OUT.jpg .04 .010` adds the film.
- `034-sun.jpg`, the dragon's charms: `python3 charms.py DIR` (needs scipy) cuts them as `archive-grade/keyring.py` does, `python keyring3d.py dir=DIR wall=#d2d0ce ev=0 n=96 w=1800 h=2250 out=DIR/b.png`, then `finish.py DIR/b.png OUT.jpg .03 .010`.
- `029-clean.jpg`, the meerkat without its color fringes: `node meerkat.mjs`.

`python` is one with Blender's `bpy` 5.3 and Pillow. Renders run one at a time (`common.py`).
