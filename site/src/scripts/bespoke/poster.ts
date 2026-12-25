// The Light Life poster, drawn live (its light and its colors measured from the poster itself by
// tools/light-life/poster.py): a dark room and a sentence, then the light comes in from the corner, wider
// and wider, and the name takes the sentence's place, in the same hand. It plays while it is seen; still, and whole, with reduced motion.
import { onPage } from '@/scripts/lifecycle';

/** How bright the poster is, 24 x 32, a byte each. */
const MAP =
  '6e7s6+nm4NfJtqCFYz0UAgAAAAAAAAAA8PX08/Du6OHVxK+XeVUzDAIBAAAAAAAA8vf29fPw7OTayrafhGNBGwYCAAAAAAAA9Pn49vTy7efdzr' +
  'ymjG1LKw4FAQAAAAAA9Pn49/Xy7ufe0sOwmX1cOx8MBAAAAAAA9Pn49vTx7efg1su9rJN2VzogCwEAAAAA8vf29fPw6+bg2NHHuqePclI2GQQA' +
  'AAAA8PX08vDt6OPe2NLLwbKegmNGKwkAAAAA7vLx7+zo5ODb19HLwrSki25TNhMBAAAA6u3s6ufj39vX087Iv7OlkHVcQSACAAAA5Ofm4+Dd2d' +
  'XRzcjDvLKlk3pjSi0FAAAA3eDe3NnW0s7KxsK9tq6ik31oUTUJAAAA1djW1NHOy8fDv7u2sKmfkX9rVz0OAAAAztDOy8jGw7+7uLSvqqObj39t' +
  'W0ITAAAAx8nHxMG+u7ezsrCspp+WjX5sXEQUAAAAwcPAvru3tLGtq6ujnZOQiXxqWkMSAAAAvb67uLWyr6unpaSPi42MhXhnVT4OAAAAubm2s7' +
  'CtqqainpmWkoyHf3FgTTYIAAAAtLWyrquopKCcmJWRjYiBdmhXQiwEAAAArK6sqaainpmUkY2Ig3x0al1LNhkBAAAAn6KioZ6alZCLhoF7dG5m' +
  'XlE9KQsAAAAAi5CRkI+Mh4F8d3BqY15aU0QvFAMAAAAAdHh5eHd0cG1oZF5YU05JQDIZCAEAAAAAYGJiYF5dW1lXU01FPjcwJxUIAgAAAAAAVF' +
  'VTUU9OTUxIQTYrGg8IBQMCAAAAAAAASUhGQj8+PDgwIQ0EAQAAAAAAAAAAAAAAPDo2MCwpHxEGAQAAAAAAAAAAAAAAAAAALyseEgwHAgAAAAAA' +
  'AAAAAAAAAAAAAAAAGA8GAgAAAAAAAAAAAAAAAAAAAAAAAAAAAwEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' +
  'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const [W, H] = [24, 32];
/** The color of each brightness, dark to light. */
const RAMP = [[0, 1, 0], [44, 21, 3], [97, 55, 5], [149, 103, 5], [188, 152, 12], [205, 176, 53], [216, 193, 91], [225, 209, 133], [234, 224, 176], [242, 238, 221], [249, 249, 248]];

