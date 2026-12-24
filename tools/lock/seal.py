"""Seal a locked work's page for version 3: Private/<slug>/v3/page.html and its pictures, into
assets/locked/<slug>/, with a password (asked for twice). The way it is sealed is build.py's.

    python3 tools/lock/seal.py nbcuniversal

The files there now are replaced only once everything is sealed. Then `npm run sync` in site/."""
import base64, hashlib, json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ROOT)
import build  # noqa: E402

slug = sys.argv[1]
private = os.path.realpath(os.path.join(build.PRIVATE_DIR, slug))
here = os.path.join(private, 'v3')
page = open(os.path.join(here, 'page.html'), encoding='utf-8').read()
files = {}


def swap(m):
    path = os.path.realpath(os.path.join(here, m.group(2)))
    if not path.startswith(private + os.sep) or not os.path.isfile(path):
        sys.exit(f'{m.group(2)} is not in {private}')
    return f'{m.group(1)}data-lock="{files.setdefault(path, f"{len(files) + 1:02d}")}"'


page = re.sub(r'(<img\b[^>]*?)\bsrc="([^"]*)"', swap, page)
password = build.read_password()
salt = os.urandom(16)
key = hashlib.pbkdf2_hmac('sha256', password.encode(), salt, build.LOCK_ITERATIONS, 64)
mime = {n: build.LOCK_MIME[os.path.splitext(path)[1].lower()] for path, n in files.items()}
body = json.dumps({'hero': '', 'blocks': page, 'images': mime}, ensure_ascii=False).encode()
sealed = {'page.bin': build.seal(body, key[:32], key[32:])}
for path, n in files.items():
    with open(path, 'rb') as f:
        sealed[f'{n}.bin'] = build.seal(f.read(), key[:32], key[32:])
sealed['lock.json'] = json.dumps({'v': 1, 'kdf': 'PBKDF2-SHA256', 'iterations': build.LOCK_ITERATIONS,
    'salt': base64.b64encode(salt).decode(), 'cipher': 'AES-256-CTR + HMAC-SHA256'}, indent=2).encode() + b'\n'

out = os.path.join(ROOT, build.LOCK_FOLDER, slug)
os.makedirs(out, exist_ok=True)
for name in os.listdir(out):
    if name.endswith('.bin') or name == 'lock.json':
        os.remove(os.path.join(out, name))
for name, data in sealed.items():
    with open(os.path.join(out, name), 'wb') as f:
        f.write(data)
print(f'Sealed {slug}: {len(files)} pictures, {sum(map(len, sealed.values())) / 1e6:.1f} MB')
