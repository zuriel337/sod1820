// The light of the one tree: strands, twigs and leaves drawn by a small program on the browser's own WebGL, no library. Light runs from the leaves down into the trunk,
// the way the material of every wing runs into the one river under it. Nothing the reader needs is drawn here: names, numbers and doors are the page's own words, and the
// stage shows them with or without this layer. It rests when nobody moves, when it is out of sight and in a hidden tab.
import { DEPTH, project } from "./treeShape2029.js";

const CAMERA = `uniform mat3 uTurn;uniform vec3 uTarget;uniform vec4 uAt;uniform vec2 uSize;uniform float uTime,uGrow,uPixel;uniform float uOn[14];
vec3 view(vec3 p,float s,float t){p.x+=sin(uTime*.55+p.y*.012+s*6.)*2.6*t*t;p.z+=cos(uTime*.43+p.x*.01+s*5.)*3.*t*t;vec3 q=uTurn*(p-uTarget)*uAt.z;float k=${DEPTH}./max(120.,${DEPTH}.-q.z);return vec3(uAt.x+q.x*k,uAt.y-q.y*k,q.z);}
vec4 place(vec2 s){return vec4(s.x/uSize.x*2.-1.,1.-s.y/uSize.y*2.,0.,1.);}`;
const LINE_V = `attribute vec3 aP,aQ;attribute vec4 aS;attribute vec2 aW;${CAMERA}varying vec4 vS;varying float vOn,vDeep,vEdge,vNear;
void main(){vec3 a=view(aP,aS.w,aS.y),b=view(aQ,aS.w,aS.y);vec2 d=b.xy-a.xy;d=length(d)>.0001?normalize(d):vec2(0.,1.);float k=mix(1.,uAt.z,.42),w=aW.x*k;float half_=w*.5+4.+5.*aW.y;
 gl_Position=place(a.xy+vec2(-d.y,d.x)*aS.x*half_);vS=aS;vS.x*=half_;vOn=uOn[int(aS.z)];vDeep=smoothstep(-260.,190.,a.z);vEdge=w*.5;vNear=clamp(uAt.z-1.,0.,1.);}`;
const LINE_F = `precision highp float;varying vec4 vS;varying float vOn,vDeep,vEdge,vNear;uniform vec3 uTone,uDeep,uGold;uniform float uTime,uGrow,uDay,uPixel,uThin;
void main(){float v=abs(vS.x),t=vS.y;if(t>uGrow)discard;float core=smoothstep(vEdge+.75/uPixel,max(0.,vEdge-.6/uPixel),v),halo=exp(-v*v*.075)*mix(.34,.12,uDay);
 float trunk=1.-smoothstep(.2,.5,t),thread=step(.62,vS.w)*(1.-vNear)*(1.-smoothstep(.5,.98,t))*(1.-uDay),run=fract(t*1.6+uTime*(.055+vS.w*.05)+vS.w*7.),pulse=pow(1.-abs(run*2.-1.),14.);
 vec3 base=mix(mix(uDeep,uTone,.35+.5*t),uGold,clamp(smoothstep(.5,1.,vOn)*.92+trunk*(.42+.58*step(.3,vS.w))+thread,0.,1.));
 float power=mix(.42,1.,vDeep)*mix(mix(.5,.2,vNear),mix(1.,.74,vNear),max(vOn,trunk*mix(.8,.3,vNear)))*smoothstep(0.,.05,t)*(1.-.94*smoothstep(.84,1.,t))*mix(1.,.62*uThin,trunk);
 float a=(core*(.5+.5*pulse)+halo*(.6+1.5*pulse))*power+smoothstep(.03,0.,abs(uGrow-t))*core*step(uGrow,1.);
 vec3 lit=mix(base,vec3(1.),(1.-uDay)*pulse*.3);a=clamp(a*.95,0.,1.);gl_FragColor=vec4(lit*a,a*mix(.9,1.,uDay));}`;
const LEAF_V = `attribute vec3 aP;attribute vec4 aS;attribute vec2 aW;${CAMERA}varying float vOn,vSeed,vKind,vDeep,vSoft,vShow,vNear;
void main(){vec3 a=view(aP,aS.w,1.);gl_Position=place(a.xy);vOn=uOn[int(aS.z)];vSeed=aS.w;vKind=aW.y;vDeep=smoothstep(-260.,190.,a.z);float blur=clamp(abs(a.z)/320.,0.,1.)*step(1.3,uAt.z);vSoft=blur;
 vNear=uAt.z-1.;vShow=smoothstep(aS.y,aS.y+.06,uGrow);float s=aW.x*(${DEPTH}./max(120.,${DEPTH}.-a.z))*mix(1.,uAt.z,.62);gl_PointSize=min((aW.y<0.?aW.x*mix(1.,uAt.z,.5):s*(6.+6.*blur)*vShow)*uPixel,500.);}`;
