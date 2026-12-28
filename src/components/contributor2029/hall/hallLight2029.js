// The light of the hall: one small shader on the browser's own WebGL, no library. It draws the band of the sky that narrows into the river, and nothing the reader needs:
// without WebGL, or before it starts, the still gradient in the stylesheet stands in its place. It rests when nobody moves, when it is out of sight and in a hidden tab.
const VERTEX = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FRAGMENT = `precision highp float;
uniform vec2 R;uniform float S,T,D,H,W,N,Y,E,X;uniform vec2 M;uniform vec3 A,B,G;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return v;}
void main(){
 vec2 s=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/D;s.x-=X;float y=s.y+S,t=clamp(y/H,0.,1.);t=t*t*(3.-2.*t);
 float run=clamp((y-H)/420.,0.,1.),sway=sin((y-H)/mix(330.,230.,N))*run*mix(min(74.,W*.055),5.,N);
 float c=mix(W*mix(.3,.5,N),mix(W*.5,W-3.,N),t*t)+sway,w=mix(W*.3,W*.44,N)*(1.-t)+mix(58.,13.,N);
 float sky=1.-t;vec2 q=vec2(s.x,y)+M*18.*sky;float d=(q.x-c)/w;
 float flow=y/mix(230.,620.,sky)-T*mix(.16,.035,sky);
 float bend=f(vec2(d*1.1,flow*.9)+3.);float mist=f(vec2(d*1.7+bend*1.6,flow*1.5));
 float body=exp(-d*d*mix(2.6,1.5,sky))*(.18+.95*mist*mist);
 float halo=exp(-abs(d)*mix(mix(1.1,2.2,N),1.5,sky))*.16;
 float silk=0.,gold=0.;
 for(int i=0;i<6;i++){float k=float(i),o=(k-2.5)*.27+sin(flow*(1.1+k*.13)+k*1.7)*.2+(n(vec2(flow*1.3+k*9.,k))-.5)*mix(.34,.75,sky);
  float g=abs(d-o)*w,l=(.7/(g+.7)+exp(-g/mix(7.,11.,sky))*.2)*(.45+.55*n(vec2(y/mix(120.,190.,sky)-T*(.5+k*.07),k*5.)));if(i==2||i==3)gold+=l;else silk+=l;}
 float glint=pow(n(vec2(d*w/4.5+bend*3.,y/21.-T*1.5)),6.)*exp(-d*d*2.4)*pow(1.-sky,3.)*1.7;
 float at=exp(-pow((y-Y)/170.,2.))*(1.-sky*.8),past=smoothstep(60.,-60.,y-Y)*(1.-sky);
 vec2 cell=(s+vec2(0.,S*.55)+M*7.)/38.,id=floor(cell),fr=fract(cell)-.5;float r=h(id);vec2 off=vec2(h(id+3.),h(id+7.))-.5;
 float dust=step(.72,r)*smoothstep(.055*r,0.,length(fr-off*.7))*(.35+.65*r)*sky*(.6+.4*sin(T*.7+r*40.));
 float veil=pow(f(vec2(s.x/420.+bend*.4,y/360.-T*.012)),2.4)*sky*.85;
 float dawn=(exp(-pow((y-H)/3.5,2.))*exp(-pow((q.x-c)/(W*.17),2.))*.5+exp(-pow((y-H)/64.,2.))*exp(-pow((q.x-c)/(W*.13),2.))*.34);
 float a1=body*.78+halo+veil*.6,a2=silk*.52+dust*.8+glint*.5,a3=gold*(.36+.4*past+.7*at)+glint*at+body*at*.35+dawn;
 vec3 deep=mix(B,A,clamp(mist*1.5-.15,0.,1.)),lit=mix(A,vec3(1.),E);
 vec3 col=(deep*a1+lit*a2+G*a3)/max(a1+a2+a3,.001);
 float edge=mix(smoothstep(-X,W*.1,s.x)*smoothstep(R.x/D-X,W*.9,s.x),1.,N)*smoothstep(-150.,170.,y);
 float a=clamp((1.-exp(-(a1+a2+a3)*1.25))*edge+(h(s+T)-.5)/160.,0.,1.);gl_FragColor=vec4(col*a,a);}`;

