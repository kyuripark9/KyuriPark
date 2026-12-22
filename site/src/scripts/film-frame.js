// A film's frame, small, for the scripts that read its colors (the header's, the cursor's).
//
// Read off the film itself (drawImage, getImageData), the page stands still until the GPU hands the
// frame over: some 20 to 50 ms in Safari, and now and then 200 in Chrome. So the GPU makes it small
// and copies it while the page goes on, and it is picked up once it is there (WebGL 2's pixel
// buffer), about a millisecond in all. Until the first one comes, or where there is no WebGL 2,
// it is the film's still: its poster, or the picture it lies on.
const SIDE = 960; // px at most on its long side, and no more than it is shown at
const LOOK = 8; // ms between looks at whether a copy is there
const GIVE_UP = 2000; // ms
const REST = 400; // ms after the page has loaded, to make the GPU ready before it is needed

const VERTEX = `#version 300 es
out vec2 at;
void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(at * 2. - 1., 0, 1); }`;
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 at; uniform sampler2D film; out vec4 color;
void main() { color = texture(film, at); }`;

/** The GPU's side: undefined until asked for, null where there is none. */
let gl;
const ready = () => {
  if (gl !== undefined) return gl;
  gl = document.createElement("canvas").getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  gl.canvas.addEventListener("webglcontextlost", () => (gl = null), { once: true });
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return gl;
};
const warm = () => setTimeout(() => document.querySelector("video") && ready(), REST);
if (document.readyState === "complete") warm();
else addEventListener("load", warm, { once: true });

/** Each film's last frame: { canvas, stamp, time, asked, busy }. */
const frames = new WeakMap();

const ask = (film, frame) => {
  const g = ready();
  if (!g) return;
  const shown = Math.max(film.clientWidth / film.videoWidth, film.clientHeight / film.videoHeight);
  const k = Math.min(1, shown || 1, SIDE / Math.max(film.videoWidth, film.videoHeight));
  const w = Math.max(1, Math.round(film.videoWidth * k)), h = Math.max(1, Math.round(film.videoHeight * k));
  const time = film.currentTime, asked = performance.now();
  frame.asked = asked;
  const buffer = g.createBuffer();
  let fence;
  try {
    if (g.canvas.width < w) g.canvas.width = w;
    if (g.canvas.height < h) g.canvas.height = h;
    g.viewport(0, 0, w, h);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, film);
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    g.bindBuffer(g.PIXEL_PACK_BUFFER, buffer);
    g.bufferData(g.PIXEL_PACK_BUFFER, w * h * 4, g.STREAM_READ);
    g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, 0); // (the film's first row first)
    g.bindBuffer(g.PIXEL_PACK_BUFFER, null);
    fence = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
    g.flush();
  } catch {
    g.deleteBuffer(buffer);
    return;
  }
  frame.busy = true;
  const done = () => {
    frame.busy = false;
    g.deleteSync(fence);
    g.deleteBuffer(buffer);
  };
  const look = () => {
    if (gl !== g || performance.now() - asked > GIVE_UP) return done();
    const state = g.clientWaitSync(fence, 0, 0);
    if (state !== g.ALREADY_SIGNALED && state !== g.CONDITION_SATISFIED) return setTimeout(look, LOOK);
    const image = new ImageData(w, h);
    g.bindBuffer(g.PIXEL_PACK_BUFFER, buffer);
    g.getBufferSubData(g.PIXEL_PACK_BUFFER, 0, new Uint8Array(image.data.buffer));
    g.bindBuffer(g.PIXEL_PACK_BUFFER, null);
    done();
    frame.canvas ??= document.createElement("canvas");
    if (frame.canvas.width !== w || frame.canvas.height !== h) Object.assign(frame.canvas, { width: w, height: h });
    frame.canvas.getContext("2d", { willReadFrequently: true }).putImageData(image, 0, 0);
    frame.time = time;
    frame.stamp = asked;
  };
  setTimeout(look, LOOK);
};

const posters = new Map();
const stillOf = (film) => {
  let img = film.parentElement?.querySelector("img");
  if (film.poster) {
    img = posters.get(film.poster);
    if (!img) {
      img = new Image();
      img.src = film.poster;
      posters.set(film.poster, img);
    }
  }
  return img?.complete && img.naturalWidth ? img : null;
};

/**
 * What a film shows, to be read: its last frame copied, or its still; null before either is there.
 * A new frame is asked for once `every` ms have gone by, and is there a few frames later.
 * @param {HTMLVideoElement} film
 * @param {number} every
 * @returns {{ from: HTMLCanvasElement | HTMLImageElement, stamp: number | string } | null}
 */
export function filmFrame(film, every) {
  let frame = frames.get(film);
  if (!frame) frames.set(film, (frame = { canvas: null, stamp: 0, time: -1, asked: -Infinity, busy: false }));
  const begun = film.readyState >= 2 && film.videoWidth && !(film.poster && film.paused && !film.currentTime);
  if (begun && !frame.busy && frame.time !== film.currentTime && performance.now() - frame.asked >= every) ask(film, frame);
  if (begun && frame.canvas) return { from: frame.canvas, stamp: frame.stamp };
  const still = stillOf(film);
  return still && { from: still, stamp: still.src };
}

/** Is there a newer frame to come: the film plays, or its last copy is not of what it shows now? */
export const filmMoves = (film) => !film.paused || (film.readyState >= 2 && !!gl && frames.get(film)?.time !== film.currentTime);