const VERTEX = 'attribute vec2 p; varying vec2 v; void main() { v = p * .5 + .5; v.y = 1. - v.y; gl_Position = vec4(p, 0., 1.); }';
const FRAGMENT = `precision highp float;
varying vec2 v;
uniform sampler2D map;
uniform vec3 ramp[${RAMP.length}];
uniform float grow, px;
const vec2 SIZE = vec2(${W}., ${H}.);
vec4 cubic(float x) {
  float a = x * x, b = a * x;
  return vec4(1. - 3. * x + 3. * a - b, 4. - 6. * a + 3. * b, 1. + 3. * x + 3. * a - 3. * b, b) / 6.;
}
float light(vec2 uv) {
  vec2 q = uv * SIZE - .5, i = floor(q), f = q - i;
  vec4 x = cubic(f.x), y = cubic(f.y);
  float s = 0.;
  for (int r = 0; r < 4; r++) for (int c = 0; c < 4; c++)
    s += x[c] * y[r] * texture2D(map, (i + vec2(float(c), float(r)) - .5) / SIZE).r;
  return s;
}
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  float t = light(v / mix(.36, .74, grow)) * mix(.72, 1., grow);
  vec2 g = floor(gl_FragCoord.xy / px);
  float n = hash(g) + hash(g + 71.3) - 1.;
  t = clamp(t + n * .055 * smoothstep(.0, .22, t), 0., 1.);
  float at = t * ${RAMP.length - 1}.;
  vec3 color = vec3(0.);
  for (int k = 0; k < ${RAMP.length}; k++) color += ramp[k] * max(0., 1. - abs(at - float(k)));
  float foot = exp(-pow((1. - v.x) / .46, 2.) - pow((1.04 - v.y) / .13, 2.)) * mix(.35, 1., grow);
  color += vec3(.02, .36, .66) * foot * (1. - t) * (1. + n * .35);
  gl_FragColor = vec4(color, 1.);
}`;

const ROUND = 7.6; // seconds
const ease = (t: number, from: number, to: number): number => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return x * x * x * (x * (6 * x - 15) + 10);
};

onPage(() => {
  const poster = document.querySelector<HTMLElement>('[data-ll-poster]');
  const canvas = poster?.querySelector('canvas');
  const say = poster?.querySelector<HTMLElement>('.ll-poster-say');
  const name = poster?.querySelector<HTMLElement>('.ll-poster-name');
  const gl = canvas?.getContext('webgl', { alpha: false, antialias: false });
  if (!poster || !canvas || !say || !name || !gl) return;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return; // the still under it stays
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, W, H, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, Uint8Array.from(atob(MAP), (c) => c.charCodeAt(0)));
  for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]] as const) {
    gl.texParameteri(gl.TEXTURE_2D, key, value);
  }
  gl.uniform3fv(gl.getUniformLocation(program, 'ramp'), RAMP.flat().map((c) => c / 255));
  const grow = gl.getUniformLocation(program, 'grow');
  const px = gl.getUniformLocation(program, 'px');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const abort = new AbortController();

  let at = 0; // where in the round, in seconds
  let last = 0;
  let asked = 0;
  let seen = false;
  const draw = (): void => {
    const t = still.matches ? 5 : at;
    const out = 1 - ease(t, 6.5, ROUND);
    gl.uniform1f(grow, ease(t, -0.6, 3.2) * out);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    say.style.opacity = String(ease(t, 0, 0.45) * (1 - ease(t, 1.7, 2.3)));
    name.style.opacity = String(ease(t, 2.0, 2.6) * (1 - ease(t, 6.3, 6.9)));
  };
  const step = (now: number): void => {
    asked = 0;
    at = (at + Math.min(0.1, (now - last) / 1000)) % ROUND;
    last = now;
    draw();
    run();
  };
  const run = (): void => {
    if (seen && !still.matches && !asked) asked = requestAnimationFrame(step);
  };
  const size = new ResizeObserver(() => {
    const ratio = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(px, Math.max(1, ratio * 0.75));
    draw();
  });
  size.observe(canvas);
  const eye = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting && !seen) at = 0; // from its sentence, each time it is come to
    seen = !!entry?.isIntersecting;
    last = performance.now();
    run();
  }, { threshold: 0.2 });
  eye.observe(poster);
  still.addEventListener('change', () => (draw(), run()), { signal: abort.signal });
  poster.classList.add('is-live');
  return () => {
    abort.abort();
    size.disconnect();
    eye.disconnect();
    cancelAnimationFrame(asked);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
});
