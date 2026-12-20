#!/usr/bin/env python3
"""Screenshots of a page while scrolling, plus timed frames (for motion), with headless Chrome.
Python standard library only (no Playwright needed): talks to Chrome over the DevTools Protocol.

  python3 tools/screens/shoot.py OUTDIR WIDTH HEIGHT URL NAME [STEPS] [SETTLE_S] [EVERY_S:COUNT]

  e.g. python3 tools/screens/shoot.py /tmp/shots 390 844 http://localhost:4321/ home 8 2 0.25:12
       -> home-f00..f11.jpg (a frame every 0.25 s from load: the intro), then home-00..07.jpg
          (one per 90% of a screen scrolled, after SETTLE_S seconds).
Chrome is found at CHROME (env) or the usual install paths. A width under 600 emulates a phone.
"""
import base64, json, os, socket, struct, subprocess, sys, time, urllib.request

import shutil, tempfile

def _chrome():
    for c in [os.environ.get("CHROME"),
              "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
              shutil.which("google-chrome"), shutil.which("chromium"), shutil.which("chrome"),
              r"C:\Program Files\Google\Chrome\Application\chrome.exe"]:
        if c and os.path.exists(c):
            return c
    raise SystemExit("Chrome not found: set CHROME to its path")

CH = _chrome()
PORT = 9333


class WS:
    def __init__(self, url):
        assert url.startswith("ws://")
        hostport, path = url[5:].split("/", 1)
        host, port = hostport.split(":")
        self.s = socket.create_connection((host, int(port)))
        key = base64.b64encode(os.urandom(16)).decode()
        req = (f"GET /{path} HTTP/1.1\r\nHost: {hostport}\r\nUpgrade: websocket\r\n"
               f"Connection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n")
        self.s.sendall(req.encode())
        buf = b""
        while b"\r\n\r\n" not in buf:
            buf += self.s.recv(4096)
        self.buf = buf.split(b"\r\n\r\n", 1)[1]
        self.id = 0

    def _recv(self, n):
        while len(self.buf) < n:
            chunk = self.s.recv(1 << 20)
            if not chunk:
                raise EOFError
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def send(self, obj):
        data = json.dumps(obj).encode()
        hdr = bytearray([0x81])
        n = len(data)
        if n < 126:
            hdr.append(0x80 | n)
        elif n < 65536:
            hdr.append(0x80 | 126); hdr += struct.pack(">H", n)
        else:
            hdr.append(0x80 | 127); hdr += struct.pack(">Q", n)
        mask = os.urandom(4)
        hdr += mask
        self.s.sendall(bytes(hdr) + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))

    def recv(self):
        msg = b""
        while True:
            b1, b2 = self._recv(2)
            n = b2 & 0x7F
            if n == 126:
                n = struct.unpack(">H", self._recv(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._recv(8))[0]
            payload = self._recv(n)
            msg += payload
            if b1 & 0x80:
                break
        return json.loads(msg)

    def call(self, method, **params):
        self.id += 1
        my = self.id
        self.send({"id": my, "method": method, "params": params})
        while True:
            m = self.recv()
            if m.get("id") == my:
                if "error" in m:
                    raise RuntimeError(m["error"])
                return m.get("result", {})


def start(w, h, mobile=False):
    prof = tempfile.mkdtemp(prefix="shoot-chrome-")
    p = subprocess.Popen([CH, "--headless=new", f"--remote-debugging-port={PORT}", "--hide-scrollbars",
                          f"--user-data-dir={prof}", "--autoplay-policy=no-user-gesture-required",
                          f"--window-size={w},{h}", "about:blank"],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):
        try:
            tabs = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json"))
            page = [t for t in tabs if t["type"] == "page"][0]
            ws = WS(page["webSocketDebuggerUrl"])
            ws.call("Page.enable")
            ws.call("Emulation.setDeviceMetricsOverride", width=w, height=h,
                    deviceScaleFactor=1, mobile=mobile)
            return p, ws
        except Exception:
            time.sleep(0.2)
    raise SystemExit("chrome did not start")


def shot(ws, path, scale=1):
    r = ws.call("Page.captureScreenshot", format="jpeg", quality=70)
    open(path, "wb").write(base64.b64decode(r["data"]))


def ev(ws, js):
    r = ws.call("Runtime.evaluate", expression=js, awaitPromise=True, returnByValue=True)
    return r.get("result", {}).get("value")


if __name__ == "__main__":
    out, w, h, url, name = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5]
    steps = int(sys.argv[6]) if len(sys.argv) > 6 else 6
    settle = float(sys.argv[7]) if len(sys.argv) > 7 else 2.5
    frames = sys.argv[8] if len(sys.argv) > 8 else ""
    os.makedirs(out, exist_ok=True)
    p, ws = start(w, h, mobile=w < 600)
    try:
        ws.call("Page.navigate", url=url)
        if frames:
            iv, n = frames.split(":")
            for i in range(int(n)):
                time.sleep(float(iv))
                shot(ws, f"{out}/{name}-f{i:02d}.jpg")
        time.sleep(settle)
        total = ev(ws, "document.documentElement.scrollHeight") or h
        print(name, "scrollHeight", total)
        pos = 0
        for i in range(steps):
            ev(ws, f"window.scrollTo(0,{pos})")
            time.sleep(1.2)
            shot(ws, f"{out}/{name}-{i:02d}.jpg")
            pos += int(h * 0.9)
            if pos > total:
                break
    finally:
        p.terminate()