const LEAF_F = `precision highp float;varying float vOn,vSeed,vKind,vDeep,vSoft,vShow,vNear;uniform vec3 uTone,uDeep,uGold;uniform float uTime,uDay;
void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;
 if(vKind<0.){float m=exp(-r*r*3.4)*(1.-r)*mix(.06,.07,uDay)*vShow;vec3 c=mix(uDeep,uTone,vSeed);gl_FragColor=vec4(c*m,m*mix(.5,1.,uDay));return;}
 float beat=.72+.28*sin(uTime*(.7+vSeed)+vSeed*40.),core=smoothstep(mix(.24,.6,vSoft),mix(.1,.2,vSoft),r),halo=exp(-r*r*mix(9.,4.,vSoft))*mix(.5,.34,uDay),ray=exp(-abs(p.x)*22.)*exp(-abs(p.y)*3.6)+exp(-abs(p.y)*22.)*exp(-abs(p.x)*3.6);
 vec3 c=mix(uTone,uGold,clamp(smoothstep(.5,1.,vOn)*.4+step(.5,vKind)*.75+step(.72,vSeed)*.85,0.,1.));float a=(core*mix(1.,.45,vSoft)+halo+ray*.5*step(.5,vKind))*beat*mix(.4,1.,vDeep)*mix(mix(.62,.3,clamp(vNear,0.,1.)),1.,vOn);
 a=clamp(a,0.,1.);gl_FragColor=vec4(mix(c,vec3(1.),(1.-uDay)*core*.25)*a,a*mix(.8,1.,uDay));}`;

/** Any colour role of the page, as the numbers the light needs. */
function readColours(host) {
  const probe = document.createElement("i"), pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
  host.append(probe);
  const read = (value) => { probe.style.color = value; pen.clearRect(0, 0, 1, 1); pen.fillStyle = getComputedStyle(probe).color; pen.fillRect(0, 0, 1, 1); return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).map((part) => part / 255); };
  const colours = { tone: read("var(--tree-tone)"), deep: read("var(--tree-deep)"), gold: read("var(--royal-gold)"), page: read("var(--s29-page)") };
  probe.remove(); return colours;
}
function program(gl, vertex, fragment) {
  const made = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const shader = gl.createShader(kind); gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(made, shader); }
  ["aP", "aQ", "aS", "aW"].forEach((name, index) => gl.bindAttribLocation(made, index, name));
  gl.linkProgram(made); if (!gl.getProgramParameter(made, gl.LINK_STATUS)) return null;
  const at = {}; for (let i = 0; i < gl.getProgramParameter(made, gl.ACTIVE_UNIFORMS); i += 1) { const name = gl.getActiveUniform(made, i).name.replace("[0]", ""); at[name] = gl.getUniformLocation(made, name); }
  return { made, at };
}
// One vertex: point, the point after it, [side, how far along, wing, seed], [width, kind].
const STRIDE = 12;
function ribbons(lines) {
  const data = [], index = []; let base = 0;
  for (const { points, wing, seed, width, from, to, kind = 0 } of lines) { const n = points.length / 3;
    for (let i = 0; i < n; i += 1) { const p = points.slice(i * 3, i * 3 + 3), q = i + 1 < n ? points.slice(i * 3 + 3, i * 3 + 6) : p.map((v, d) => v * 2 - points[(i - 1) * 3 + d]), t = from + (to - from) * i / (n - 1);
      for (const side of [-1, 1]) data.push(...p, ...q, side, t, wing, seed, width, kind); if (i) index.push(base - 2, base - 1, base, base, base - 1, base + 1); base += 2; } }
  return { data: new Float32Array(data), index: new Uint16Array(index) };
}

/** Without the light program (an old device, a blocked graphics card) the same tree is drawn with a pen: the strands alone, still, by the same camera. */
function drawnTree(canvas) {
  const pen = canvas.getContext("2d"), host = canvas.parentElement; if (!pen) return null;
  let colours = readColours(host), strands = [], pixel = 1; const css = (c, a) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")} / ${a})`;
  return {
    paint() { colours = readColours(host); },
    size() { pixel = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.round(canvas.clientWidth * pixel); canvas.height = Math.round(canvas.clientHeight * pixel); },
    plant(tree) { strands = [...tree.strands, ...tree.twigs.filter((twig) => twig.width > 1)]; },
    draw({ cam, on, shift }) {
      pen.setTransform(pixel, 0, 0, pixel, 0, 0); pen.clearRect(0, 0, canvas.width, canvas.height); pen.lineCap = "round";
      for (const { points, wing, width, from } of strands) { const lit = on[wing] > .5; pen.beginPath();
        for (let i = 0; i < points.length; i += 6) { const at = project(cam, [points[i], points[i + 1], points[i + 2]]); pen[i ? "lineTo" : "moveTo"](at.x + shift[0], at.y + shift[1]); }
        pen.lineWidth = width; pen.strokeStyle = lit || !from && wing % 2 ? css(colours.gold, lit ? .8 : .3) : css(colours.tone, cam.zoom > 1.4 ? .16 : .42); pen.stroke(); }
    },
    stop() {},
  };
}

