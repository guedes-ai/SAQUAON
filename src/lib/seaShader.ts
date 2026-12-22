type Rgb = [number, number, number];

interface Palette {
  dry: Rgb;
  wet: Rgb;
  water: [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
  foam: Rgb;
}

const SEA_DAY: Palette = {
  dry: [0.941, 0.863, 0.706],
  wet: [0.792, 0.66, 0.462],
  water: [
    [0.74, 0.87, 0.78],
    [0.42, 0.8, 0.77],
    [0.12, 0.63, 0.71],
    [0.02, 0.45, 0.64],
    [0, 0.31, 0.54],
    [0, 0.255, 0.46],
  ],
  foam: [1, 1, 1],
};
const SEA_NIGHT: Palette = {
  dry: [0.102, 0.153, 0.192],
  wet: [0.07, 0.112, 0.146],
  water: [
    [0.19, 0.33, 0.38],
    [0.11, 0.29, 0.37],
    [0.05, 0.225, 0.325],
    [0.025, 0.165, 0.27],
    [0.015, 0.115, 0.205],
    [0.01, 0.085, 0.165],
  ],
  foam: [0.6, 0.74, 0.82],
};
const LAGOON_DAY: Palette = {
  ...SEA_DAY,
  water: [
    [0.76, 0.82, 0.68],
    [0.5, 0.74, 0.66],
    [0.22, 0.56, 0.55],
    [0.08, 0.42, 0.47],
    [0.04, 0.33, 0.41],
    [0.03, 0.27, 0.36],
  ],
};
const LAGOON_NIGHT: Palette = {
  ...SEA_NIGHT,
  water: [
    [0.18, 0.31, 0.33],
    [0.1, 0.26, 0.3],
    [0.05, 0.2, 0.25],
    [0.03, 0.155, 0.205],
    [0.02, 0.12, 0.17],
    [0.015, 0.095, 0.14],
  ],
};

export interface SeaView {
  shore: number;
  wave: number;
  lagoon: boolean;
  night: boolean;
}

export interface SeaPainter {
  set: (view: SeaView) => void;
  setRunning: (running: boolean) => void;
  destroy: () => void;
}

const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

const BAKE = `
precision highp float;
float h(vec2 p){p=mod(p,16.);p=fract(p*vec2(.12334,.45621)*7.31+.17);p+=dot(p,p+45.32);return fract(p.x*p.y*13.7);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=.015;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(2.,-1.,1.,2.)*p;a*=.5;}return s;}
float web(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 c=i+g;vec2 o=.5+.42*sin(6.283*vec2(h(c),h(c+7.)));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}
  return b-a;}
void main(){vec2 p=gl_FragCoord.xy/32.;gl_FragColor=vec4(fbm(p),fbm(p+vec2(5.,11.)),web(p)*.8,vn(p+3.));}`;

const BEACH = `
precision highp float;
uniform vec2 R; uniform float T,S,W,D,C; uniform vec3 P[9]; uniform sampler2D N;
const float U=900.;
vec4 n(vec2 p){return texture2D(N,p/16.);}
float vn(vec2 p){return n(p).a;}
float fbm(vec2 p){return n(p).r;}
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float lace(vec2 p,float k){
  vec2 q=p+1.15*n(p*.55+vec2(T*.010,-T*.007)).rg+.30*n(p*2.3+1.).ga;
  float a0=fbm(p*.8+2.),m=n(p*2.6+7.).g;
  float a=(1.-smoothstep(.0,.03+.42*k*a0*2.,n(q).b*1.25))*smoothstep(.34,.70,a0+k*.42);
  float b=(1.-smoothstep(.0,.04+.40*k*m*2.,n(q*2.4+3.).b*1.25))*smoothstep(.42,.78,m+k*.42)*.85;
  float c=smoothstep(.86-k*.62,1.10-k*.40,m*.75+a0*.45);
  return clamp(max(max(a,b),c)*smoothstep(.0,.30,k),0.,1.);}
void main(){
  vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/D; vec2 p=px/U; float x=p.x,y=p.y;
  float sh=S+.034*sin(x*1.9+.9)+.017*sin(x*4.7+2.2)+.014*(vn(vec2(x*6.,3.))-.5);
  float r=.052*(.7+.4*W)*(1.-.75*C);
  float e=sh+r*(.5*sin(T*.4+vn(vec2(x*1.1,T*.04))*1.7))+.014*(fbm(vec2(x*7.,T*.05))-.5);
  float mx=sh+r*.66+.016*(fbm(vec2(x*6.,1.))-.5);
  float d=e-y;
  float aa=1.2/(U*min(D,1.));
  vec3 sand=P[0];
  if(d<.06){
    float fade=1.-smoothstep(S+.10,S+.30,y);
    sand=mix(P[0],P[1],smoothstep(mx+.018,mx-.030,y));
    float g=((h(floor(px*1.4))-.5)*.045+(fbm(p*18.)-.5)*.060+(fbm(p*3.1)-.5)*.045)*fade;
    g-=.055*smoothstep(.0045,.0,abs(y-mx-.004-.004*vn(vec2(x*30.,1.))))*vn(vec2(x*22.,2.));
    sand*=1.+g*1.15;
    sand*=1.-.16*smoothstep(.012,.0,-d)*step(d,0.);
    if(d<-aa){gl_FragColor=vec4(sand,1.);return;}
  }
  float dep=d+.13*(fbm(p*vec2(1.5,3.6)+4.)-.5)*smoothstep(.03,.25,d);
  vec3 c=mix(P[2],P[3],smoothstep(.0,.05,dep));
  c=mix(c,P[4],smoothstep(.035,.15,dep));
  c=mix(c,P[5],smoothstep(.12,.33,dep));
  c=mix(c,P[6],smoothstep(.27,.52,dep));
  c=mix(c,P[7],smoothstep(.5,.85,dep));
  float rip=fbm(p*vec2(9.,30.)+vec2(T*.04,T*.2))*.62+n(p*vec2(7.3,21.)+vec2(-T*.05,T*.13)).g*.38;
  c*=1.+(rip-.5)*.30*smoothstep(.03,.3,d);
  float sw=sin((d+.05*vn(vec2(x*1.3,T*.03)))*40.+T*.5);
  c*=1.+.045*(1.-C)*sw*smoothstep(.16,.42,d);
  float gl=smoothstep(.56,.70,n(p*vec2(41.,104.)+vec2(0.,T*.6)).g)*smoothstep(.46,.7,fbm(p*vec2(3.,7.)+T*.04));
  c+=P[8]*gl*.075*smoothstep(.1,.3,d);
  float f=0.;
  for(int i=0;i<3;i++){
    float fi=float(i),ph=T*.03+fi/3.,k=mod(floor(ph),53.);ph=fract(ph);
    float dist=mix(.190,.012,pow(ph,.9));
    float wob=.060*(vn(vec2(x*1.9+fi*7.,k*3.1))-.5)+.018*(vn(vec2(x*7.,k+fi*3.))-.5)+.006*(vn(vec2(x*30.,T*.3+fi))-.5);
    float fr=d-dist+wob;
    float seg=smoothstep(.28,.60,vn(vec2(x*1.15+fi*5.3,k*2.7+fi*1.9)));
    float amp=smoothstep(.02,.28,ph)*(1.-.45*ph)*seg*clamp(.45+W*.55,0.,1.4)*(1.-.92*C);
    float band=smoothstep(-.003,.003,fr)*exp(-max(fr,0.)/(.010+.050*amp));
    c*=1.-.20*amp*smoothstep(-.030,-.002,fr)*step(fr,0.);
    c=mix(c,mix(P[3],P[8],.12),.35*amp*exp(-max(fr,0.)/.09)*step(0.,fr));
    if(band*amp>.02)f=max(f,lace(p*vec2(19.,14.)+fi*3.7,band*amp)*smoothstep(.0,.35,band*amp));
    f=max(f,smoothstep(.72,.95,band)*smoothstep(.12,.5,amp));
  }
  float beira=mix(1.,.45,C);
  f=max(f,smoothstep(.42,.85,exp(-max(d,0.)/(.005+.013*vn(vec2(x*9.,T*.1+4.)))))*.97*beira);
  float kb=.66*exp(-max(d,0.)/.042)*beira;
  if(kb>.02)f=max(f,lace(p*vec2(21.,17.),kb)*.92);
  c=mix(mix(P[1],c,.45),c,smoothstep(.0,.05,d));
  vec3 water=mix(c,P[8],clamp(f,0.,1.));
  gl_FragColor=vec4(mix(sand,water,smoothstep(-aa,aa,d)),1.);
}`;

const TEXTURE_SIZE = 512;
const FRAME_MS = 32;
const MAX_PIXELS = 850_000;

const flat = (p: Palette) => new Float32Array([p.dry, p.wet, ...p.water, p.foam].flat());

interface SeaOptions {
  canvas: HTMLCanvasElement;
  view: SeaView;
  animated: boolean;
  onReady: () => void;
}

export function createSea({ canvas, view: first, animated, onReady }: SeaOptions): SeaPainter | null {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const program = (fragment: string): WebGLProgram | null => {
    const p = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, VERTEX],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    return p;
  };

