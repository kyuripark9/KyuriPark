// render.js: one WebGL2 pass for the world (facets or smooth forms, halftone in shadow, contour lines, mist, water, wind),
// drawn with 4x multisampling, then a post pass for ink outlines, sky and moon, paper grain, the autumn wash and the turn to night.
const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aC; layout(location=2) in float aM; layout(location=3) in vec2 aU; layout(location=4) in vec3 aN; layout(location=5) in vec2 aB;
uniform mat4 uVP; uniform float uT,uA,uB;
out vec3 vP; flat out vec3 vC; flat out int vM; out vec2 vU; out vec3 vN; out vec3 vB;
void main(){
  vec3 p=aP;
  // the scene draws itself in: land lifts out of the paper, walls rise, roofs drop on, trees grow, washes spread
  int bm=int(floor(aB.x/100.+.001)); float tb=aB.x-float(bm)*100., g=1.;
  if(bm>0){ float dur=bm==5?2.4:bm==3?1.6:bm==4?1.3:bm==2?.7:.85; g=clamp((uB-tb)/dur,0.,1.); }
  if(bm==1){ float q=g-1.; float e=g<1.?1.+2.2*q*q*q+1.2*q*q:1.; p.y=aB.y+(p.y-aB.y)*e; }
  else if(bm==2){ float e=1.-pow(1.-g,3.); p.y+=(1.-e)*5.5; }
  else if(bm==5){ float e=g*g*(3.-2.*g); p.y=aB.y+(p.y-aB.y)*e; }
  vB=vec3(float(bm),g,aB.y);
  if(aM>13.5&&aM<15.5){ // grass and leaves move in the wind: uv.x a phase, uv.y how free the point is
    float w=aU.y*aU.y, g=.65+.35*sin(uA*.7+p.x*.02);
    p.x+=sin(uA*1.9+aU.x+p.z*.07)*w*.16*g; p.z+=cos(uA*1.4+aU.x*1.3+p.x*.05)*w*.09*g; p.y-=w*.03*g;
  }
  vP=p;vC=aC;vM=int(aM+.5);vU=aU;vN=aN;gl_Position=uVP*vec4(p,1.);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vP; flat in vec3 vC; flat in int vM; in vec2 vU; in vec3 vN; in vec3 vB;
uniform vec3 uCam,uSun,uHor,uZen,uCR,uCU; uniform float uDpr,uReveal,uLines,uNight,uT,uA,uDyn,uVan; uniform vec2 uRes; uniform vec3 uNW;
out vec4 o;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float dots(vec2 q,float c){
  vec2 w2=fwidth(q); float w=max(w2.x,w2.y);
  float d=length(fract(q)-.5), r=sqrt(clamp(c,0.,1.))*.66;
  float m=1.-smoothstep(r-w*.75,r+w*.75,d);
  return mix(m,c,smoothstep(.16,.4,w));
}
// how near this is, 0 to 1, for the evening's order: the sky and the far hills first, what is near us last, the fruit last of all
float nk(float dz){vec2 a=vec2(uRes.x/uRes.y,1.),c=uNW.xy*a,q=gl_FragCoord.xy/uRes*a-c;
  float fr=max(max(length(c),length(c-vec2(a.x,0.))),max(length(c-vec2(0.,1.)),length(c-a)));
  return 1.-clamp(.22*length(q)/fr+.78*clamp(log(max(dz,3.)/3.)/4.94,0.,1.),0.,1.);}
// evening comes over everything nearly at once, a deep blue; then the lines light up on black, far to near
float dusk(float n){return smoothstep(0.,1.,clamp((uNW.z-.22*n)/.42,0.,1.));}
float night(float n){return smoothstep(0.,1.,clamp((uNW.z-.38-.35*n)/.27,0.,1.));}
// at the last, the drawing goes out in the same order, in patches, as if worn away; only the persimmon is left
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float van(float n){float v=smoothstep(0.,1.,clamp((uVan-.5*n)/.5,0.,1.)), h=.12+.76*(.65*wn(gl_FragCoord.xy/(22.*uDpr))+.35*wn(gl_FragCoord.xy/(7.*uDpr)));return smoothstep(h-.09,h+.09,v);}
float lines(float y,float sp,float px){
  float q=y/sp, w=fwidth(q), d=abs(fract(q+.5)-.5)/max(w,1e-5);
  return (1.-smoothstep(px*.5-.5,px*.5+.5,d))*(1.-smoothstep(.1,.3,w));
}
void main(){
  float bm=floor(vB.x+.5), bg=vB.y;
  if(bm>.5&&bm<4.5){
    if(bg<=0.) discard;
    if(bm>2.5&&bm<3.5&&vB.z>bg*1.1) discard;                       // a tree, grown out to here
    if(bm>3.5&&vn(vP.xz*.09)*.75+vn(vP.xz*.5)*.25>bg*1.15-.08) discard; // a wash, spreading
  }
  vec3 Nf=normalize(cross(dFdx(vP),dFdy(vP)));
  vec3 N=dot(vN,vN)>.25?normalize(vN):Nf;
  vec3 V=uCam-vP; float dist=length(V); V/=dist;
  if(dot(Nf,V)<0.){Nf=-Nf;} if(dot(N,V)<0.)N=-N;
  float ndl=dot(N,uSun);
  float light=clamp(.52+.48*ndl+.1*N.y,0.,1.), tone=1.-light;
  vec3 an=abs(Nf);
  vec2 hq=an.y>.72?vP.xz:(an.x>an.z?vP.zy:vP.xy);
  int m=vM; vec3 alb=vC, col;
  float pitch=m==0?1.3:m==1?.32:m==2?.07:m==3?.4:m==4?.22:m==5?.5:m==7?.11:m==10?.06:m==11?.34:m==13?.3:m==15?.07:m==17?1.1:m==18?.9:.035;
  if(m==10||m==2||m==9) pitch=min(pitch,(m==9?.0032:.0045)*dist); // up close, the print's dots stay small
  float cov=smoothstep(.24,.9,tone), lm=0.;
  if(m==6){
    float l=clamp(.5+.5*ndl,0.,1.);
    col=alb*mix(.74,1.1,l);
    float sp=pow(max(dot(reflect(-uSun,N),V),0.),26.), rim=pow(1.-max(dot(N,V),0.),3.);
    col+=vec3(1.,.93,.85)*sp*.4+vec3(1.,.62,.3)*rim*.22+vec3(.16,.05,0.)*vU.x;
    // a print's halftone in its shade, laid square to the eye so the dots stay round
    col=mix(col,col*vec3(.8,.46,.4),dots(vec2(dot(vP,uCR),dot(vP,uCU))/min(.017,.0042*dist),smoothstep(.4,1.,1.-l)*.8)*.7);
    col=mix(col,vec3(1.,.62,.3),vU.x*.18);
  } else if(m==8){
    float f=pow(1.-max(dot(N,V),0.),1.6), sp=pow(max(dot(reflect(-uSun,N),V),0.),18.);
    col=mix(alb*(.85+.5*light),vec3(.16,.37,.52),clamp(f*.85+max(ndl,0.)*.22,0.,.8))+vec3(.5,.62,.7)*sp*.35;
  } else if(m==12){
    col=alb*mix(.8,1.04,light);
  } else if(m==18){
    col=alb*mix(.9,1.03,light);
    col=mix(col,alb*vec3(.82,.84,.95),dots(hq/.7,smoothstep(.45,1.,tone)*.6));
    lm=lines(vP.y,.55,.9*uDpr)*.38*smoothstep(.15,.6,length(Nf.xz));
  } else if(m==20){
    // skin: warm, soft, a fine print of dots in its shade
    col=alb*mix(.84,1.04,light)+vec3(.05,.02,0.)*pow(1.-max(dot(N,V),0.),2.);
    col=mix(col,alb*vec3(.86,.7,.68),dots(vec2(dot(vP,uCR),dot(vP,uCU))/min(.0065,.0036*dist),smoothstep(.35,1.,tone)*.8)*.6);
  } else if(m==15){
    // a leaf: flat colour, a little darker in its own shade, glowing where the sun comes through it
    col=alb*mix(.8,1.04,light)+alb*vec3(.25,.12,.02)*pow(max(dot(-uSun,V),0.),2.)*.6;
    col=mix(col,col*vec3(.82,.72,.78),dots(hq/.025,smoothstep(.5,1.,tone)*.5));
  } else if(m==14||m==19){
    col=alb*mix(.82,1.05,light);
  } else if(m==16){
    float fr=pow(1.-max(dot(N,V),0.),2.5);
    col=mix(alb,mix(uHor,uZen,.6),.25+.55*fr);
    float f=vU.x*.8-uA*1.6+sin(vU.y*2.6+vU.x*.15+uA*.5)*.7;
    lm=lines(f,1.9,1.*uDpr)*.3*smoothstep(1.,.55,abs(vU.y))+lines(abs(vU.y),.94,1.2*uDpr)*.45;
    col+=vec3(1.)*pow(vn(vec2(vU.x*.6-uA*.9,vU.y*3.)),9.)*.6;
  } else {
    float ht=dots(hq/pitch,cov);
    col=mix(alb,alb*vec3(.70,.73,.93),ht);
    col=mix(col,alb*vec3(.50,.55,.86),smoothstep(.82,1.,tone)*.7);
    if(m==0||m==5){
      float steep=1.-an.y, sl=smoothstep(.07,.24,length(Nf.xz));
      lm=max(lines(vP.y+1.7,4.,1.25*uDpr)*.62,lines(vP.y+.3,.8,.75*uDpr)*.34*steep)*sl*uLines;
      // bare granite, drawn as the true-view painters drew it: broken vertical strokes in place of the contours
      if(m==0&&alb.b>alb.r+.004){
        float s=dot(vP,uCR), k=vn(vec2(s*.42,vP.y*.075)), gr=smoothstep(10.,22.,vP.y);
        float st=lines(s+sin(vP.y*.13+s*.05)*.7,2.4,1.1*uDpr)*smoothstep(.36,.58,k);
        lm=mix(lm,max(lm*.3,st*.6)*uLines,gr);
      }
    } else if(m==3) lm=lines(vU.x,.42,1.*uDpr)*.42;
    else if(m==4) lm=max(lines(vU.x+1.2,2.4,2.*uDpr),lines(vU.y-.15,1.15,1.6*uDpr)*.7)*.75;
    else if(m==13) lm=lines(vU.y,.13,1.*uDpr)*.32;
    else if(m==17) lm=lines(vP.x*.8+vP.z*.6,.62,.8*uDpr)*.2*(1.-smoothstep(60.,200.,dist));
  }
  float paint=bm>.5?smoothstep(.3,1.,bg):1.;
  col=mix(vec3(.972,.968,.958),col,paint);
  float fog=1.-exp(-dist*.0011);
  float mist=exp(-max(vP.y+2.,0.)/16.)*smoothstep(60.,320.,dist)*.85*(.7+.6*vn(vP.xz*.008+vec2(uA*.02,0.)));
  vec3 fogC=mix(uHor,uZen,clamp(vP.y/400.,0.,.6));
  float fa=clamp(fog+mist*(1.-fog),0.,1.);
  float fill=1., lr=1.;
  vec3 c=mix(fogC,col,fill);
  c=mix(c,vec3(.17,.21,.47),clamp(lm,0.,1.)*lr);
  // at POP! the world becomes its own drawing: its lines light up on night, everything else goes dark
  float hero=m==6?smoothstep(.12,.3,vU.x):0.; // the one persimmon she will pop keeps its colour
  vec3 nl=mix(vec3(.0196),vec3(.86,.85,.82),clamp(lm,0.,1.)*lr*(1.-fa)*.85);
  nl=mix(nl,c,hero);
  float nx=nk(dist), dk=dusk(nx)*(1.-hero), nn=night(nx), ln=0.;
  if(nn>0.){
    if(m==8) ln=lines(vP.y,.011,1.*uDpr)*.62;
    else if(m==9) ln=lines(vP.y,.0055,1.*uDpr)*.8;
    else if(m==2) ln=lines(vP.y,.028,1.*uDpr)*.42*(1.-smoothstep(4.,14.,dist));
    else if(m==12&&alb.r>.9) ln=1.; // the light in its eye
    nl=mix(nl,vec3(.86,.85,.82),ln*(1.-fa));
  }
  if(uVan>0.) nl=mix(nl,vec3(.0196),van(nx)*(1.-hero));
  vec3 day=mix(c,fogC,fa);
  if(dk>0.){ // dusk: a deep blue, still holding the picture's light and dark, its lines going pale
    float lu=dot(day,vec3(.3,.59,.11));
    vec3 dusk=mix(vec3(.1,.125,.25)*(.4+1.1*lu),vec3(.5,.56,.78),clamp(lm,0.,1.)*(1.-fa)*.55);
    day=mix(day,dusk,dk);
  }
  o=vec4(mix(day,nl,nn),1.-uDyn*.5*float(m==8||m==9)); // alpha marks the magpies, which may cross in front of the words
}`;
const PVS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const PFS = `#version 300 es
precision highp float;
uniform sampler2D uC,uD; uniform vec2 uRes; uniform float uN,uF,uDpr,uReveal,uWarm,uT,uA,uFlash,uFade,uEdge,uVan;
uniform mat4 uInv; uniform vec3 uCam,uMoon,uHor,uZen,uNW;
out vec4 o;
float lin(float d){float z=d*2.-1.;return 2.*uN*uF/(uF+uN-z*(uF-uN));}
float nk(float dz){vec2 a=vec2(uRes.x/uRes.y,1.),c=uNW.xy*a,q=gl_FragCoord.xy/uRes*a-c;
  float fr=max(max(length(c),length(c-vec2(a.x,0.))),max(length(c-vec2(0.,1.)),length(c-a)));
  return 1.-clamp(.22*length(q)/fr+.78*clamp(log(max(dz,3.)/3.)/4.94,0.,1.),0.,1.);}
// evening comes over everything nearly at once, a deep blue; then the lines light up on black, far to near
float dusk(float n){return smoothstep(0.,1.,clamp((uNW.z-.22*n)/.42,0.,1.));}
float night(float n){return smoothstep(0.,1.,clamp((uNW.z-.38-.35*n)/.27,0.,1.));}
// at the last, the drawing goes out in the same order, in patches, as if worn away; only the persimmon is left
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5),b=fract(sin(dot(i+vec2(1,0),vec2(127.1,311.7)))*43758.5),c=fract(sin(dot(i+vec2(0,1),vec2(127.1,311.7)))*43758.5),d=fract(sin(dot(i+vec2(1,1),vec2(127.1,311.7)))*43758.5);return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float van(float n){float v=smoothstep(0.,1.,clamp((uVan-.5*n)/.5,0.,1.)), h=.12+.76*(.65*wn(gl_FragCoord.xy/(22.*uDpr))+.35*wn(gl_FragCoord.xy/(7.*uDpr)));return smoothstep(h-.09,h+.09,v);}
float iw(vec2 uv){float d=texture(uD,uv).r;return d>=1.?0.:1./lin(d);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  float d=texture(uD,uv).r, nx=nk(d>=1.?1e4:lin(d)), dk=dusk(nx), uNight=night(nx), vv=uVan>0.?van(nx):0.;
  vec3 c;
  vec4 w=uInv*vec4(uv*2.-1.,1.,1.); vec3 ray=normalize(w.xyz/w.w-uCam);
  float a=acos(clamp(dot(ray,uMoon),-1.,1.)), pw=max(fwidth(a),1e-4), R=.055;
  float far=d>=1.?1.:smoothstep(700.,1300.,lin(d))*.85;
  if(d>=1.){
    float hy=smoothstep(-.05,.5,ray.y);
    c=mix(mix(mix(uHor,uZen,hy),mix(vec3(.25,.28,.43),vec3(.08,.1,.2),smoothstep(-.05,.6,ray.y)),dk),vec3(.0196),uNight);
  } else {
    c=texture(uC,uv).rgb;
    vec2 px=uDpr/uRes;
    float w0=1./lin(d), avg=(iw(uv-vec2(px.x,0))+iw(uv+vec2(px.x,0))+iw(uv-vec2(0,px.y))+iw(uv+vec2(0,px.y)))*.25;
    float e=smoothstep(.03,.1,(w0-avg)/w0);
    float z=lin(d);
    e*=1.-.85*(1.-exp(-z*.0016));
    e*=smoothstep(.05,.6,uReveal);
    c=mix(c,mix(mix(vec3(.15,.19,.44),vec3(.42,.47,.7),dk),vec3(.84,.83,.8),uNight),e*uEdge*(1.-vv));
  }
  c=mix(c,mix(mix(vec3(.988,.984,.976),vec3(.93,.93,.96),dk),vec3(.0196),smoothstep(.45,1.,uNight)),(1.-smoothstep(R-pw,R+pw,a))*.9*far*uReveal*(1.-vv));
  c=mix(c,mix(mix(vec3(.17,.21,.47),vec3(.62,.66,.82),dk),vec3(.84,.83,.8),uNight),(1.-smoothstep(0.,pw*1.4*uDpr,abs(a-R)))*.5*smoothstep(.1,.6,uReveal)*far*(1.-vv));
  c=mix(c,c*vec3(1.045,.985,.9)+vec3(.016,.006,-.008),uWarm*.85*(1.-dk));
  c+=(h21(gl_FragCoord.xy*.731+floor(uA*24.)*17.13)-.5)*.042;
  vec2 q=uv-.5; c*=1.-.16*pow(dot(q,q)*2.,1.5)*(1.-uNight);
  // the last persimmon, alone on the dark, warms the air around it; at POP! the light comes out of it
  vec2 asp=vec2(uRes.x/uRes.y,1.); float fd=length((uv-uNW.xy)*asp);
  c+=vec3(.5,.17,.05)*exp(-fd*fd/.045)*.2*uVan*uNight;
  c=mix(c,vec3(.0196),uFade);
  c+=vec3(1.,.6,.3)*uFlash*1.15*exp(-fd*fd/.045);
  o=vec4(c,1.);
}`;

let gl, prog, post, U = {}, PU = {}, vaoS, vaoD, bufD, nIdx = 0, fbo, colT, depT, msFbo = null, msRB = [], SAMPLES = 4, RW = 0, RH = 0, SCALE = 1, DPR = 1;
function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
function program(vs, fs) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
function layout() { for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [2, 1, 24], [3, 2, 28], [4, 3, 36], [5, 2, 48]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, VF * 4, o); } }
function initGL(canvas, mesh) {
  gl = canvas.getContext('webgl2', { antialias: false, depth: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  if (!gl) return false;
  SAMPLES = Q.has('nomsaa') ? 0 : Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
  prog = program(VS, FS); post = program(PVS, PFS);
  for (const n of ['uVP', 'uCam', 'uSun', 'uHor', 'uZen', 'uDpr', 'uReveal', 'uLines', 'uNight', 'uCR', 'uCU', 'uT', 'uA', 'uB', 'uDyn', 'uRes', 'uNW', 'uVan']) U[n] = gl.getUniformLocation(prog, n);
  for (const n of ['uC', 'uD', 'uRes', 'uN', 'uF', 'uDpr', 'uReveal', 'uWarm', 'uT', 'uA', 'uNW', 'uFlash', 'uFade', 'uEdge', 'uVan', 'uInv', 'uCam', 'uMoon', 'uHor', 'uZen']) PU[n] = gl.getUniformLocation(post, n);
  vaoS = gl.createVertexArray(); gl.bindVertexArray(vaoS);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.v), gl.STATIC_DRAW); layout();
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(mesh.ix), gl.STATIC_DRAW); nIdx = mesh.ix.length;
  vaoD = gl.createVertexArray(); gl.bindVertexArray(vaoD);
  bufD = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufD); gl.bufferData(gl.ARRAY_BUFFER, DYN.byteLength, gl.DYNAMIC_DRAW); layout();
  gl.bindVertexArray(null);
  return true;
}
function sizeGL(canvas) {
  DPR = Math.min(devicePixelRatio || 1, SAMPLES ? 1.6 : 2) * SCALE;
  const w = Math.max(2, Math.round(innerWidth * DPR)), h = Math.max(2, Math.round(innerHeight * DPR));
  if (w === RW && h === RH) return;
  RW = canvas.width = w; RH = canvas.height = h;
  if (fbo) { gl.deleteFramebuffer(fbo); gl.deleteTexture(colT); gl.deleteTexture(depT); }
  const tex = (ifmt, fmt, type) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  colT = tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); depT = tex(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);
  fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, colT, 0);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depT, 0);
  // the scene is drawn multisampled, then resolved (colour and depth) into the textures the post pass reads
  if (msFbo) { gl.deleteFramebuffer(msFbo); msRB.forEach((r) => gl.deleteRenderbuffer(r)); msFbo = null; }
  if (SAMPLES) {
    msFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, msFbo);
    msRB = [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].map(([f, at]) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, SAMPLES, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); return r; });
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { SAMPLES = 0; gl.deleteFramebuffer(msFbo); msFbo = null; }
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
const FAR = 4200;
let VP = null;
/** The sun, from behind our left shoulder, lowering as the afternoon goes on. */
function sunAt(t) { const { Fw, Rt } = RIG, h = lerp(.78, .52, sm(seg(t, 8, 22))); return norm(add(add(mul(Rt, -.6), [0, h, 0]), mul(Fw, -.38))); }
/** Draw the world at time t: returns the view-projection, for the overlay. */
function drawWorld(t, cam, look) {
  const asp = RW / RH, fov = cam.fov * (asp < 1 ? 1.32 : 1);
  const Pm = persp(fov, asp, cam.near, FAR), Vm = lookAt(cam.p, add(cam.p, cam.f), cam.u);
  VP = mmul(Pm, Vm);
  const n = buildDynamic(t, cam);
  gl.bindBuffer(gl.ARRAY_BUFFER, bufD); gl.bufferSubData(gl.ARRAY_BUFFER, 0, DYN, 0, n * VF);
  gl.bindFramebuffer(gl.FRAMEBUFFER, msFbo || fbo); gl.viewport(0, 0, RW, RH);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); { const g = look.night, k = sm(seg(g, 0, .45)), q = sm(seg(g, .45, .95)); gl.clearColor(lerp(lerp(1, .2, k), .0196, q), lerp(lerp(1, .23, k), .0196, q), lerp(lerp(1, .38, k), .0196, q), 1); } gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(prog);
  gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniform3fv(U.uCam, cam.p); gl.uniform3fv(U.uSun, sunAt(t)); gl.uniform3fv(U.uHor, HOR); gl.uniform3fv(U.uZen, ZEN);
  gl.uniform1f(U.uDpr, DPR); gl.uniform1f(U.uReveal, look.reveal); gl.uniform1f(U.uLines, look.lines); gl.uniform1f(U.uNight, look.night); gl.uniform1f(U.uT, t); gl.uniform1f(U.uB, WT(t)); gl.uniform1f(U.uVan, look.van); gl.uniform1f(U.uA, AMB); gl.uniform3fv(U.uCR, cam.r); gl.uniform3fv(U.uCU, cam.u);
  // evening falls toward the persimmon: where it is on screen, and how far evening has come
  let nw = [.5, .5, look.night];
  if (look.night > 0 || look.flash > 0) { const q = project(popAt(Math.min(t, P - .02)).c); if (q[2] > 0) nw = [q[0] / innerWidth, 1 - q[1] / innerHeight, look.night]; }
  gl.uniform2f(U.uRes, RW, RH); gl.uniform3fv(U.uNW, nw);
  gl.uniform1f(U.uDyn, 0); gl.bindVertexArray(vaoS); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_INT, 0);
  gl.uniform1f(U.uDyn, 1); gl.bindVertexArray(vaoD); if (n) gl.drawArrays(gl.TRIANGLES, 0, n);
  gl.bindVertexArray(null);
  if (msFbo) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, msFbo); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbo);
    gl.blitFramebuffer(0, 0, RW, RH, 0, 0, RW, RH, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    if (!drawWorld.checked) { drawWorld.checked = true; if (gl.getError()) { SAMPLES = 0; RW = 0; } }
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, RW, RH); gl.disable(gl.DEPTH_TEST);
  gl.useProgram(post);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, colT); gl.uniform1i(PU.uC, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, depT); gl.uniform1i(PU.uD, 1);
  gl.uniform2f(PU.uRes, RW, RH); gl.uniform1f(PU.uN, cam.near); gl.uniform1f(PU.uF, FAR); gl.uniform1f(PU.uDpr, DPR);
  gl.uniform3fv(PU.uNW, nw);
  for (const k of ['reveal', 'warm', 'flash', 'fade', 'edge', 'van']) gl.uniform1f(PU['u' + k[0].toUpperCase() + k.slice(1)], look[k]);
  gl.uniform1f(PU.uT, t); gl.uniform1f(PU.uA, AMB); gl.uniformMatrix4fv(PU.uInv, false, inv4(VP)); gl.uniform3fv(PU.uCam, cam.p); gl.uniform3fv(PU.uMoon, MOON); gl.uniform3fv(PU.uHor, HOR); gl.uniform3fv(PU.uZen, ZEN);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  return VP;
}
/** A point of the world on the screen, in CSS px. */
function project(p) {
  const m = VP, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  return [((x / w + 1) / 2) * innerWidth, ((1 - y / w) / 2) * innerHeight, w];
}