export function startTreeLight(canvas, plain = false) {
  const gl = !plain && canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" }); if (!gl) return drawnTree(canvas);
  const line = program(gl, LINE_V, LINE_F), leaf = program(gl, LEAF_V, LEAF_F); if (!line || !leaf) return null;
  const buffers = { lines: gl.createBuffer(), index: gl.createBuffer(), leaves: gl.createBuffer() }, host = canvas.parentElement; let count = 0, points = 0, thin = 1, pixel = 1, colours = null;
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (let i = 0; i < 4; i += 1) gl.enableVertexAttribArray(i);
  const layout = (stride, sizes) => { let offset = 0; sizes.forEach((size, i) => { if (size) gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, offset * 4); offset += size; }); };
  const paint = () => { colours = readColours(host); };
  paint();
  return {
    paint,
    size(soft = 1) { const width = canvas.clientWidth, height = canvas.clientHeight; pixel = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2400000 / Math.max(1, width * height))) * soft; canvas.width = Math.round(width * pixel); canvas.height = Math.round(height * pixel); gl.viewport(0, 0, canvas.width, canvas.height); },
    plant(tree, frame) {
      const lines = ribbons([...tree.strands.map((s) => ({ ...s, kind: .6 })), ...tree.twigs]); count = lines.index.length;
      // Many strands meet in one trunk: each gives less, and each covers what is behind it, so the middle stays sapphire and gold instead of burning white under the names.
      thin = Math.max(.34, Math.min(1, 30 / Math.max(1, tree.strands.length)));
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers.lines); gl.bufferData(gl.ARRAY_BUFFER, lines.data, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, lines.index, gl.STATIC_DRAW);
      // The air around the tree: a few wide, faint lights behind the crown and along the trunk.
      const wide = frame.narrow ? 210 : 420, mist = [[0, -frame.trunk * .3, .75], [0, frame.reachY * .16, .9], ...tree.tips.map((tip, i) => [tip[0] * .72, tip[1] * .78, i % 2 ? .25 : .8])].flatMap(([x, y, s]) => [x, y, -90, 0, 0, 0, s, wide, -1]);
      const all = new Float32Array([...mist, ...tree.leaves.flatMap(({ at, wing, seed, size, t, kind }) => [...at, 0, t, wing, seed, size, kind ? 1 : 0])]); points = all.length / 9;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers.leaves); gl.bufferData(gl.ARRAY_BUFFER, all, gl.STATIC_DRAW);
    },
    draw({ cam, time, grow, on, shift }) {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!count) return;
      const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), turn = [cy, sy * sp, -sy * cp, 0, cp, sp, sy, -cy * sp, cy * cp], day = (colours.page[0] + colours.page[1] + colours.page[2]) / 3 > .5 ? 1 : 0;
      const use = ({ made, at }) => { gl.useProgram(made); gl.uniformMatrix3fv(at.uTurn, false, turn); gl.uniform3fv(at.uTarget, cam.target); gl.uniform4f(at.uAt, cam.x + shift[0], cam.y + shift[1], cam.zoom, 0); gl.uniform2f(at.uSize, canvas.width / pixel, canvas.height / pixel); gl.uniform1f(at.uTime, time); gl.uniform1f(at.uGrow, grow); gl.uniform1f(at.uPixel, pixel); gl.uniform1f(at.uDay, day); if (at.uThin) gl.uniform1f(at.uThin, day ? 1 : thin); gl.uniform1fv(at.uOn, on); gl.uniform3fv(at.uTone, colours.tone); gl.uniform3fv(at.uDeep, colours.deep); gl.uniform3fv(at.uGold, colours.gold); };
      const leaves = (from, n) => { use(leaf); gl.bindBuffer(gl.ARRAY_BUFFER, buffers.leaves); gl.disableVertexAttribArray(1); layout(9, [3, 0, 4, 2]); gl.drawArrays(gl.POINTS, from, n); gl.enableVertexAttribArray(1); };
      use(line); gl.bindBuffer(gl.ARRAY_BUFFER, buffers.lines); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.index); layout(STRIDE, [3, 3, 4, 2]); gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0); leaves(0, points);
    },
    stop() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
