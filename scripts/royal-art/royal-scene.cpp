// Royal scenery: the Temple seen from the gates of the palace, ray marched once and kept as a picture. Same gold and same light as royal-art.cpp.
// g++ -O3 -march=native -ffast-math -pthread royal-scene.cpp -o royal-scene
// royal-scene <gate|lake|court> <night|day> <width> <height> <aa> <out.raw>      Output: w,h int32, then w*h*4 float32 linear RGB (alpha 1).
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <string>
#include <thread>
#include <vector>
#include <atomic>
#include <algorithm>
using namespace std; typedef float F;
struct V{F x,y,z;V(F a=0):x(a),y(a),z(a){}V(F a,F b,F c):x(a),y(b),z(c){}};
static inline V operator+(V a,V b){return V(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V operator-(V a,V b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V operator*(V a,V b){return V(a.x*b.x,a.y*b.y,a.z*b.z);} static inline V operator*(V a,F s){return V(a.x*s,a.y*s,a.z*s);}
static inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline F len(V a){return sqrtf(dot(a,a));} static inline V norm(V a){return a*(1/len(a));}
static inline F clamp(F v,F a,F b){return v<a?a:v>b?b:v;} static inline F mix(F a,F b,F t){return a+(b-a)*t;} static inline V mix(V a,V b,F t){return a+(b-a)*t;}
static inline F sst(F a,F b,F v){F t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);} static const F PI=3.14159265f;
static inline F grain(F n){F s=sinf(n)*43758.5453f;return s-floorf(s);}
static F noise(F x,F y,F z){F i=floorf(x),j=floorf(y),k=floorf(z);x-=i;y-=j;z-=k;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);F r=0;for(int a=0;a<8;a++){F p=a&1,q=(a>>1)&1,s=a>>2;r+=(p?x:1-x)*(q?y:1-y)*(s?z:1-z)*grain((i+p)*127.1f+(j+q)*311.7f+(k+s)*74.7f);}return r;}
static F fbm(F x,F y,F z){F a=.5f,s=0;for(int i=0;i<5;i++){s+=a*noise(x,y,z);x=x*2.03f+7;y=y*2.03f+3;z*=2.03f;a*=.5f;}return s;}
static bool DAY=false; static int MODE=0; static bool TALL=false; // 0 gate, 1 lake, 2 court
static F ASPECT=1.5f, INNER=3.2f;

// ── the gate: screens of arches, one behind the other ──
enum{STONE,GOLD,CLOTH,FLOORM};
static inline F box2(F x,F y,F a,F b){F p=fabsf(x)-a,q=fabsf(y)-b;return min(max(p,q),0.f)+sqrtf(max(p,0.f)*max(p,0.f)+max(q,0.f)*max(q,0.f));}
static inline F smin(F a,F b,F k){F h=max(k-fabsf(a-b),0.f)/k;return min(a,b)-h*h*k*.25f;}
struct Screen{F z,inner,spring,r,colr;}; static vector<Screen> SC;
// outside arch: its opening begins at the outer face of the column and swings away from the middle
static F screen(V p,const Screen&s,int&m){
  F ax=fabsf(p.x),z=p.z-s.z;F cx=s.inner+s.colr; // axis of the column
  F y=p.y; F best;m=STONE;
  // shaft with flutes, base and capital
  F dx=ax-cx,r=sqrtf(dx*dx+z*z),a=atan2f(z,dx);F top=s.spring-.62f*s.colr/.42f;F k=s.colr/.42f;
  F ent=1-.10f*clamp(y/top,0,1);F shaft=r-(s.colr*.80f*ent-.016f*k*powf(fabsf(cosf(a*9)),3));shaft=max(shaft*.86f,y-top);
  F base=max(r-(s.colr*(1.16f-.18f*sst(.16f*k,.62f*k,y))),y-.66f*k)*.8f;base=min(base,sqrtf((r-s.colr*1.0f)*(r-s.colr*1.0f)+(y-.70f*k)*(y-.70f*k))-.065f*k);
  F t=(y-top)/(s.spring-top);F flare=s.colr*(.80f+.46f*powf(clamp(t,0,1),2.2f))+.035f*k*powf(max(0.f,cosf(a*8)),4)*sinf(PI*clamp(t,0,1));F cap=max(r-flare,fabsf(y-(top+s.spring)*.5f)-(s.spring-top)*.5f)*.7f;
  F abac=max(box2(dx,z,s.colr*1.24f,s.colr*1.24f),fabsf(y-s.spring-.05f*k)-.085f*k)-.015f*k;
  best=min(min(shaft,base),min(cap,abac));
  F g1=sqrtf((r-s.colr*.84f)*(r-s.colr*.84f)+(y-top)*(y-top))-.045f*k,g2=max(box2(dx,z,s.colr*1.27f,s.colr*1.27f),fabsf(y-s.spring-.05f*k)-.022f*k),g3=sqrtf((r-s.colr*.80f)*(r-s.colr*.80f)+(y-top+.14f*k)*(y-top+.14f*k))-.020f*k;F g=min(g1,min(g2,g3));
  // the wall above: outer arch, inner great arch, mouldings along both edges
  F Y=y-s.spring-.13f*k;
  auto arch=[&](F c,F R,F h){F q=fabsf(ax-c);/* slightly pointed */F o=R*.16f;F X=q+o,RR=R+o;return Y*h>0?sqrtf(X*X+Y*h*Y*h)-RR:q-R;};
  F oR=s.r;F o1=arch(cx+s.colr*.80f+oR,oR,.96f); // outer opening
  F iR=cx-s.colr*.80f;F o2=arch(0,iR,.80f); // the great opening over the middle
  F edge=min(o1,o2);F wall=max(-edge,-Y);F th=.30f*k;
  F body=max(wall,fabsf(z)-th);F q1=wall+.13f*k;F step=max(q1,fabsf(z)-th*1.32f);F q2=wall+.30f*k;F step2=max(q2,fabsf(z)-th*1.18f);
  F rib=max(sqrtf((edge-.075f*k)*(edge-.075f*k)+(fabsf(z)-th)*(fabsf(z)-th))-.052f*k,-Y);
  best=min(best,min(min(body,step),min(step2,rib))*.86f);
  F gl=max(sqrtf((edge-.205f*k)*(edge-.205f*k)+(fabsf(z)-th*1.34f)*(fabsf(z)-th*1.34f))-.020f*k,-Y);g=min(g,gl);
  if(g<best){best=g;m=GOLD;}return best;}
static const F BW=.52f; struct Ban{F x,z,top,h,w;}; static vector<Ban> BN;
static F bannerShape(F x,F y,const Ban&b){F yy=b.top-y;F tip=b.h-.62f*b.w+ .62f*b.w*(1-fabsf(x)/b.w)*1.6f;return max(fabsf(x)-b.w,max(-yy,yy-tip));}
static F banner(V p,const Ban&b,int&m){F x=fabsf(p.x)-b.x;F yy=b.top-p.y;F wave=.045f*sinf(x*7.5f+.6f+yy*.5f)*sst(0,1.6f,yy)+.03f*sinf(x*3.2f-yy*1.3f);F s=bannerShape(x,p.y,b);F d=max(s,fabsf(p.z-b.z-wave)-.012f)*.8f;m=CLOTH;
  F rod=max(sqrtf((p.y-b.top-.03f)*(p.y-b.top-.03f)+(p.z-b.z)*(p.z-b.z))-.034f,fabsf(x)-b.w-.13f);rod=min(rod,len(V(fabsf(x)-b.w-.16f,p.y-b.top-.03f,p.z-b.z))-.062f);if(rod<d){d=rod;m=GOLD;}return d;}
static F field(V p,int&m){F d=1e9;m=STONE;int k;
  if(MODE!=1){for(auto&s:SC){F q=fabsf(p.z-s.z)-1.0f;if(q>.6f&&q<d){d=min(d,q);continue;}F e=screen(p,s,k);if(e<d){d=e;m=k;}}for(auto&b:BN){F q=max(max(fabsf(fabsf(p.x)-b.x)-b.w-.3f,fabsf(p.z-b.z)-.2f),fabsf(p.y-b.top+b.h*.5f)-b.h*.5f-.3f);if(q>.4f){d=min(d,q);continue;}F e=banner(p,b,k);if(e<d){d=e;m=k;}}}
  F fl=p.y;if(MODE!=1&&fl<d){d=fl;m=FLOORM;}return d;}
static F fd(V p){int m;return field(p,m);}
static V nrm(V p,F e){V a(e,-e,-e),b(-e,-e,e),c(-e,e,-e),d(e,e,e);return norm(a*fd(p+a)+b*fd(p+b)+c*fd(p+c)+d*fd(p+d));}

// ── the Temple, at the end of the palace: the white and gold front of the Heichal above its courts (Middot 3-4: a front as wide as it is high, the tall opening of the Ulam under five beams, steps before it) ──
static F PZ=150,PY=0,PS=1; // distance, foot and scale
static const F HY=10.4f,HT=35.4f,HW=12.5f,OW=2.9f,OH=22.0f; // foot, top, half width; half width and top of the opening
static F far(V p,int&m){F d=1e9;m=0;F ax=fabsf(p.x),y=p.y,z=p.z;auto add=[&](F e,int k){if(e<d){d=e;m=k;}};auto box=[&](F X,F hx,F zc,F hz,F y0,F y1){return max(max(fabsf(ax-X)-hx,fabsf(z-zc)-hz),max(y0-y,y-y1));};
  // the mount and the court wall, with its corner chambers and its gate
  add((y-.9f+.62f*max(0.f,ax-31)+.55f*max(0.f,-18.5f-z)+.9f*(noise(p.x*.33f,p.z*.33f,2)-.5f)*sst(29.f,33.f,max(ax,-z+11.f)))*.62f,4);F wall=box(0,29,-15,1.0f,0,7.6f);F gate=box(0,5.0f,-15.4f,1.9f,0,9.3f);F hole=max(ax-1.8f,y-7.0f);add(max(min(wall,gate),-hole),0);add(box(0,1.9f,-14.2f,.2f,0,7.1f),3);
  add(box(29,1.0f,4,19,0,7.6f),0);add(box(29.6f,3.3f,-14.6f,3.3f,0,10.6f),0);add(box(29.6f,3.6f,-14.6f,3.6f,10.0f,10.9f),1);add(box(0,29,-15,1.25f,7.2f,7.75f),1);add(box(29,1.25f,4,19,7.2f,7.75f),1);add(box(0,5.3f,-15.4f,2.2f,8.9f,9.6f),1);
  add(max(max(fabsf(z+17.4f)-.16f,max(ax-2.25f,y-7.5f)),-hole),1);add(max(fabsf(ax-3.7f)-.38f,max(fabsf(z+17.4f)-.34f,y-8.9f)),0);
  // battlements along the wall
  {F u=ax/1.5f,f=fabsf(u-floorf(u)-.5f)*1.5f;add(max(max(f-.40f,fabsf(z+15.f)-.8f),max(ax-26,max(7.7f-y,y-8.7f)))*.8f,0);}
  // the steps up to the Ulam
  for(int k=0;k<6;k++)add(box(0,15.5f-k*.45f,-3.4f+k*.95f,1.2f+k*.05f,0,3.4f+k*1.40f),0);add(box(0,17.5f,14,14.6f,0,HY-.25f),0);
  // the Heichal: a wide front, a narrower house behind it
  F hall=box(0,HW,3,3,0,HT);F open=max(ax-OW,y-OH);hall=max(hall,-max(open,HY-y));add(hall,0);add(box(0,HW*.72f,18,13,0,HT),0);add(box(0,OW+.1f,2.4f,.2f,HY,OH+.1f),2);
  // four columns with gilded feet and capitals
  for(int k=0;k<2;k++){F x=ax-(k?10.6f:5.6f),r=sqrtf(x*x+(z+.25f)*(z+.25f));F fl=.045f*powf(fabsf(cosf(atan2f(x,z+.25f)*7)),2);add(max(r-1.0f+fl,max(HY-y,y-26.8f)),0);add(max(r-1.32f,fabsf(y-HY-.45f)-.45f),1);add(max(r-(1.0f+.42f*sst(25.4f,27.2f,y)),max(25.4f-y,y-27.3f))*.8f,1);}
  // bands of gold, the five beams over the opening and its frame
  add(box(0,HW+.45f,2.8f,3.6f,27.3f,28.2f),1);add(box(0,HW+.7f,2.8f,3.9f,HT-1.3f,HT-.1f),1);add(box(0,HW+.25f,2.9f,3.2f,30.9f,31.2f),1);
  for(int k=0;k<5;k++)add(box(0,OW+.55f+k*.36f,-.1f,.42f,OH+.35f+k*.92f,OH+.80f+k*.92f),1);
  add(max(max(fabsf(z+.12f)-.22f,max(ax-OW-.42f,max(HY-y,y-OH-.3f))),-open),1);
  // the crown of the roof: a stepped parapet with gilded points
  {F u=ax/2.12f,f=(fabsf(u-floorf(u)-.5f))*2.12f;F h=y-HT;add(max(max(f-.72f+.46f*sst(.5f,.75f,h),fabsf(z-.2f)-.55f),max(ax-HW,max(-h,h-1.15f)))*.75f,0);add(max(max(f+(h-1.1f)*.16f-.15f,fabsf(z-.2f)-.16f),max(ax-HW,max(1.1f-h,h-2.1f)))*.8f,1);}
  return d;}
static F far1(V p){int m;return far(p,m);}
static V SKYT,SKYH,GLOWC,MOON; static F MX,MY;
static V sky(V d,bool stars){F e=max(0.f,d.y);F az=atan2f(d.x,d.z);V c=mix(SKYH,SKYT,powf(clamp(e*1.75f,0,1),.62f));
  F g=expf(-(az*az)*5.5f-(e-.02f)*(e-.02f)*24.f);c=c+GLOWC*g;F g2=expf(-(az*az)*1.4f-e*e*7.f);c=c+GLOWC*(.30f*g2);
  // long clouds lit from the horizon
  F u=az*2.6f,v=e*7.2f;F f=fbm(u*1.6f+2,v*1.9f+1,3.3f);F f2=fbm(u*3.4f+9,v*3.1f+5,8.1f);F cl=sst(.44f,.78f,f*.72f+f2*.32f)*expf(-powf((e-.20f)*3.7f,2));c=mix(c,(DAY?V(1.0f,.93f,.82f):V(.022f,.056f,.135f))+GLOWC*(.62f*expf(-az*az*2.6f)),cl*(DAY?.55f:.62f));
  if(MODE==2&&!DAY){ // ribbons of light
    for(int i=0;i<3;i++){F ph=i*2.1f;F yc=.33f+.10f*i+.085f*sinf(az*2.7f+ph)+.05f*sinf(az*6.1f-ph*1.7f);F w=.012f+.05f*noise(az*3+ph,1,ph);F up=e-yc;F b=up>0?expf(-up*(7.f+3*i)):expf(up/w);F fold=.45f+.55f*powf(noise(az*17+ph*5,e*1.2f,ph),1.4f);V rc=i==0?V(.03f,.36f,.42f):i==1?V(.06f,.20f,.62f):V(.26f,.10f,.52f);c=c+rc*(b*fold*.46f);}}
  if(stars&&!DAY){for(int l=0;l<2;l++){F s=l?92.f:40.f;F a=az*s,b=asinf(clamp(d.y,-1,1))*s;F i=floorf(a),j=floorf(b);F h=grain(i*13.1f+j*71.7f+l*5.f);if(h>(l?.945f:.93f)){F ox=.5f+.6f*(grain(h*91)-.5f),oy=.5f+.6f*(grain(h*37)-.5f);F q=(a-i-ox)*(a-i-ox)+(b-j-oy)*(b-j-oy);F m=grain(h*17);F br=(l?.55f:1.25f)*(.25f+m*m*1.5f);F s2=(l?.010f:.0042f)*(.6f+m);F t=br*expf(-q/s2)*sst(.05f,.24f,e)*(1-cl*.9f);if(!l&&m>.82f){F ax=fabsf(a-i-ox),ay=fabsf(b-j-oy);t+=.55f*expf(-ax*46)*expf(-ay*7.5f)+.55f*expf(-ay*46)*expf(-ax*7.5f);}c=c+mix(V(.72f,.86f,1.f),V(1.f,.86f,.58f),grain(h*53))*t;}}}
  if(MY>0){V mc=norm(V(sinf(MX)*cosf(MY),sinf(MY),cosf(MX)*cosf(MY)));V mu=norm(V(mc.z,0,-mc.x)),mv=V(mu.y*mc.z-mu.z*mc.y,mu.z*mc.x-mu.x*mc.z,mu.x*mc.y-mu.y*mc.x);F dx=dot(d,mu),dy=dot(d,mv),r=dot(d,mc)>0?sqrtf(dx*dx+dy*dy):9;F R=TALL?.052f:.046f;F disc=sst(R,R*.965f,r);F tex=.40f+.62f*sst(.28f,.70f,fbm(dx*38+3,dy*38,1));c=mix(c,MOON*tex,disc)+MOON*(.075f*expf(-r*9.f)+.022f*expf(-r*2.6f));}
  return c;}
static F pines(F az,F base,F amp,F scale,F seed){ // a ridge of pines: elevation of its edge
  F h=base+amp*(fbm(az*3.1f+seed,seed,0)-.35f)*1.6f;F best=0;for(int l=0;l<3;l++){F s=scale*(1+l*.63f);F a=az*s+seed*7+l*3.3f;F i=floorf(a);for(int k=-1;k<=1;k++){F r=grain((i+k)*31.7f+seed+l*11);F c=i+k+.5f+.5f*(r-.5f);F w=.46f+.30f*r;F H=amp*(.40f+.95f*r)/(1+l*.42f);F u=fabsf(a-c)/w;F t=1-u*(1+.30f*sinf(min(1.f,u)*34.f));if(t>0)best=max(best,H*t);}}return h+best;}
static V haze(V c,F f){return mix(c,DAY?V(.86f,.84f,.80f):V(.012f,.040f,.100f)+GLOWC*.13f,f);}
static V farShade(V p,V n,int m,V d){ // p in the Temple's own space
  F ax=fabsf(p.x),h=p.y;if(m==2||m==3){F u=ax/(m==2?OW:1.8f),v=(m==2?(h-HY)/(OH-HY):h/7.f);V c=mix(V(1.f,.80f,.46f),V(1.f,.52f,.16f),clamp(u*u*.7f+v*.35f,0,1));F fold=.88f+.12f*cosf(p.x*7.f);return c*((DAY?.85f:2.35f)*(m==2?fold:.62f)*(1.10f-.45f*v));}
  if(m==4)return (DAY?V(.46f,.50f,.42f):V(.016f,.034f,.066f))*(.55f+.75f*max(0.f,n.y)+.3f*noise(p.x*1.1f,p.y*2.f,p.z*1.1f))+(DAY?V(0):V(1.f,.62f,.28f)*(.030f*expf(-max(0.f,ax-26)*.22f)*sst(-3.f,1.f,h)));
  V key=norm(DAY?V(-.45f,.62f,-.65f):V(-.55f,.58f,-.60f));F k=max(0.f,dot(n,key)),up=.5f+.5f*n.y,rim=powf(1-fabsf(dot(n,d)),3);
  V alb=m==0?(DAY?V(.90f,.86f,.78f):V(.44f,.47f,.52f)):V(.90f,.60f,.20f);if(m==0){F jy=h/.95f,q=fabsf(jy-floorf(jy)-.5f);alb=alb*(1-.10f*sst(.40f,.50f,q));}
  V kc=DAY?V(1.25f,1.12f,.90f):V(.25f,.37f,.60f),am=DAY?V(.50f,.54f,.60f):V(.040f,.075f,.150f);V c=alb*(kc*k+am*up)+GLOWC*(rim*.30f);
  if(!DAY){ // lamps at the feet of the walls and of the columns, and the light that comes out of the opening
    V li(1.f,.70f,.36f);F front=clamp(-n.z*.8f+.35f,0,1);F foot=p.z>-4?expf(-max(0.f,h-HY)*.115f)*.66f+.050f:expf(-max(0.f,h-1.f)*.30f)*.46f+.030f;c=c+alb*li*(foot*front);
    F gx=max(0.f,ax-OW),gy=max(0.f,h-OH);if(p.z>-6)c=c+alb*li*(.80f*expf(-sqrtf(gx*gx+gy*gy)*.40f)*front);else{gx=max(0.f,ax-1.8f);gy=max(0.f,h-7.f);c=c+alb*li*(.55f*expf(-sqrtf(gx*gx+gy*gy)*.6f)*front);}
    if(m==1)c=c+V(1.f,.62f,.20f)*(.24f+.30f*powf(max(0.f,dot(d-n*(2*dot(d,n)),key)),8));}
  else if(m==1)c=c+V(.55f,.36f,.10f)*.5f;
  return c;}
static V backdrop(V d,bool hi){ // everything behind the gate
  V c=sky(d,hi);F az=atan2f(d.x,d.z),e=d.y/sqrtf(d.x*d.x+d.z*d.z);
  // the hill under the palace
  F mount=.020f+.030f*fbm(az*2.3f+4,1,2);if(e<mount)c=mix(c,haze(DAY?V(.40f,.52f,.62f):V(.020f,.050f,.115f),.45f),sst(mount,mount-.004f,e));
  // a quiet light stands above the Temple
  if(!DAY){F w=az/(.040f+.035f*e);c=c+V(.34f,.27f,.15f)*(expf(-w*w)*expf(-max(0.f,e-.10f)*3.1f)*.24f);}
  V o=V(0,1.7f,0)-V(0,PY,PZ);o=o*(1/PS);V dd=d;F t=(PZ/PS-52)/max(.2f,dd.z);bool hit=false;V p;int m=0;
  if(dd.z>.2f&&fabsf(az)<.42f)for(int i=0;i<190;i++){p=o+dd*t;F h=far(p,m);if(h<.012f+.00012f*t){hit=p.y>-9.f;break;}t+=h*.92f;if(p.z>34)break;}
  if(hit){F ee=.03f;V n=norm(V(far1(p+V(ee,0,0))-far1(p-V(ee,0,0)),far1(p+V(0,ee,0))-far1(p-V(0,ee,0)),far1(p+V(0,0,ee))-far1(p-V(0,0,ee))));V s=farShade(p,n,m,dd);c=haze(s,(DAY?.20f:.07f)+.55f*sst(1.f,-8.f,p.y));}
  // ridges of pines, nearer = darker; the valley in front of the palace stays open
  for(int l=0;l<3;l++){F open=expf(-az*az*(l==0?26.f:l==1?9.f:4.2f));F base=(MODE==1?-.016f:-.004f)-.016f*l-open*(.012f+.022f*l);F r=pines(az,base,.020f+.021f*l,58.f/(1+l*.55f),l*4.7f+1.3f);
    if(e<r){V t=DAY?mix(V(.42f,.52f,.50f),V(.16f,.27f,.26f),l*.5f):mix(V(.030f,.075f,.150f),V(.006f,.018f,.042f),l*.5f);F a=sst(r,r-.0016f,e);c=mix(c,t,a);F mist=expf(-max(0.f,r-e)*(26.f-5*l));(void)mist;}
    F my=base-.004f,mf=expf(-powf((e-my)*38.f/(1+l*.3f),2))*(.30f+.70f*fbm(az*7+l*5,e*24,l*2.f+.7f));c=mix(c,haze(V(0),1.f),clamp(mf*(DAY?.80f:.62f),0,1));}
  return c;}
struct Lamp{V p;V c;}; static vector<Lamp> LP;
static F shadow(V o,V l,F mx){F t=.03f,r=1;for(int i=0;i<34&&t<mx;i++){F h=fd(o+l*t);r=min(r,9.f*h/t+.02f);if(h<.002f)return 0;t+=clamp(h,.02f,.6f);}return clamp(r,0,1);}
static bool march(V o,V d,F mx,F&t,int&m){t=.02f;for(int i=0;i<210&&t<mx;i++){F h=field(o+d*t,m);if(h<.0007f*(1+t*.4f))return true;t+=h*.82f;}return false;}
static V shade(V o,V d,int depth){F t;int m;F zmax=26;bool hit=march(o,d,zmax,t,m);if(!hit){
    if(MODE==1&&d.y<0){ // the lake
      F k=-o.y/d.y;V p=o+d*k;F rp=clamp(4.f/k,0,1);V n=norm(V(.055f*(fbm(p.x*.9f,p.z*2.2f,1)-.47f)+.03f*rp*(fbm(p.x*3.3f,p.z*8.f,4)-.47f),1,.12f*(fbm(p.x*1.1f+5,p.z*2.6f,2)-.47f)));V r=d-n*(2*dot(d,n));r.y=max(.002f,fabsf(r.y));r=norm(r);F f=.10f+.90f*powf(1-fabsf(d.y),4);F s=0;V c(0);for(int i=0;i<5;i++){V q=r;q.y=max(.001f,q.y*(1+(i-2)*.10f)+(i-2)*.0045f);c=c+backdrop(norm(q),false);s++;}c=c*(1/s);return mix(DAY?V(.30f,.46f,.56f):V(.008f,.026f,.064f),c,f)*.86f;}
    return backdrop(d,depth==0);}
  V p=o+d*t,n=nrm(p,.0012f+.0004f*t);F ao=1,w=1;for(int i=1;i<=5;i++){F h=.055f*i*i*.55f;ao-=w*max(0.f,h-fd(p+n*h))*1.55f;w*=.66f;}ao=clamp(ao,.05f,1);
  V key=norm(DAY?V(-.35f,.55f,-.75f):V(-.42f,.62f,-.66f));V kc=DAY?V(1.18f,1.02f,.78f):V(.115f,.205f,.385f);V back=norm(V(.10f,.16f,1.f));V bc=DAY?V(.55f,.60f,.66f):V(.060f,.150f,.320f);
  V amb=DAY?mix(V(.52f,.46f,.38f),V(.62f,.70f,.80f),.5f+.5f*n.y):mix(V(.007f,.011f,.022f),V(.014f,.030f,.068f),.5f+.5f*n.y);
  V alb(.40f,.45f,.54f);F spec=.03f,gl=18;F var=fbm(p.x*2.2f,p.y*2.2f,p.z*2.2f);
  if(m==STONE){alb=(DAY?V(.80f,.74f,.65f):V(.36f,.43f,.55f))*(.78f+.42f*var);F jy=p.y/.62f,j=fabsf(jy-floorf(jy)-.5f);F seam=sst(.492f,.4995f,j);alb=alb*(1-.32f*seam);}
  if(m==CLOTH){alb=DAY?V(.055f,.13f,.36f):V(.030f,.085f,.27f);for(auto&b:BN){if(fabsf(p.z-b.z)<.2f&&fabsf(fabsf(p.x)-b.x)<b.w+.05f){F x=fabsf(p.x)-b.x;F s=bannerShape(x,p.y,b);if(s>-.055f&&s<-.026f)m=GOLD;F yy=p.y-(b.top-b.h*.40f),q=b.w*.62f;x/=q;yy/=q; // the crown of the palace
      F c1=box2(x,yy+.50f,.62f,.075f);F pts=1e9;for(int i=-2;i<=2;i++){F X=x-i*.31f;F H=i==0?.62f:abs(i)==1?.40f:.46f;F u=clamp((yy+.40f)/(H+.32f),0,1);pts=min(pts,max(fabsf(X-i*.10f*u)-.155f*(1-u),max(-.42f-yy,yy-H+.10f)));pts=min(pts,sqrtf((X-i*.10f)*(X-i*.10f)+(yy-H-.0f)*(yy-H-.0f))-.075f);}F cr=min(c1,pts);if(cr<0)m=GOLD;}}
    F fo=.5f+.5f*n.x;alb=alb*(.6f+.8f*fo);}
  if(m==FLOORM){F gx=p.x/3.2f+.5f,gz=p.z/3.2f;F a=fabsf(gx-floorf(gx)-.5f),b=fabsf(gz-floorf(gz)-.5f);F vein=powf(1-fabsf(fbm(p.x*.9f,p.z*.9f,2)-.5f)*2,16);alb=(DAY?V(.62f,.60f,.58f):V(.026f,.050f,.105f))*(.8f+.4f*var)+(DAY?V(.1f,.1f,.1f):V(.05f,.08f,.14f))*vein;F in=max(sst(.4938f,.4965f,a),sst(.4938f,.4965f,b));if(in>.5f)alb=mix(alb,V(.62f,.40f,.15f),(DAY?.55f:.62f)*expf(-max(0.f,t-3)*.13f));}
  V c(0);F ks=shadow(p+n*.01f,key,9);c=c+alb*kc*(max(0.f,dot(n,key))*ks*(DAY?1.f:1.f));c=c+alb*bc*(powf(max(0.f,dot(n,back)*.6f+.4f),2)*ao);c=c+alb*amb*ao;
  if(m==CLOTH&&!DAY)c=c+alb*V(.20f,.30f,.52f); // the cloth keeps its blue in the shade
  V r=d-n*(2*dot(d,n));
  if(!DAY||m==GOLD)for(auto&l:LP){V q=l.p-p;F D=len(q);if(D>6)continue;V L=q*(1/D);F nl=dot(n,L);F wrap=max(0.f,nl);if(wrap<=0&&m!=GOLD)continue;F at=1/(.10f+D*D);F sh=shadow(p+n*.012f,L,D-.10f);V lc=l.c*(at*sh*(DAY?.15f:1.f));c=c+alb*lc*wrap;if(m==GOLD)c=c+V(1.f,.70f,.30f)*lc*(powf(max(0.f,dot(r,L)),14)*1.5f);}
  if(m==GOLD){V g(1.f,.66f,.25f);F f5=powf(1-max(0.f,-dot(d,n)),5);V e=DAY?mix(V(.62f,.56f,.46f),V(1.3f,1.2f,1.0f),sst(-.2f,.9f,r.y)):mix(V(.020f,.022f,.030f),V(.16f,.24f,.40f),sst(-.3f,.8f,r.y))+GLOWC*(.55f*powf(max(0.f,r.z),3));F hs=powf(max(0.f,dot(r,key)),24);V hc=kc*(hs*3.4f*ks);c=c*.40f+g*(e+hc+V(1.f,.78f,.46f)*(DAY?.12f:.050f))*mix(.35f,1.f,ao)*(1+f5);}
  if(m==FLOORM||(m==GOLD&&p.y<.01f)){if(depth<1){V rr=r;rr.x+=.010f*(noise(p.x*9,p.z*9,0)-.5f);V q=shade(p+n*.02f,norm(rr),depth+1);F f=.10f+.62f*powf(1-max(0.f,-dot(d,n)),4);c=c+q*f;}}
  F fog=1-expf(-max(0.f,t-6)*(DAY?.012f:.020f));return mix(c,haze(V(0),1.f),fog);}

int main(int n,char**v){string sc=v[1];MODE=sc=="lake"?1:sc=="court"?2:0;DAY=string(v[2])=="day";int W=atoi(v[3]),H=atoi(v[4]),AA=atoi(v[5]);ASPECT=(F)W/H;TALL=ASPECT<1;
  if(DAY){SKYT=V(.42f,.60f,.82f);SKYH=V(.98f,.88f,.72f);GLOWC=V(.42f,.30f,.14f);MOON=V(0);MX=0;MY=-1;}else{SKYT=V(.0014f,.0044f,.0165f);SKYH=V(.0085f,.034f,.092f);GLOWC=V(.070f,.200f,.390f);MOON=V(.92f,.96f,1.05f);MX=TALL?-.17f:-.34f;MY=MODE==1?.40f:-1;}
  F half=TALL?1.44f:3.7f; // half of the open middle at the first screen
  F z0=5.6f;F k=TALL?.62f:1.f;
  if(MODE==0){SC.push_back({z0,half,TALL?4.35f:3.05f,TALL?1.4f:2.2f,.42f*k});SC.push_back({z0+4.6f,half*(TALL?1.18f:1.12f),TALL?5.3f:3.7f,TALL?1.5f:2.1f,.40f*k});SC.push_back({z0+10.2f,half*(TALL?1.36f:1.26f),TALL?6.6f:4.6f,TALL?1.5f:2.1f,.38f*k});
    BN.push_back({half*(TALL?1.07f:1.03f)+(TALL?.10f:.16f),z0+2.2f,TALL?5.4f:4.35f,TALL?2.3f:2.35f,TALL?.27f:.42f});}
  if(MODE==2){SC.push_back({z0,half*1.05f,TALL?4.35f:3.15f,TALL?1.4f:2.3f,.42f*k});}
  for(size_t i=0;i<SC.size();i++){auto&s=SC[i];F cx=s.inner+s.colr,q=s.colr/.42f;for(int sg=-1;sg<=1;sg+=2){for(int a=0;a<3;a++){F th=a*2*PI/3+(sg>0?.5f:PI-.5f)-PI/2;LP.push_back({V(sg*cx+cosf(th)*s.colr*1.5f,s.spring-.95f*q,s.z+sinf(th)*s.colr*1.5f),V(1.f,.60f,.24f)*(.62f*q*q*(i?1.1f:1.f))});}
      LP.push_back({V(sg*(cx),s.spring+.42f*q,s.z-.62f*q),V(1.f,.62f,.27f)*(.55f*q*q)});LP.push_back({V(sg*(cx+s.colr*1.15f),s.spring+.42f*q,s.z),V(1.f,.62f,.27f)*(.42f*q*q)});LP.push_back({V(sg*(cx-s.colr*1.15f),s.spring+.42f*q,s.z),V(1.f,.62f,.27f)*(.42f*q*q)});}}
  PZ=MODE==1?170:150;PS=MODE==1?(TALL?.62f:1.06f):(TALL?.68f:1.10f);PY=MODE==1?1.9f:7.6f;
  F pitch=(TALL?.17f:.135f);F fv=TALL?tanf(.565f):tanf(.455f);V o(0,1.7f,0);
  vector<F> px((size_t)W*H*4);atomic<int> row(0);auto work=[&](){for(;;){int y=row++;if(y>=H)return;for(int x=0;x<W;x++){V s(0);for(int a=0;a<AA;a++)for(int b=0;b<AA;b++){F u=((x+(a+.5f)/AA)/W*2-1)*fv*ASPECT,w=(1-(y+(b+.5f)/AA)/H*2)*fv;V d=norm(V(u,w*cosf(pitch)+sinf(pitch),cosf(pitch)-w*sinf(pitch)));V c=shade(o,d,0);if(!(c.x+c.y+c.z<1e6f))c=V(0);F m=max(c.x,max(c.y,c.z));if(m>6)c=c*(6/m);s=s+c;}F*P=&px[((size_t)y*W+x)*4];F q=1.f/(AA*AA);P[0]=s.x*q;P[1]=s.y*q;P[2]=s.z*q;P[3]=1;}}};
  vector<thread> th;int c=max(1u,thread::hardware_concurrency());for(int i=0;i<c;i++)th.emplace_back(work);for(auto&t:th)t.join();
  FILE*f=fopen(v[6],"wb");int32_t wh[2]={W,H};fwrite(wh,4,2,f);fwrite(px.data(),4,px.size(),f);fclose(f);return 0;}