/** Any CSS colour of the page's roles, as the numbers the shader needs. */
function readColours(host) {
  const probe = document.createElement("i"), pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  host.append(probe);
  const read = (value) => { probe.style.color = value; pen.clearRect(0, 0, 1, 1); pen.fillStyle = getComputedStyle(probe).color; pen.fillRect(0, 0, 1, 1); return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).map((part) => part / 255); };
  const colours = { tone: read("var(--rh-tone)"), deep: read("var(--rh-deep)"), gold: read("var(--royal-gold)"), page: read("var(--s29-page)") };
  probe.remove(); return colours;
}
// The light layer opens this far above the hall, so it has no upper edge (the stylesheet holds the same number).
const REST = 9000, ABOVE = 180;

export function startHallLight(canvas, frame, { still = false } = {}) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) { const shader = gl.createShader(kind); gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader); }
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries([..."RSTDHWNYEXMABG"].map((name) => [name, gl.getUniformLocation(program, name)]));
  const host = canvas.parentElement; let place = frame, scale = 1, soft = 1, handle = 0, clock = 0, last = 0, moved = performance.now(), seen = true, slow = 0, lean = [0, 0], aim = [0, 0], glow = null;
  const paint = () => { const { tone, deep, gold, page } = readColours(host), light = (page[0] + page[1] + page[2]) / 3 > .5; gl.uniform3fv(at.A, tone); gl.uniform3fv(at.B, deep); gl.uniform3fv(at.G, gold); gl.uniform1f(at.E, light ? 0 : .55); };
  const size = () => { const width = canvas.clientWidth, height = canvas.clientHeight; scale = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(900000 / Math.max(1, width * height))) * soft;
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(at.R, canvas.width, canvas.height); gl.uniform1f(at.D, scale); };
  const draw = () => { const box = host.getBoundingClientRect(), top = canvas.getBoundingClientRect().top - box.top - ABOVE, reader = window.innerHeight * .52 - box.top - ABOVE;
    glow = glow === null || still ? reader : glow + (reader - glow) * .12; lean = still ? [0, 0] : lean.map((value, index) => value + (aim[index] - value) * .06);
    gl.uniform1f(at.S, top); gl.uniform1f(at.T, clock); gl.uniform1f(at.H, place.sky); gl.uniform1f(at.W, place.width); gl.uniform1f(at.X, place.left); gl.uniform1f(at.N, place.narrow ? 1 : 0); gl.uniform1f(at.Y, still ? -9999 : glow); gl.uniform2f(at.M, ...lean); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  // The light slows to rest a few seconds after the last movement, so an open page costs nothing.
  const step = (now) => { handle = 0; if (!seen || document.hidden) return; const calm = Math.max(0, Math.min(1, (REST - (now - moved)) / 2500)), gap = now - last;
    if (gap >= 30) { if (last && gap < 400) { clock += Math.min(gap, 60) / 1000 * calm; slow = slow * .9 + gap * .1; if (slow > 58 && soft > .5) { soft -= .25; slow = 0; size(); } } last = now; draw(); }
    if (calm > 0) handle = requestAnimationFrame(step); else last = 0; };
  const wake = () => { moved = performance.now(); if (still) { handle ||= requestAnimationFrame(() => { handle = 0; draw(); }); } else handle ||= requestAnimationFrame(step); };
  const tilt = (event) => { if (event.pointerType === "mouse") { aim = [event.clientX / window.innerWidth - .5, event.clientY / window.innerHeight - .5]; wake(); } };
  const looks = new MutationObserver(() => { paint(); wake(); }); looks.observe(document.documentElement, { attributes: true });
  const watch = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; if (seen) wake(); }); watch.observe(host);
  const events = [["scroll", wake], ["resize", () => { size(); wake(); }], ["pointermove", tilt]]; for (const [name, act] of events) window.addEventListener(name, act, { passive: true });
  document.addEventListener("visibilitychange", wake);
  paint(); size(); draw(); canvas.dataset.lit = "yes"; wake();
  return { place(next) { place = next; size(); wake(); }, stop() { cancelAnimationFrame(handle); looks.disconnect(); watch.disconnect(); for (const [name, act] of events) window.removeEventListener(name, act); document.removeEventListener("visibilitychange", wake); gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
}
