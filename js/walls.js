/* Live wallpapers: small WebGL scenes that move very slowly. They run at reduced resolution and at most 30 frames a second,
   stop while somebody is studying or the page is hidden, and give up on a device that is too slow for them. */
'use strict';
const WALLS = {                                    // the still pictures are files: img/wall/<name>-light.jpg and -dark.jpg
  still: ['lagoon', 'shore', 'mist', 'dawn', 'dusk', 'deep', 'dunes', 'glass', 'tide', 'stars', 'paper', 'plain'],
  live: ['caustics', 'drift', 'silk', 'night', 'clouds', 'motes']
};
const isLive = w => WALLS.live.includes(w);

const GL_HEAD = `precision highp float;
uniform vec2 R; uniform float T, D;               // size, time, 0 = light 1 = dark
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
vec3 tone(vec3 a, vec3 b, vec3 c, float x){ return x<.5?mix(a,b,smoothstep(0.,1.,x*2.)):mix(b,c,smoothstep(0.,1.,x*2.-1.)); }
`;
const GL_TAIL = `
void main(){ vec2 u=gl_FragCoord.xy/R, p=vec2((u.x-.5)*R.x/R.y,u.y); vec3 c=scene(p,u,T); c+=(hash(gl_FragCoord.xy+fract(T))-.5)/200.; gl_FragColor=vec4(c,1.); }`;

const SCENES = {
  /* sunlight on the floor of a shallow lagoon */
  caustics: `float web(vec2 p,float t){ p+=.22*vec2(sin(p.y*1.7+t*.21),cos(p.x*1.9-t*.17)); vec2 i=floor(p), f=fract(p); float a=8., b=8.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)), k=i+g; vec2 o=.5+.42*sin(t*.38+6.283*vec2(hash(k),hash(k+17.3))); vec2 r=g+o-f; float d=dot(r,r); if(d<a){ b=a; a=d; } else if(d<b) b=d; } float e=sqrt(b)-sqrt(a); return pow(1.-smoothstep(0.,.42,e),3.); }
vec3 scene(vec2 p,vec2 u,float t){ float d=fbm(p*1.1+t*.02), w=web(p*2.6+vec2(0.,t*.03),t)*.85+web(p*4.3+vec2(t*.02,3.),t*1.15)*.45, k=.45+.75*d; vec3 L=tone(vec3(.70,.895,.925),vec3(.82,.945,.958),vec3(.93,.982,.982),clamp(u.y*.75+d*.4,0.,1.))+w*k*vec3(.15,.085,.075); vec3 N=tone(vec3(.012,.05,.11),vec3(.015,.10,.19),vec3(.03,.19,.29),clamp(u.y*.8+d*.35,0.,1.))+w*k*vec3(.03,.13,.155)*(.35+u.y*.65); return mix(min(L,vec3(1.)),N,D); }`,
  /* slow curtains of colour */
  drift: `vec3 scene(vec2 p,vec2 u,float t){ t*=.05; vec2 q=p*.72; float a=fbm(q+vec2(t,-t*.6)), b=fbm(q*1.2+a*1.7+vec2(-t*.7,t*.4)), c=fbm(q*.8-b*1.3+vec2(t*.3,t)); vec3 L=mix(vec3(.90,.968,.975),vec3(.64,.875,.92),smoothstep(.25,.70,a)); L=mix(L,vec3(.78,.84,.965),smoothstep(.36,.70,b)*.85); L=mix(L,vec3(.99,.925,.88),smoothstep(.42,.70,c)*.75); vec3 N=mix(vec3(.012,.045,.11),vec3(.02,.24,.32),smoothstep(.25,.68,a)); N=mix(N,vec3(.13,.12,.36),smoothstep(.36,.70,b)*.75); N=mix(N,vec3(.03,.34,.33),smoothstep(.40,.68,c)*.6); return mix(L,N,D); }`,
  /* folds of cloth in soft side light */
  silk: `float fold(vec2 p,float t){ float w=noise(p*vec2(.9,.6)+t*.03)*1.15+noise(p*.5-t*.02+7.)*1.1, x=p.x*1.15+p.y*.95+w; return sin(x*5.6+t*.10)*.20+sin(x*9.7-t*.07+w*1.8)*.085+sin(x*17.+t*.05+w*3.)*.022; }
vec3 scene(vec2 p,vec2 u,float t){ float e=.004, h=fold(p,t), dx=(fold(p+vec2(e,0.),t)-h)/e, dy=(fold(p+vec2(0.,e),t)-h)/e; vec3 n=normalize(vec3(-dx*.62,-dy*.62,1.)); float l=clamp(dot(n,normalize(vec3(-.55,.50,.85))),0.,1.), s=pow(clamp(dot(n,normalize(vec3(-.30,.28,1.))),0.,1.),30.); vec3 L=tone(vec3(.66,.865,.905),vec3(.80,.935,.955),vec3(.945,.985,.988),smoothstep(.12,1.,l))+s*.035; vec3 N=tone(vec3(.008,.028,.075),vec3(.013,.075,.14),vec3(.030,.185,.27),smoothstep(.12,1.,l))+s*vec3(.015,.06,.075); return mix(min(L,vec3(1.)),N,D); }`,
  /* a calm sea with a low light */
  night: `vec3 scene(vec2 p,vec2 u,float t){ float hz=.56; vec3 c; float g=exp(-pow((p.x-.18)*1.5,2.)-pow((u.y-hz)*4.2,2.)); vec3 skyL=mix(vec3(.985,.93,.87),vec3(.76,.90,.95),smoothstep(hz,1.,u.y)), skyN=mix(vec3(.05,.13,.25),vec3(.010,.028,.075),smoothstep(hz,1.,u.y)); vec3 sky=mix(skyL+g*vec3(.03,.03,0.),skyN+g*vec3(.10,.13,.15),D); if(u.y>hz) c=sky; else { float d=(hz-u.y)/hz, z=1./(d+.05); float w=fbm(vec2(p.x*z*1.2,z*2.2+t*.16))*.6+fbm(vec2(p.x*z*2.6+t*.05,z*4.2-t*.10))*.4; float gl=exp(-pow((p.x-.18)*2.1/(d+.35),2.))*smoothstep(.50,.78,w)*(1.-d*.5); vec3 sL=mix(vec3(.80,.93,.95),vec3(.60,.84,.89),d)+(w-.5)*.10+gl*vec3(.12,.09,.05), sN=mix(vec3(.035,.13,.23),vec3(.008,.035,.085),d)+(w-.5)*vec3(.02,.045,.06)+gl*vec3(.20,.27,.29); c=mix(sL,sN,D); } c=mix(c,sky,exp(-pow((u.y-hz)*46.,2.))*.7); return min(c,vec3(1.)); }`,
  /* high clouds passing */
  clouds: `vec3 scene(vec2 p,vec2 u,float t){ vec2 q=vec2(p.x*1.1+t*.012,p.y*1.9-t*.002); float a=fbm(q*1.5), b=fbm(q*3.1+a*1.6+t*.006), c=smoothstep(.42,.86,a*.62+b*.46), s=smoothstep(.40,.90,fbm(q*1.5+vec2(.10,.14))*.62+b*.46); vec3 L=mix(mix(vec3(.80,.925,.965),vec3(.60,.83,.92),u.y),vec3(.985,.995,1.),c); L-=(s-c)*vec3(.05,.03,.02)*step(c,s); vec3 N=mix(mix(vec3(.05,.12,.22),vec3(.012,.035,.09),u.y),vec3(.16,.25,.36),c*.75); return mix(L,N,D); }`,
  /* specks of light drifting through still water; stars at night */
  motes: `vec3 layer(vec2 p,float t,float k,float size){ vec2 g=p*k; g.y+=t*.035*(1.+k*.05); g.x+=sin(t*.05+k)*.4; vec2 i=floor(g), f=fract(g)-.5; float r=hash(i+k*3.7); vec2 o=vec2(hash(i+1.3)-.5,hash(i+8.1)-.5)*.7; float d=length(f-o), tw=.55+.45*sin(t*(.25+r*.5)+r*40.); return vec3(step(.62,r)*tw*(smoothstep(size,0.,d)+.28*smoothstep(size*4.5,0.,d))); }
vec3 scene(vec2 p,vec2 u,float t){ float v=fbm(p*.9+t*.012); vec3 L=tone(vec3(.72,.89,.93),vec3(.84,.948,.96),vec3(.945,.985,.985),clamp(u.y*.8+v*.4-.05,0.,1.)), N=tone(vec3(.018,.055,.13),vec3(.012,.035,.09),vec3(.008,.02,.055),clamp(u.y*.9+v*.3-.1,0.,1.))+smoothstep(.5,.85,v)*vec3(.01,.05,.07); vec3 s=layer(p,t,5.,.045)+layer(p+7.,t,9.,.06)*.7+layer(p-3.,t,15.,.075)*.5; return mix(min(L+s*vec3(.20,.12,.10),vec3(1.)),N+s*vec3(.55,.75,.80),D); }`
};

