// 337 · מהלך המים של נהר הרמזים. הנהר עובר תמיד בצד הפנוי של כל תמונה ובלב כל מדליון, ולכן הוא נגזר מהסידור שעל המסך ולא נכתב ביד.
// כאן רק גאומטריה וציור. אין כאן נתונים, ואין קריאה למסד.

const MAX_TURN = 0.95; // הטיה מרבית של המים: מעבר לזה הגדה נשברת במקום להתעקל

/** stops: { y, x } קבוע (מדליון) או { y, left, right } (תמונה שהמים עוקפים). מחזיר נקודות מסודרות של אמצע הנהר. */
export function riverCourse2029(stops, width) {
  const reach = width * (width < 720 ? 0.21 : 0.15), middle = width / 2;
  const knots = stops.map((stop) => {
    if (stop.x != null) return { y: stop.y, x: stop.x };
    const free = (stop.left + stop.right) / 2 < middle ? (stop.right + width) / 2 : stop.left / 2;
    return { y: stop.y, x: Math.min(middle + reach, Math.max(middle - reach, free)) };
  }).sort((a, b) => a.y - b.y).filter((knot, i, all) => i === 0 || knot.y - all[i - 1].y > 8);
  // ארבעה מעברים מרככים פנייה חדה בין שתי תמונות סמוכות, מחציתה בכל צד
  for (let pass = 0; pass < 4; pass += 1) for (let i = 1; i < knots.length; i += 1) {
    const limit = (knots[i].y - knots[i - 1].y) * MAX_TURN * (2 / Math.PI), gap = knots[i].x - knots[i - 1].x;
    const extra = Math.abs(gap) - limit;
    if (extra > 0) { knots[i].x -= Math.sign(gap) * extra / 2; knots[i - 1].x += Math.sign(gap) * extra / 2; }
  }
  return knots;
}

export function riverCentre2029(knots, y) {
  if (!knots.length) return 0;
  if (y <= knots[0].y) return knots[0].x;
  for (let i = 1; i < knots.length; i += 1) if (y < knots[i].y) {
    const a = knots[i - 1], b = knots[i];
    return a.x + (b.x - a.x) * (0.5 - 0.5 * Math.cos(Math.PI * (y - a.y) / (b.y - a.y)));
  }
  return knots.at(-1).x;
}

/** שני מקורות: עד המפגש כל נהר רחוק מהאמצע, והמרחק נסגר בעקומה רכה. fork = { from, to, reach }. */
export const riverApart2029 = (fork, y) => (!fork || y >= fork.to ? 0 : fork.reach * (0.5 + 0.5 * Math.cos(Math.PI * Math.max(0, (y - fork.from) / (fork.to - fork.from)))));

/** אותו מהלך כנתיב SVG: הנהר הקבוע שנראה מיד, בלי WebGL ובתנועה מופחתת. */
export function riverPath2029(knots, from, to, { step = 26, fork = null, side = 1 } = {}) {
  const at = (y) => `${(riverCentre2029(knots, y) + side * riverApart2029(fork, y)).toFixed(1)} ${y.toFixed(1)}`;
  let path = `M${at(from)}`;
  for (let y = from + step; y < to; y += step) path += `L${at(y)}`;
  return `${path}L${at(to)}`;
}

export const RIVER_KNOTS_DRAWN = 12;
/** רק הנקודות שליד החלק המצויר, כדי שהציור יישאר זול גם בנהר ארוך מאוד. */
export function riverKnotsNear2029(knots, from, to) {
  let start = 0;
  while (start < knots.length - 2 && knots[start + 1].y < from) start += 1;
  let end = start;
  while (end < knots.length - 1 && knots[end].y < to) end += 1;
  return knots.slice(start, Math.min(end + 1, start + RIVER_KNOTS_DRAWN));
}