  const bake = program(BAKE);
  const beach = program(BEACH);
  if (!bake || !beach) return null;

  const target = (v: SeaView) => ({
    shore: v.shore,
    wave: Math.min(Math.max(v.wave, 0), 3),
    calm: v.lagoon ? 1 : 0,
    colors: flat(v.lagoon ? (v.night ? LAGOON_NIGHT : LAGOON_DAY) : v.night ? SEA_NIGHT : SEA_DAY),
  });
  let loc: Record<string, WebGLUniformLocation | null> = {};
  let ready = false;
  let goal = target(first);
  let now = { ...goal, colors: goal.colors.slice() };

  let scale = 1;
  let quality = 1;
  let running = false;
  let frame = 0;
  let last = 0;
  let clock = 41;
  let slow = 0;
  let still = !animated;

  const draw = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!ready || !w || !h || gl.isContextLost()) return;
    const best = Math.min(window.devicePixelRatio || 1, still ? 1.5 : 1.25);
    scale = still ? best : Math.min(best, Math.sqrt(MAX_PIXELS / (w * h))) * quality;
    const bw = Math.round(w * scale);
    const bh = Math.round(h * scale);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    gl.viewport(0, 0, bw, bh);
    gl.uniform2f(loc.R, bw, bh);
    gl.uniform1f(loc.T, clock);
    gl.uniform1f(loc.S, now.shore / 900);
    gl.uniform1f(loc.W, now.wave);
    gl.uniform1f(loc.D, scale);
    gl.uniform1f(loc.C, now.calm);
    gl.uniform3fv(loc.P, now.colors);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const prepare = (): boolean => {
    for (const p of [bake, beach]) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        console.warn('O mar animado não abriu neste aparelho:', gl.getProgramInfoLog(p));
        return false;
      }
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, TEXTURE_SIZE, TEXTURE_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0);
    gl.viewport(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
    gl.useProgram(bake);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

    gl.useProgram(beach);
    loc = Object.fromEntries(['R', 'T', 'S', 'W', 'D', 'C', 'P'].map((n) => [n, gl.getUniformLocation(beach, n)]));
    return true;
  };

  const approach = (step: number) => {
    const mix = (a: number, b: number) => (Math.abs(b - a) < 0.002 ? b : a + (b - a) * step);
    now.shore = mix(now.shore, goal.shore);
    now.wave = mix(now.wave, goal.wave);
    now.calm = mix(now.calm, goal.calm);
    now.colors.forEach((c, i) => (now.colors[i] = mix(c, goal.colors[i])));
  };

  const loop = (ms: number) => {
    if (!running) return;
    frame = requestAnimationFrame(loop);
    const dt = ms - last;
    if (dt < FRAME_MS) return;
    last = ms;
    if (dt < 400) {
      clock += dt / 1000;
      approach(Math.min(1, dt / 420));
      slow = Math.max(0, slow + (dt > 55 ? 1 : -0.25));
      if (slow > 24) {
        slow = 0;
        if (quality > 0.5) quality *= 0.72;
        else {
          still = true;
          running = false;
          cancelAnimationFrame(frame);
          now = { ...goal, colors: goal.colors.slice() };
        }
      }
    }
    draw();
  };

  const redraw = () => {
    if (!running) draw();
  };
  const sizes = new ResizeObserver(redraw);
  sizes.observe(canvas);

  const background = gl.getExtension('KHR_parallel_shader_compile');
  let waiting = 0;
  const begin = () => {
    if (background && !gl.isContextLost() && !gl.getProgramParameter(beach, background.COMPLETION_STATUS_KHR)) {
      waiting = window.setTimeout(begin, 40);
      return;
    }
    ready = prepare();
    if (!ready) return;
    draw();
    onReady();
    if (wanted) painter.setRunning(true);
  };
  waiting = window.setTimeout(begin, 0);

  let wanted = false;
  const painter: SeaPainter = {
    set(view) {
      const next = target(view);
      if (next.wave === goal.wave && next.calm === goal.calm) now.shore = next.shore;
      goal = next;
      if (!running) {
        now = { ...goal, colors: goal.colors.slice() };
        draw();
      }
    },
    setRunning(value) {
      wanted = value;
      if (!ready || still || value === running) return;
      running = value;
      last = performance.now();
      if (value) frame = requestAnimationFrame(loop);
      else cancelAnimationFrame(frame);
    },
    destroy() {
      running = false;
      window.clearTimeout(waiting);
      cancelAnimationFrame(frame);
      sizes.disconnect();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
  return painter;
}