/* One running scene on one canvas */
class LiveWall {
  constructor(canvas, name, dark, blur) {
    this.c = canvas; this.dark = dark; this.blur = blur; this.t0 = 40; this.scale = 1; this.raf = 0;
    const gl = this.gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); if (!gl) throw new Error('no webgl');
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; };
    const p = this.p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, make(gl.FRAGMENT_SHADER, GL_HEAD + SCENES[name] + GL_TAIL)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = { R: gl.getUniformLocation(p, 'R'), T: gl.getUniformLocation(p, 'T'), D: gl.getUniformLocation(p, 'D') }; this.onLost = e => { e.preventDefault(); this.stop(); }; canvas.addEventListener('webglcontextlost', this.onLost); this.size();
  }
  size() { const k = .5 * Math.min(devicePixelRatio || 1, 1.5) * this.scale / (1 + this.blur / 9), w = Math.max(48, Math.round(innerWidth * k)), h = Math.max(48, Math.round(innerHeight * k)); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; this.gl.viewport(0, 0, w, h); } this.draw(); }
  draw() { const { gl, u } = this; gl.uniform2f(u.R, this.c.width, this.c.height); gl.uniform1f(u.T, this.t0); gl.uniform1f(u.D, this.dark ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  run() {
    if (this.raf) return; let last = 0, late = 0, n = 0;
    const f = now => {
      this.raf = requestAnimationFrame(f); const d = now - last; if (d < 31) return; last = now; if (d > 400) return this.draw();
      this.t0 += d / 1000; this.draw(); if (++n > 20 && d > 55) late++; if (n > 90) { if (late > 30) { if (this.scale > .5) { this.scale *= .6; this.size(); } else { this.stop(); return; } } n = 21; late = 0; }
    };
    this.raf = requestAnimationFrame(f);
  }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  end() { this.stop(); this.c.removeEventListener('webglcontextlost', this.onLost); this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