export const RIVER_FALLS_DRAWN = 3;
/** המפלים שליד החלק המצויר. מפל = { from, to } בגובה הנהר; ביניהם המים צונחים ישר למטה. */
export const riverFallsNear2029 = (falls = [], from, to) => falls.filter((fall) => fall.to > from - 160 && fall.from < to + 60).slice(0, RIVER_FALLS_DRAWN);

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
// הצבעים מגיעים מתפקידי הערכה (ספיר, תכלת, זהב). כאן רק האור, העומק והזרימה.
// plunge: צניחה, בריכה, ערפל וראש המפל הקרוב. ההשפעות של מפלים סמוכים מתמזגות, ולכן אין קו חד ביניהם.
const FRAGMENT = `precision highp float;
uniform vec2 uR,uK[${RIVER_KNOTS_DRAWN}],uSpan,uF[${RIVER_FALLS_DRAWN}];uniform float uD,uY,uW,uH,uT,uCalm,uDay;uniform int uN;uniform vec3 uSapphire,uAzure,uGold,uFork;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.55;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}
vec4 plunge(float y){vec4 r=vec4(0.,0.,0.,-1e4);for(int i=0;i<${RIVER_FALLS_DRAWN};i++){vec2 f=uF[i];if(f.y<=f.x)continue;float p=(y-f.y-22.)/46.,m=(y-f.y-16.)/66.;r.x=max(r.x,smoothstep(f.x-6.,f.x+34.,y)*(1.-smoothstep(f.y-4.,f.y+70.,y)));r.y=max(r.y,exp(-p*p));r.z=max(r.z,exp(-m*m));if(abs(y-f.x)<abs(y-r.w))r.w=f.x;}return r;}
vec2 course(float y){vec2 r=vec2(uK[0].y,0.);for(int i=0;i<${RIVER_KNOTS_DRAWN - 1};i++){if(i>=uN-1)break;vec2 a=uK[i],b=uK[i+1];if(y>=a.x){float L=max(b.x-a.x,1.),t=clamp((y-a.x)/L,0.,1.);r=vec2(mix(a.y,b.y,.5-.5*cos(3.14159*t)),(b.y-a.y)*1.5708/L*sin(3.14159*t));}}return r;}
void main(){
 float x=gl_FragCoord.x/uD,y=uY+(uR.y-gl_FragCoord.y)/uD;vec2 c=course(y);
 if(uFork.z>0.&&y<uFork.y){float L=uFork.y-uFork.x,t=clamp((y-uFork.x)/L,0.,1.),s=x<c.x?-1.:1.;c.x+=s*uFork.z*(.5+.5*cos(3.14159*t));c.y-=s*uFork.z*1.5708/L*sin(3.14159*t);}
 vec4 F=plunge(y);float drop=F.x,pool=F.y;
 float grow=(1.+.09*sin(y*.0061)+.05*sin(y*.0173+1.3)+.5*drop+.62*pool)*mix(.5,1.,smoothstep(uSpan.x,uSpan.x+420.,y));
 float d=(x-c.x)/(uH*grow*sqrt(1.+c.y*c.y)),a=abs(d);
 float ends=smoothstep(uSpan.x-8.,uSpan.x+26.,y)*(1.-smoothstep(uSpan.y-190.,uSpan.y,y));
 float side=smoothstep(0.,uW*.12,x)*(1.-smoothstep(uW*.88,uW,x));
 float g=exp(-max(a-1.1,0.)*1.35)*ends*side*(1.-.55*uCalm);
 vec4 col=vec4(mix(uSapphire*.62,uSapphire*.16,uDay)*g,g*.34*uDay);
 if(F.z>.002){float haze=fbm(vec2(x*.013-uT*.05,y*.017-uT*.16))*F.z*exp(-pow((x-c.x)/(uH*2.7),2.))*(1.-.6*uCalm);col+=vec4(mix(uAzure,vec3(1.),.45)*haze*.62,haze*.42)*side*(1.-col.a);}
 if(a<1.1){
  float t=uT*(1.-.6*uCalm),flow=y-t*46.;
  float warp=fbm(vec2(d*1.4,flow*.0062));vec2 q=vec2(d*2.3+warp*1.8,flow*.011);
  float n=fbm(q),r=fbm(q*2.1+vec2(3.,-t*.22));
  vec3 deep=uSapphire*vec3(.05,.13,.27),mid=uSapphire*vec3(.42,.66,.98);
  vec3 w=mix(deep,mid,smoothstep(.3,.74,n));
  w=mix(w,uAzure*vec3(.62,.86,1.08),pow(max(0.,1.-abs(r-.5)*7.),3.)*mix(.52,.2,uCalm));
  w+=mix(uGold,vec3(1.),.45)*pow(max(0.,1.-abs(n-.62)*16.),4.)*mix(.5,.08,uCalm);
  float s=hash(floor(vec2(d*46.,flow/4.)));
  w+=vec3(1.,.94,.76)*step(.989,s)*pow(.5+.5*sin(t*4.+s*90.),6.)*(1.-uCalm);
  if(drop+pool>.002){
   float fast=y*.0052-uT*mix(1.15,.4,uCalm),strand=fbm(vec2(d*8.5+sin(y*.01)*.12,fast)),veil=fbm(vec2(d*21.,fast*1.7+4.));
   vec3 sheet=mix(uSapphire*vec3(.1,.22,.42),uAzure*vec3(.72,.92,1.1),smoothstep(.34,.72,strand));sheet+=vec3(1.)*pow(smoothstep(.5,.86,veil),2.)*.62;
   w=mix(w,sheet,drop*.94);
   float churn=fbm(vec2(d*6.+uT*.25,y*.05-uT*.7));w=mix(w,mix(uAzure,vec3(1.),.72),pool*smoothstep(.36,.66,churn)*.86);
  }
  w*=1.-.6*smoothstep(.5,1.,a)*(1.-.45*drop);w+=uAzure*.1*exp(-pow((d+.32)*4.,2.))*(1.-uCalm*.5);
  float e=1.5/(uH*uD);
  float body=1.-smoothstep(1.-e,1.+e,a),bank=smoothstep(.955-e,.975,a)*(1.-smoothstep(1.085-e,1.1,a));
  float k=(a-.955)/.145,l=.5+.5*sin(k*12.+1.2),grain=noise(vec2(d*90.,y*.35));
  float sweep=pow(.5+.5*sin(y*.012-t*.8+d),10.);
  vec3 gold=mix(uGold*vec3(.3,.22,.1),mix(uGold,vec3(1.,.9,.62),.28),l)+vec3(1.,.93,.7)*(sweep*mix(.55,.12,uCalm)+step(.86,grain)*.16);
  float lip=(y-F.w-5.-10.*d*d)/2.6;lip=exp(-lip*lip);w=mix(w,mix(uGold,vec3(1.,.93,.7),.4),lip*.9);
  bank*=1.-.72*pool;
  vec4 river=vec4(mix(w,gold,bank),1.)*max(body,bank)*ends;
  col=river+col*(1.-river.a);
 }
 gl_FragColor=col;}`;

