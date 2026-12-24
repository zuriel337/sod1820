// The one light and the one stone of the walk: a small material that every object shares, so that the flame of the Hall is the flame of the page.
// Colours are written as they should appear on the screen; nothing here is a product component.
import * as THREE from "three";
export const raw = hex => { const n = parseInt(hex.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
export const LAMPS = {
  dark: { bg: "#080c2e", amb: [.34, .35, .5], flame: [1.5, 1.04, .6], hall: 1, room: [.2, .19, .32], tones: ["#f3d7a2", "#e8a55c", "#e58a76", "#c09ce6", "#8eaaf9"], ink: "#fff1d0", gold: "#f6c95f", stone: "#8f86a8", glow: "#ffb765", people: "#f0a58c" },
  parchment: { bg: "#cdae78", amb: [.76, .66, .5], flame: [.72, .5, .26], hall: .94, room: [.62, .5, .34], tones: ["#96641c", "#b0602a", "#9c4432", "#6d5690", "#2f57a6"], ink: "#38210f", gold: "#c98a1e", stone: "#dfc592", glow: "#ffd98a", people: "#a8492f" },
  light: { bg: "#dce6f7", amb: [.93, .94, .97], flame: [.26, .22, .14], hall: 1, room: [.86, .87, .9], tones: ["#b98a2c", "#cf7d35", "#bd5a47", "#7058b4", "#2b56c4"], ink: "#14235c", gold: "#d89a2a", stone: "#efe9dc", glow: "#fff0c0", people: "#c0583f" },
};
export function airOf(light) {
  const lamp = LAMPS[light];
  return { uFlame: { value: new THREE.Vector3(0, 0, -3) }, uFire: { value: new THREE.Vector3(...lamp.flame) }, uAmb: { value: new THREE.Vector3(...lamp.amb) }, uReach: { value: 2 }, uFog: { value: raw(lamp.bg) }, uFar: { value: new THREE.Vector2(14, 46) }, uHole: { value: new THREE.Vector3(0, 0, 0) }, uRim: { value: raw(lamp.glow) } };
}
const vertex = `
varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vD;
#ifdef SWING
attribute vec2 aHinge; uniform float uOpen;
#endif
#ifdef TINTED
attribute vec3 aTint;
#endif
void main(){
  vec3 p=position,n=normal; vUv=uv; vC=vec3(1.);
  #ifdef SWING
  float q=clamp(uOpen*1.75-aHinge.y*.75,0.,1.); q=q*q*(3.-2.*q); float a=-sign(aHinge.x)*q*1.53,c=cos(a),s=sin(a); p.x-=aHinge.x; p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); p.x+=aHinge.x; n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
  #endif
  #ifdef TINTED
  vC=aTint;
  #endif
  #ifdef USE_INSTANCING
  p=(instanceMatrix*vec4(p,1.)).xyz; n=mat3(instanceMatrix)*n;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vC*=instanceColor;
  #endif
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*n); vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e;
}`;
const fragment = `
varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying vec3 vC; varying float vD;
uniform sampler2D map; uniform vec3 uTint,uFlame,uFire,uAmb,uFog,uHole,uRim,uSelf; uniform vec2 uFar; uniform float uReach,uAlpha,uShine;
void main(){
  float hole=distance(vW.xy,uHole.xy);
  if(uHole.z>0.&&hole<uHole.z) discard;
  vec4 t=vec4(1.);
  #ifdef MAPPED
  t=texture2D(map,vUv); if(t.a<.02) discard;
  #endif
  vec3 base=t.rgb*uTint*vC,n=normalize(vN); if(!gl_FrontFacing) n=-n;
  vec3 l=uFlame-vW; float d=length(l); l/=max(d,.001);
  float f=1./(1.+pow(d/uReach,2.)); f*=f; float wrap=max(0.,dot(n,l)*.62+.38);
  float day=.74+.26*max(0.,dot(n,normalize(vec3(.35,.8,.6))));
  vec3 v=normalize(cameraPosition-vW); float s=pow(max(0.,dot(n,normalize(l+v))),26.)*f*uShine;
  vec3 col=base*(uAmb*day+uFire*f*wrap*1.25)+uFire*s*base+base*uSelf;
  if(uHole.z>0.) col=mix(uRim*1.15,col,smoothstep(0.,.03+uHole.z*.35,hole-uHole.z));
  col=mix(col,uFog,smoothstep(uFar.x,uFar.y,vD));
  gl_FragColor=vec4(col,t.a*uAlpha);
}`;
export function lit(air, { map, tint = "#ffffff", self = 0, shine = 0, alpha = 1, swing, tinted, side = THREE.FrontSide, clear = false, own = {} } = {}) {
  const m = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, side, transparent: clear || alpha < 1, depthWrite: !clear,
    uniforms: { ...air, map: { value: map || null }, uTint: { value: raw(tint) }, uSelf: { value: new THREE.Vector3(self, self, self) }, uShine: { value: shine }, uAlpha: { value: alpha }, ...(swing ? { uOpen: swing } : {}), ...own }, defines: { ...(map ? { MAPPED: 1 } : {}), ...(swing ? { SWING: 1 } : {}), ...(tinted ? { TINTED: 1 } : {}) } });
  return m;
}
export const pictureOf = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error(src)); im.src = src; });
export function sheet(source, { near = false, repeat } = {}) {
  const t = source instanceof HTMLImageElement ? new THREE.Texture(source) : new THREE.CanvasTexture(source); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  if (near) { t.magFilter = THREE.NearestFilter; } if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
export function canvasOf(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; }
const seeded = (n = 7) => () => (n = (n * 16807) % 2147483647) / 2147483647;
// Coursed stone, drawn once: blocks of uneven tone with a light upper edge and a dark joint.
export function masonry(grain, rows = 8, seed = 11) {
  const roll = seeded(seed);
  return canvasOf(1024, 1024, (g, w, h) => {
    const rh = h / rows; g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) { let x = -roll() * 90; const cuts = []; while (x < w) { const bw = 120 + roll() * 170; cuts.push([x, bw]); x += bw; }
      for (const [bx, bw] of cuts) { const v = 176 + roll() * 62 | 0; g.fillStyle = `rgb(${v},${v - 8},${v - 20})`; g.fillRect(bx, r * rh, bw, rh); g.fillStyle = "#ffffff66"; g.fillRect(bx + 3, r * rh + 3, bw - 6, 3); g.fillStyle = "#1a102055"; g.fillRect(bx, r * rh, 3, rh); g.fillRect(bx, (r + 1) * rh - 4, bw, 4); } }
    g.globalCompositeOperation = "multiply"; g.globalAlpha = .55; g.drawImage(grain, 0, 0, w, h);
  });
}
export const letterFace = "Rubik,Arial,sans-serif";
export function word(text, { size = 200, color = "#fff", weight = 800, pad = .25, width } = {}) {
  const probe = document.createElement("canvas").getContext("2d"); probe.font = `${weight} ${size}px ${letterFace}`; const w = width || Math.ceil(probe.measureText(text).width + size * pad * 2), h = Math.ceil(size * 1.4);
  const c = canvasOf(w, h, g => { g.font = `${weight} ${size}px ${letterFace}`; g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl"; g.fillStyle = color; g.fillText(text, w / 2, h * .54); }); return { canvas: c, ratio: w / h };
}
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (v, a = 0, b = 1) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export function release(root) { root.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) { m.uniforms?.map?.value?.dispose?.(); m.dispose(); } }); }
// One binding for every book: the photographed cover, its leather re-dyed, its title set in gold.
export const coverOf = (image, title, coat) => canvasOf(400, 540, (g, w, h) => { g.save(); g.scale(-1, 1); g.drawImage(image, -w, 0, w, h); g.restore(); if (coat) { const im = g.getImageData(0, 0, w, h), d = im.data; for (let k = 0; k < d.length; k += 4) if (d[k + 2] > d[k] * 1.12) { const v = (d[k] * .2 + d[k + 1] * .4 + d[k + 2] * .4) / 92; d[k] = coat[0] * v; d[k + 1] = coat[1] * v; d[k + 2] = coat[2] * v; } g.putImageData(im, 0, 0); }
      const words = title.split(" "), lines = []; for (const one of words) { if (lines.length && (lines.at(-1) + " " + one).length < 9) lines[lines.length - 1] += ` ${one}`; else lines.push(one); } const size = Math.min(76, 215 / Math.max(...lines.map(l => l.length)) * 1.6, 250 / lines.length); g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl"; g.font = `800 ${size}px ${letterFace}`; lines.forEach((l, k) => { const y = h / 2 + (k - (lines.length - 1) / 2) * size * 1.06; g.fillStyle = "#0008"; g.fillText(l, w / 2, y + 3); g.fillStyle = "#ffdc86"; g.fillText(l, w / 2, y); }); });
