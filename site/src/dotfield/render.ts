// The two renderers behind one interface. Both draw the same list of instances, in order:
//
//   one instance = 6 floats (24 bytes):  x, y, radius, fx, gx, colour (4 bytes: r g b a)
//     a dot   radius >= 0   fx = blur (0 sharp to 1), gx = glow (0 to 1)
//     a fill  radius <  0   the whole window in one colour, with a hole of light at x, y:
//                           gx = the hole's radius in px (0: no hole), fx = its soft edge in px
//
// WebGL2 draws the whole list in one instanced call. Canvas2D is the fallback: same picture, no
// blur and no glow, and a hard-edged hole.

export const STRIDE = 6;

export interface Renderer {
  readonly kind: 'webgl2' | 'canvas2d';
  /** The most dots this renderer is asked to draw. */
  readonly max: number;
  /** False while a WebGL context is lost. */
  ready: boolean;
  /** Called when a lost context has come back. */
  onRestore: (() => void) | null;
  resize(width: number, height: number, dpr: number): void;
  draw(data: Float32Array, count: number): void;
  /** For the lab: lose the context on purpose, and bring it back. */
  lose?(): (() => void) | null;
}

const VERT = `#version 300 es
layout(location=0) in vec2 q;
layout(location=1) in vec4 a;
layout(location=2) in float g;
layout(location=3) in vec4 c;
uniform vec3 u;
out vec2 d;
out vec4 k;
out vec3 p;
void main(){
  k=c;
  if(a.z<0.){
    d=(q*.5+.5)*u.xy-a.xy;
    p=vec3(-1.,g,a.w);
    gl_Position=vec4(q.x,-q.y,0.,1.);
  }else{
    float r=a.z*(1.+a.w);
    float e=max(r*(1.+1.5*a.w),g>0.?r*4.:0.)+1.;
    d=q*e;
    p=vec3(r,a.w,g);
    vec2 s=(a.xy+d)/u.xy*2.-1.;
    gl_Position=vec4(s.x,-s.y,0.,1.);
  }
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 d;
in vec4 k;
in vec3 p;
uniform vec3 u;
out vec4 o;
void main(){
  float l=length(d);
  if(p.x<0.){
    float t=p.y>0.?smoothstep(p.y-p.z,p.y,l):1.;
    o=vec4(k.rgb,1.)*(k.a*t);
    return;
  }
  float e=max(p.y*p.x*1.5,.5/u.z);
  float t=(1.-smoothstep(p.x-e,p.x+e,l))/(1.+2.5*p.y);
  float h=p.z*.55*pow(max(0.,1.-l/(p.x*4.)),2.2);
  o=vec4(k.rgb*(t+h),t)*k.a;
}`;

/** One instanced draw call. Null when the browser has no WebGL2. */
export function webgl(canvas: HTMLCanvasElement, max: number): Renderer | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'default',
  });
  if (!gl) return null;

  let uniform: WebGLUniformLocation | null = null;
  let width = 1;
  let height = 1;
  let ratio = 1;

  const build = (): boolean => {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) return false;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.error('[dotfield] shader', gl.getProgramInfoLog(program));
      return false;
    }
    gl.useProgram(program);
    uniform = gl.getUniformLocation(program, 'u');

    gl.bindVertexArray(gl.createVertexArray());
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, (max + 16) * STRIDE * 4, gl.DYNAMIC_DRAW);
    const bytes = STRIDE * 4;
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, bytes, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, bytes, 16);
    gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, bytes, 20);
    gl.vertexAttribDivisor(3, 1);

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // premultiplied: a glow adds, a dot covers
    gl.clearColor(0, 0, 0, 0);
    return true;
  };

  if (!build()) return null;

  const renderer: Renderer = {
    kind: 'webgl2',
    max,
    ready: true,
    onRestore: null,
    resize(w, h, dpr) {
      width = w;
      height = h;
      ratio = dpr;
      const pw = Math.max(1, Math.round(w * dpr));
      const ph = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
    },
    draw(data, count) {
      if (!renderer.ready) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!count) return;
      gl.uniform3f(uniform, width, height, ratio);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * STRIDE);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    },
    lose() {
      const ext = gl.getExtension('WEBGL_lose_context');
      if (!ext) return null;
      ext.loseContext();
      return () => ext.restoreContext();
    },
  };

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault(); // or the browser will not give it back
    renderer.ready = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    renderer.ready = build();
    if (renderer.ready) renderer.onRestore?.();
  });
  return renderer;
}

/** The fallback: plain circles. */
export function canvas2d(canvas: HTMLCanvasElement, max: number): Renderer | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  let width = 1;
  let height = 1;
  let ratio = 1;
  const styles = new Map<number, string>(); // fillStyle strings by colour, so none is built twice

  const styleOf = (rgb: number): string => {
    let style = styles.get(rgb);
    if (!style) {
      if (styles.size > 2048) styles.clear();
      style = `rgb(${rgb & 255},${(rgb >> 8) & 255},${(rgb >> 16) & 255})`;
      styles.set(rgb, style);
    }
    return style;
  };

  return {
    kind: 'canvas2d',
    max,
    ready: true,
    onRestore: null,
    resize(w, h, dpr) {
      width = w;
      height = h;
      ratio = dpr;
      const pw = Math.max(1, Math.round(w * dpr));
      const ph = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
    },
    draw(data, count) {
      const bytes = new Uint8Array(data.buffer);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      let open = -1; // the colour (with its alpha) of the path being built
      for (let i = 0; i < count; i += 1) {
        const o = i * STRIDE;
        const b = o * 4 + 20;
        const rgb = bytes[b] | (bytes[b + 1] << 8) | (bytes[b + 2] << 16);
        const alpha = bytes[b + 3];
        const key = rgb + alpha * 16777216;
        const x = data[o];
        const y = data[o + 1];
        const r = data[o + 2];
        if (r < 0 || key !== open) {
          if (open >= 0) ctx.fill();
          ctx.fillStyle = styleOf(rgb);
          ctx.globalAlpha = alpha / 255;
          open = -1;
        }
        if (r < 0) {
          const hole = data[o + 4];
          ctx.beginPath();
          ctx.rect(0, 0, width, height);
          if (hole > 0) ctx.arc(x, y, hole, 0, 6.2832, true);
          ctx.fill('evenodd');
          continue;
        }
        if (open < 0) {
          ctx.beginPath();
          open = key;
        }
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, 6.2832);
      }
      if (open >= 0) ctx.fill();
      ctx.globalAlpha = 1;
    },
  };
}