const UNIFORMS = ["uR", "uK", "uF", "uSpan", "uD", "uY", "uW", "uH", "uT", "uCalm", "uDay", "uN", "uSapphire", "uAzure", "uGold", "uFork"];

/** מצייר אחד לכל נהר. מחזיר null כשאין WebGL, והנהר הקבוע נשאר לבדו. */
export function riverPainter2029(canvas) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
  if (!gl) return null;
  const shader = (type, source) => {
    const made = gl.createShader(type);
    gl.shaderSource(made, source); gl.compileShader(made);
    return gl.getShaderParameter(made, gl.COMPILE_STATUS) ? made : null;
  };
  const vertex = shader(gl.VERTEX_SHADER, VERTEX), fragment = shader(gl.FRAGMENT_SHADER, FRAGMENT);
  const program = vertex && fragment && gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const place = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0);
  const at = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]));
  return {
    /** scene: width, height, density, top (מקום הקנבס בנהר), half, knots, span, look. band = הרצועה הנראית בלבד. */
    paint(scene, time, band = null) {
      const w = Math.round(scene.width * scene.density), h = Math.round(scene.height * scene.density);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      const from = Math.max(0, band ? band[0] - scene.top : 0), to = Math.min(scene.height, band ? band[1] - scene.top : scene.height);
      if (to <= from) return;
      gl.scissor(0, Math.floor(h - to * scene.density), w, Math.ceil((to - from) * scene.density));
      const near = riverKnotsNear2029(scene.knots, scene.top + from - 40, scene.top + to + 40);
      const flat = new Float32Array(RIVER_KNOTS_DRAWN * 2);
      near.forEach((knot, i) => flat.set([knot.y, knot.x], i * 2));
      gl.uniform2fv(at.uK, flat); gl.uniform1i(at.uN, near.length);
      const drops = new Float32Array(RIVER_FALLS_DRAWN * 2);
      riverFallsNear2029(scene.falls, scene.top + from, scene.top + to).forEach((fall, i) => drops.set([fall.from, fall.to], i * 2));
      gl.uniform2fv(at.uF, drops);
      gl.uniform3f(at.uFork, scene.fork?.from || 0, scene.fork?.to || 0, scene.fork?.reach || 0);
      gl.uniform2f(at.uR, w, h); gl.uniform2f(at.uSpan, scene.span[0], scene.span[1]);
      gl.uniform1f(at.uD, scene.density); gl.uniform1f(at.uY, scene.top); gl.uniform1f(at.uW, scene.width); gl.uniform1f(at.uH, scene.half);
      gl.uniform1f(at.uT, time); gl.uniform1f(at.uCalm, scene.look.calm ? 1 : 0); gl.uniform1f(at.uDay, scene.look.day ? 1 : 0);
      gl.uniform3fv(at.uSapphire, scene.look.sapphire); gl.uniform3fv(at.uAzure, scene.look.azure); gl.uniform3fv(at.uGold, scene.look.gold);
      gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    close() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
