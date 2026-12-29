// The gate of the home page: the two pillars of polished bronze (I Kings 7:15-22: a bowl under a net, chains, two rows of pomegranates and a lily above),
// and between them, far away, the Temple. Its exact look is not known to us, so it is a sign and never a model: a building of light, an open door, or seven lamps.
//   light   the front of the Heichal drawn in thin lines of gold light, by the measures of Middot 4 (as wide as it is high; an opening of 20 by 40 under five beams)
//   door    the opening alone, with its frames, its veil of blue, purple and crimson, and the light behind it
//   lamps   seven lights over the horizon, nothing else
// g++ -O3 -march=native -ffast-math -pthread royal-sanctum.cpp -o royal-sanctum
// royal-sanctum <light|door|lamps> <night|day> <width> <height> <samples> <out.raw>      Output: w,h int32, then w*h*4 float32 linear RGB (alpha 1).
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
static inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V cross(V a,V b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline F len(V a){return sqrtf(dot(a,a));} static inline V norm(V a){return a*(1/len(a));}
static inline F clamp(F v,F a,F b){return v<a?a:v>b?b:v;} static inline F mix(F a,F b,F t){return a+(b-a)*t;} static inline V mix(V a,V b,F t){return a+(b-a)*t;}
static inline F sst(F a,F b,F v){F t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);} static const F PI=3.14159265f;
static inline F smin(F a,F b,F k){F h=max(k-fabsf(a-b),0.f)/k;return min(a,b)-h*h*k*.25f;}
struct Rng{uint32_t s;F operator()(){s^=s<<13;s^=s>>17;s^=s<<5;return (s>>8)*(1.f/16777216.f);}};
static inline F grain(F n){F s=sinf(n)*43758.5453f;return s-floorf(s);}
static F noise(F x,F y,F z){F i=floorf(x),j=floorf(y),k=floorf(z);x-=i;y-=j;z-=k;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z);F r=0;for(int a=0;a<8;a++){F p=a&1,q=(a>>1)&1,s=a>>2;r+=(p?x:1-x)*(q?y:1-y)*(s?z:1-z)*grain((i+p)*127.1f+(j+q)*311.7f+(k+s)*74.7f);}return r;}
static F fbm(F x,F y,F z){F a=.5f,s=0;for(int i=0;i<5;i++){s+=a*noise(x,y,z);x=x*2.03f+7;y=y*2.03f+3;z*=2.03f;a*=.5f;}return s;}
enum{BRONZE,FLOORM,STONE,VEIL,LIGHT}; enum{BUILDING,LAMPS,DOOR}; static int MODE=0; static bool DAY=false,TALL=false; static F PX=4.3f,CD=17,EYE=1.75f; static const F PZ=9.5f,PK=.62f; // pillar axis, camera distance and height; place and scale of the far door
static inline F ring(F r,F y,F R,F Y,F q){return sqrtf((r-R)*(r-R)+(y-Y)*(y-Y))-q;}
static inline F bx(F x,F y,F a,F b){F p=fabsf(x)-a,q=fabsf(y)-b;return min(max(p,q),0.f)+sqrtf(max(p,0.f)*max(p,0.f)+max(q,0.f)*max(q,0.f));}

// ── one pillar ──
static F pillar(V p){F y=p.y,r=sqrtf(p.x*p.x+p.z*p.z);if(r>1.45f||y>6.95f)return max(max(r-1.32f,y-6.80f),.10f);
  F a=atan2f(p.x,-p.z),d;
  // foot: a square step, two rolls and a hollow
  d=max(bx(p.x,p.z,.90f,.90f),y-.20f)-.02f;d=min(d,max(r-.86f,y-.34f)-.01f);d=min(d,ring(r,y,.72f,.45f,.115f));d=min(d,max(r-(.62f+.05f*powf(fabsf(y-.68f)/.14f,2)),fabsf(y-.68f)-.15f)*.8f);d=min(d,ring(r,y,.63f,.86f,.075f));
  // shaft, softly fluted between two plain collars
  F t=clamp((y-.9f)/4.0f,0,1),R=.585f-.055f*t*t;F fl=.030f*powf(fabsf(sinf(a*11)),.7f)*sst(.98f,1.22f,y)*sst(4.72f,4.50f,y);d=min(d,max(r-R-.012f+fl,max(.8f-y,y-4.95f))*.80f);d=min(d,ring(r,y,.575f,1.0f,.030f));
  if(y>4.45f){
    d=min(d,ring(r,y,.540f,4.80f,.034f));d=min(d,ring(r,y,.550f,4.92f,.050f));
    // the bowl, under its net
    F u=clamp((y-4.95f)/.86f,0,1);F B=.52f+.31f*powf(sinf(PI*(.06f+.80f*u)),.85f);
    F n1=a*7/PI+u*2.6f,n2=a*7/PI-u*2.6f;F w1=fabsf(n1-floorf(n1)-.5f),w2=fabsf(n2-floorf(n2)-.5f);F net=.030f*max(expf(-w1*w1*260),expf(-w2*w2*260))*sst(.04f,.16f,u)*sst(.99f,.90f,u);
    d=min(d,max(r-B-net,max(4.93f-y,y-5.82f))*.62f);
    // chains hang in loops over the bowl
    {F s=a*4/PI;F f=fabsf(s-floorf(s)-.5f)*2;F Y=5.40f+.22f*f*f;F uu=clamp((Y-4.95f)/.86f,0,1);F Bc=.52f+.31f*powf(sinf(PI*(.06f+.80f*uu)),.85f)+.035f;F bead=.024f+.010f*cosf(a*88);d=min(d,(sqrtf((r-Bc)*(r-Bc)+(y-Y)*(y-Y)*.80f)-bead)*.62f);}
    // two rows of pomegranates
    for(int k=0;k<2;k++){F N=k?18.f:14.f,Y=k?5.79f:5.06f,Q=k?.735f:.655f,q=k?.078f:.062f;F s=a*N/(2*PI)+(k?.0f:.5f);F f=(s-floorf(s)-.5f)*2*PI/N;V c(r*sinf(f),y-Y,r*cosf(f)-Q);F e=len(V(c.x,c.y*.94f,c.z))-q;F yy=c.y+q*.98f;F cr=max(sqrtf(c.x*c.x+c.z*c.z)-(.018f-.30f*yy),max(yy,-.05f-yy));e=smin(e,cr*.8f,.02f);d=min(d,e*.86f);}
    d=min(d,ring(r,y,.66f,5.90f,.045f));
    // the lily: an outer and an inner crown of petals that open and curl
    for(int k=0;k<2;k++){F N=8,s=a*N/(2*PI)+(k?.5f:0.f),f=fabsf(s-floorf(s)-.5f)*2;F T=(y-5.90f)/(k?.78f:.62f);F tc=clamp(T,0,1.15f);F rp=.50f+(k?.26f:.50f)*powf(tc,1.7f)+.03f*sinf(PI*tc);rp-=.060f*powf(f,2.2f)*tc;rp+=.022f*expf(-f*f*60)*sst(1.05f,.2f,tc);F tip=1.f-.36f*powf(f,1.7f);F sh=max(fabsf(r-rp)-.022f-.012f*(1-tc),max(-T,T-tip)*(k?.78f:.62f));d=min(d,sh*.52f);}
    d=min(d,(len(V(p.x,(y-6.02f)*1.0f,p.z))-.44f)*.9f);
  }
  return d;}
// ── the opening and its veil ──
static const F WZ=3.2f,OW=1.55f,OH=5.05f;
static F veilZ(F x,F y){F ax=fabsf(x);F g=.30f+.20f*powf(clamp(1-y/OH,0,1),1.6f);F u=(ax-g*.35f)/(OW-g*.35f);F k=1+.35f*sst(1.f,0.f,u);return WZ+.38f+.085f*sinf(ax*17.f*k+.35f*sinf(y*.9f+ax*2)+(x>0?0.f:.8f))+.030f*sinf(ax*39.f+y*.6f);}
static F gap(F y){F t=clamp(y/OH,0,1);return .030f+.36f*powf(1-t,1.5f)*(1-.25f*sst(.18f,0.f,t));}
static F portal(V p,int&m){F d=1e9;F ax=fabsf(p.x),y=p.y,z=p.z;m=STONE;auto add=[&](F e,int k){if(e<d){d=e;m=k;}};
  F open=max(ax-OW,y-OH);F wall=max(max(fabsf(z-WZ-.9f)-.9f,max(ax-4.3f,y-8.7f)),-open);add(wall,STONE);add(max(max(ax-4.45f,fabsf(z-WZ-.9f)-1.05f),fabsf(y-8.55f)-.10f),BRONZE);add(max(max(ax-4.36f,fabsf(z-WZ-.9f)-.98f),fabsf(y-8.05f)-.045f),BRONZE);
  // the wall is laid in deep pilasters, each a step nearer
  {F X=3.62f;add(max(max(fabsf(ax-X)-.40f,fabsf(z-WZ+.10f)-.26f),y-7.7f)-.02f,STONE);add(max(max(fabsf(fabsf(ax-X)-.52f)-.022f,fabsf(z-WZ+.04f)-.06f),max(.55f-y,y-7.7f)),BRONZE);add(max(max(fabsf(ax-X)-.48f,fabsf(z-WZ+.10f)-.34f),fabsf(y-7.82f)-.13f),BRONZE);}
  // stepped frame of gold and the five beams
  for(int k=0;k<3;k++)add(max(max(fabsf(max(ax-OW,y-OH)-.09f-k*.17f)-.072f,fabsf(z-WZ+.02f-.0f+.10f*(2-k)*0+.06f*k)-.10f),-y)-.012f,k==1?STONE:BRONZE);
  for(int k=0;k<5;k++)add(max(max(ax-OW-.42f-k*.30f,fabsf(y-OH-.62f-k*.33f)-.115f),fabsf(z-WZ+.08f+.035f*k)-.20f)-.016f,k&1?STONE:BRONZE);
  // the veil in two hands, parted at the middle
  if(ax<OW+.1f&&y<OH+.1f&&z>WZ-.1f&&z<WZ+1.0f){F e=max(fabsf(z-veilZ(p.x,y))-.014f,max(gap(y)-ax,max(y-OH,.02f-y)))*.50f;add(e,VEIL);}else add(max(max(ax-OW,y-OH),fabsf(z-WZ-.40f)-.16f)+.06f,VEIL);
  // steps
  for(int k=0;k<4;k++)add(max(max(ax-3.0f-k*.62f,max((WZ-.9f-k*.62f)-z,z-WZ-2)),y-(.60f-k*.15f))-.012f,STONE);
  add(max(max(fabsf(ax)-OW,fabsf(z-WZ-1.45f)-.02f),y-OH),LIGHT);
  return d;}
static F objects(V p,int&m){F d=pillar(V(fabsf(p.x)-PX,p.y,p.z));m=BRONZE;if(MODE==DOOR){V q=V(p.x,p.y,p.z-PZ)*(1/PK);F b=max(max(fabsf(q.x)-6.2f,fabsf(q.z-3)-4.6f),q.y-9.f)*PK;if(b>.35f)d=min(d,b);else{int k;F e=portal(q,k)*PK;if(e<d){d=e;m=k;}}}return d;}
static F field(V p,int&m){F d=objects(p,m);if(p.y<d){d=p.y;m=FLOORM;}return d;}
static F fd(V p){int m;return field(p,m);}
static V nrm(V p,F e){V a(e,-e,-e),b(-e,-e,e),c(-e,e,-e),d(e,e,e);return norm(a*fd(p+a)+b*fd(p+b)+c*fd(p+c)+d*fd(p+d));}
static bool march(V o,V d,F mx,F&t,int&m){F tf=d.y<-1e-5f?-o.y/d.y:1e9f;bool fl=tf<mx;if(fl)mx=tf;t=.004f;for(int i=0;i<260&&t<mx;i++){V p=o+d*t;F h=objects(p,m);if(h<.0008f+.00006f*t)return true;t+=max(h*.9f,.0012f);if(p.y>7.2f&&d.y>0)return false;if(p.z>17&&d.z>0)break;}if(fl){t=tf;m=FLOORM;return true;}return false;}

// ── the light around ──
static V box(V d,F az,F el,F w,F h,V c){F a=atan2f(d.x,-d.z)-az;while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;F e=asinf(clamp(d.y,-1,1))-el;F k=sst(w,w*.45f,fabsf(a))*sst(h,h*.45f,fabsf(e));return c*k;} // a softbox, az 0 = behind the camera
static const F FL[7]={0,-1,1,-2,2,-3,3};
static F seg(F x,F y,F x0,F y0,F x1,F y1){F dx=x1-x0,dy=y1-y0,t=clamp(((x-x0)*dx+(y-y0)*dy)/(dx*dx+dy*dy+1e-9f),0,1);x-=x0+t*dx;y-=y0+t*dy;return sqrtf(x*x+y*y);}
static V building(F X,F Y){ // X, Y in cubits; the front is 100 by 100
  F x=fabsf(X);if(x>260||Y<-60||Y>260)return V(0);F L=0,W=.50f;auto ln=[&](F x0,F y0,F x1,F y1,F k){F d=seg(x,Y,x0,y0,x1,y1);L+=k*(expf(-d*d/(W*W))+.050f*expf(-d*.36f));};
  ln(50,0,50,100,1.f);ln(0,100,52,100,1.15f);ln(0,96,51,96,.55f);ln(0,83,50,83,.85f);ln(0,79.5f,50,79.5f,.45f);
  for(int i=0;i<9;i++){F u=6.f*i;ln(u,100,u,103.4f,.42f);ln(u-1.1f,103.4f,u,105.4f,.42f);ln(u+1.1f,103.4f,u,105.4f,.42f);}
  for(int k=0;k<2;k++){F c=k?41.f:26.f;ln(c-2.7f,3,c-2.4f,72,.50f);ln(c+2.7f,3,c+2.4f,72,.50f);ln(c-2.4f,72,c-4.4f,79.5f,.50f);ln(c+2.4f,72,c+4.4f,79.5f,.50f);ln(c-4.f,3,c+4.f,3,.45f);ln(c-3.1f,72,c+3.1f,72,.40f);}
  ln(10,0,10,40,1.05f);ln(12.2f,0,12.2f,42.2f,.45f);for(int k=0;k<5;k++)ln(0,40.f+k*3.1f,11.f+k*2.1f,40.f+k*3.1f,k?.52f:1.05f);
  for(int k=0;k<4;k++)ln(0,-k*3.f,52.f+k*5.f,-k*3.f,.62f-.10f*k);
  F fade=expf(-max(0.f,x-56)*.016f);if(x>50){F q=L;L=0;ln(66,-9,190,-9,.75f);ln(66,-6.5f,190,-6.5f,.32f);ln(66,2.5f,190,2.5f,.62f);ln(66,4.6f,190,4.6f,.25f);{F u=x/6.2f,g=fabsf(u-floorf(u)-.5f)*6.2f;if(Y>-9&&Y<2.5f&&x>66)L+=.40f*expf(-g*g/.20f);}ln(66,-9,66,8,.70f);ln(78,-9,78,8,.55f);ln(65,8,79,8,.70f);L=q+L*fade*.8f;}
  F in=x<10&&Y>0&&Y<40?1.f:0.f;F gx=max(0.f,x-10),gy=max(0.f,max(Y-40,-Y));F halo=expf(-sqrtf(gx*gx+gy*gy)*.055f);
  return V(L,in,halo);}
static V buildingLight(F X,F Y,V&w){w=building(X,Y);F L=w.x,in=w.y,halo=w.z,x=fabsf(X),lim=sst(258.f,150.f,x)*sst(255.f,140.f,Y);F r=sqrtf(x*x*.55f+(Y-42)*(Y-42)*.42f);return V(1.f,.55f,.135f)*(L*.80f)+V(1.f,.60f,.20f)*(in*(1.30f-.017f*Y)+halo*.17f*lim)+V(.10f,.26f,.58f)*(.20f*expf(-r*r/3400)*lim);}
static V sky(V d,bool eye){F e=max(0.f,d.y),az=atan2f(d.x,d.z);V c;
  if(DAY){c=mix(V(1.12f,.99f,.76f),V(.44f,.66f,1.00f),powf(clamp(e*2.1f,0,1),.75f));c=c+V(.42f,.28f,.10f)*expf(-az*az*12-e*e*60);
    if(d.z>.05f&&MODE==BUILDING){F k=2.35f*(TALL?.88f:1.f)/100;V w;buildingLight(d.x/d.z*CD/k,(d.y/d.z*CD-.26f)/k,w);c=mix(c,V(.46f,.24f,.045f),clamp(w.x*1.15f,0,1));c=mix(c,V(1.25f,.92f,.42f),clamp(w.y*.9f,0,1));c=c+V(.22f,.13f,.03f)*w.z;}}
  else{c=mix(V(.0052f,.021f,.066f),V(.0009f,.0032f,.0150f),powf(clamp(e*2.0f,0,1),.55f));
    F f=fbm(az*3.2f+4,e*9+1,3)*.7f+fbm(az*8+2,e*20,9)*.3f;
    c=c+V(.019f,.082f,.225f)*(expf(-az*az*12.f-(e-.03f)*(e-.03f)*42)*(.50f+1.0f*f));F mb=(.75f*expf(-e*34)+.25f*expf(-e*110))*(.45f+1.1f*fbm(az*5+2,e*30,6));c=c+(V(.016f,.066f,.160f)*expf(-az*az*5.f)+V(.17f,.095f,.035f)*expf(-az*az*70))*mb;
    if(d.z>.05f&&MODE==BUILDING){F k=2.35f*(TALL?.88f:1.f)/100;F X=d.x/d.z*CD/k,Y=(d.y/d.z*CD-.26f)/k;V w;c=c+buildingLight(X,Y,w);}
    if(MODE==LAMPS)c=c+V(1.f,.60f,.26f)*(.07f*expf(-az*az*30-e*e*240)*(.6f+.8f*f));
    if(MODE==LAMPS){for(int i=0;i<7;i++){F ax=FL[i]*.026f,lean=-FL[i]*.0018f;F y=(e-.062f-(i==0?.007f:0))*1.7f;F x=(az-ax)*1.7f-lean*max(0.f,y)*26;F s=i==0?1.18f:1.f;x/=s;y/=s;F w=.0058f*sqrtf(max(0.f,(y+.013f)/.018f))*max(0.f,1-(y+.013f)/.050f)*1.9f;F in=w>0?sst(w,w*.35f,fabsf(x)):0;c=c+V(2.5f,1.40f,.42f)*in+V(1.f,.55f,.18f)*(.55f*expf(-sqrtf(x*x+y*y)*62)+.045f*expf(-sqrtf(x*x+y*y)*13));}}
    if(eye){for(int l=0;l<2;l++){F s=l?95.f:42.f;F a=az*s,b=asinf(clamp(d.y,-1,1))*s,i=floorf(a),j=floorf(b),h=grain(i*13.1f+j*71.7f+l*5.f);if(h>(l?.955f:.945f)){F ox=.5f+.6f*(grain(h*91)-.5f),oy=.5f+.6f*(grain(h*37)-.5f),q=(a-i-ox)*(a-i-ox)+(b-j-oy)*(b-j-oy),m=grain(h*17),t=(l?.45f:1.05f)*(.2f+m*m*1.5f)*expf(-q/((l?.010f:.0042f)*(.6f+m)))*sst(.10f,.34f,e);if(!l&&m>.84f){F x=fabsf(a-i-ox),y=fabsf(b-j-oy);t+=(.5f*expf(-x*46)*expf(-y*8)+.5f*expf(-y*46)*expf(-x*8))*sst(.10f,.34f,e);}c=c+mix(V(.72f,.86f,1.f),V(1.f,.86f,.58f),grain(h*53))*t;}}}
  }
  if(!eye){F k=DAY?1.5f:1.f; // lamps of the hall, never seen themselves
    c=c+box(d,-1.00f,.30f,.62f,.86f,V(1.95f,1.24f,.60f)*k)+box(d,1.00f,.30f,.62f,.86f,V(1.95f,1.24f,.60f)*k)+box(d,-2.35f,.55f,.42f,1.10f,V(.30f,.66f,1.50f)*k)+box(d,2.35f,.55f,.42f,1.10f,V(.30f,.66f,1.50f)*k)+box(d,0,1.25f,1.2f,.30f,V(.24f,.36f,.60f)*k);}
  return c;}
static F fr(F c,F f0){return f0+(1-f0)*powf(1-clamp(c,0,1),5);}
static V ggx(V wo,V n,F al,Rng&R,F&w){V t=fabsf(n.z)<.9f?norm(cross(V(0,0,1),n)):V(1,0,0),b=cross(n,t);V v(dot(wo,t),dot(wo,b),dot(wo,n));if(v.z<=0){w=0;return n;}V vh=norm(V(al*v.x,al*v.y,v.z));F l2=vh.x*vh.x+vh.y*vh.y;V T1=l2>0?V(-vh.y,vh.x,0)*(1/sqrtf(l2)):V(1,0,0),T2=cross(vh,T1);
  F r=sqrtf(R()),ph=2*PI*R(),t1=r*cosf(ph),t2=r*sinf(ph),s=.5f*(1+vh.z);t2=(1-s)*sqrtf(max(0.f,1-t1*t1))+s*t2;V nh=T1*t1+T2*t2+vh*sqrtf(max(0.f,1-t1*t1-t2*t2));V m=norm(V(al*nh.x,al*nh.y,max(1e-4f,nh.z)));V l=m*(2*dot(v,m))-v;if(l.z<=0){w=0;return n;}w=2*l.z/(l.z+sqrtf(al*al+(1-al*al)*l.z*l.z));return t*l.x+b*l.y+n*l.z;}
static V cosd(V n,Rng&R){V t=fabsf(n.z)<.9f?norm(cross(V(0,0,1),n)):V(1,0,0),b=cross(n,t);F r=sqrtf(R()),p=2*PI*R();return t*(r*cosf(p))+b*(r*sinf(p))+n*sqrtf(max(0.f,1-r*r));}
static V veilTint(V p){F ax=fabsf(p.x);F s=ax*2.1f+.18f*sinf(p.y*1.3f);F f=s-floorf(s);V te(.018f,.075f,.36f),ar(.155f,.022f,.20f),sh(.36f,.020f,.035f);V c=f<.62f?te:f<.82f?ar:sh; // tekhelet leads, purple and crimson are bands within it
  F g=min(min(fabsf(f-.62f),fabsf(f-.82f)),min(f,1-f));if(g<.018f)c=V(.80f,.50f,.15f);F hy=p.y-.34f;if(fabsf(hy)<.030f||fabsf(hy-.34f)<.018f)c=V(.80f,.50f,.15f);
  if(hy>.03f&&hy<.32f){F u=ax*7.4f,v=(hy-.17f)/.15f;F q=fabsf(u-floorf(u)-.5f)*2;if(fabsf(q+fabsf(v)-.72f)<.10f)c=V(.80f,.50f,.15f);}return c;}
static V trace(V o,V d,Rng&R,V&N){N=V(0);V T(1),L(0);bool spec=true,eye=true;const V LC=V(1.f,.74f,.40f)*(DAY?5.f:6.2f);
  for(int b=0;b<7;b++){F t;int m;if(!march(o,d,900,t,m)){L=L+T*sky(d,eye);return L;}V p=o+d*t;
    if(m==LIGHT){if(spec)L=L+T*LC*(eye?.34f:1.f);return L;}
    V n=nrm(p,.0011f+.0003f*t);if(dot(n,d)>0)n=norm(n-d*(1.02f*dot(n,d)));if(b==0)N=n;V wo=d*-1;F c=dot(wo,n);
    V nl(0);auto direct=[&](V alb,V nn){if(MODE!=DOOR||p.z<-2.5f)return;V q=V((R()*2-1)*OW,R()*OH,WZ+1.40f)*PK+V(0,0,PZ);V l=q-p;F D2=dot(l,l),D=sqrtf(D2);l=l*(1/D);F cn=dot(nn,l),cl=fabsf(l.z);if(cn<=0)return;F ts;int ms;if(march(p+nn*.006f,l,D-.03f,ts,ms)&&ts<D-.05f)return;L=L+T*alb*LC*(cn*cl*(2*OW*OH*PK*PK)/(D2*PI));};
    if(m==BRONZE){F ao=clamp(fd(p+n*.05f)/.05f,0,1);F sc=noise(p.x*7,p.y*2.4f,p.z*7);F al=mix(.34f,.155f+.10f*sc,ao);V g(noise(p.x*38,p.y*38,p.z*38)-.5f,noise(p.x*38+9,p.y*38,p.z*38)-.5f,noise(p.x*38,p.y*38+7,p.z*38)-.5f);n=norm(n+g*.022f);
      F w;V l=ggx(wo,n,al,R,w);if(w<=0)return L;F ch=dot(norm(wo+l),l);V f0(1.f,.675f,.270f);V Fc=f0+(V(1)-f0)*powf(1-clamp(ch,0,1),5);T=T*Fc*(w*mix(.34f,1.f,ao));o=p+n*.003f;d=l;spec=true;eye=false;}
    else if(m==FLOORM){if(b==0){V hz=norm(V(d.x,.0008f,d.z));F fg=1-expf(-max(0.f,t-17)*.020f);L=L+T*sky(hz,true)*(fg*(DAY?1.f:.80f));T=T*(1-fg);} // lapis: deep blue stone with veins of light and grains of gold
      F v1=fbm(p.x*.55f+3,p.z*.55f,2),v2=fbm(p.x*2.1f,p.z*2.1f+8,5),vein=powf(1-fabsf(v1-.47f)*2.1f,22)*.8f+powf(1-fabsf(v2-.48f)*2.f,34)*.35f;F u=p.x/2.05f+.5f,w=p.z/2.05f;F gx=fabsf(u-floorf(u)-.5f)*2.05f,gz=fabsf(w-floorf(w)-.5f)*2.05f;F line=max(sst(1.0125f,1.017f,gx),sst(1.0125f,1.017f,gz));F tone=.72f+.5f*grain(floorf(u)*7.3f+floorf(w)*3.1f);
      V alb=DAY?mix(V(.70f,.70f,.71f),V(.88f,.85f,.78f),v2):mix(V(.0045f,.014f,.052f),V(.012f,.045f,.150f),v2)*tone+V(.05f,.11f,.26f)*(vein*.55f);F gg=grain(floorf(p.x*85)*1.7f+floorf(p.z*85)*9.1f);bool fleck=gg>.9965f&&v1>.42f;
      if(line>.5f||fleck){F w2;V l=ggx(wo,V(0,1,0),.16f,R,w2);if(w2<=0)return L;T=T*V(1.f,.62f,.205f)*(w2*.8f);o=p+V(0,.003f,0);d=l;spec=true;eye=false;}
      else{F Fr=fr(c,.085f);if(R()<Fr){V nn=norm(V((noise(p.x*3,p.z*3,1)-.5f)*.012f,1,(noise(p.x*3+5,p.z*3,1)-.5f)*.012f));F w2;V l=ggx(wo,nn,.030f,R,w2);if(w2<=0)return L;T=T*w2;o=p+V(0,.003f,0);d=l;spec=true;eye=false;}
        else{direct(alb,V(0,1,0));T=T*alb;o=p+V(0,.003f,0);d=cosd(V(0,1,0),R);spec=false;eye=false;}}}
    else if(m==VEIL){V q=V(p.x,p.y,p.z-PZ)*(1/PK);V tint=veilTint(q);F ax=fabsf(q.x);F glow=expf(-max(0.f,ax-gap(q.y))*3.4f)*.75f+.10f;L=L+T*tint*V(1.f,.80f,.56f)*(glow*1.5f);direct(tint,n);T=T*tint;o=p+n*.006f;d=cosd(n,R);spec=false;eye=false;}
    else{F v=fbm(p.x*1.6f,p.y*1.6f,p.z*1.6f);V alb=(DAY?V(.82f,.77f,.68f):V(.52f,.56f,.64f))*(.72f+.5f*v);F j=p.y/.92f,q=fabsf(j-floorf(j)-.5f);if(p.y>.7f)alb=alb*(1-.45f*sst(.490f,.498f,q));F Fr=fr(c,.03f);if(R()<Fr*.6f){F w2;V l=ggx(wo,n,.20f,R,w2);if(w2<=0)return L;T=T*(w2/.6f);o=p+n*.003f;d=l;spec=true;eye=false;}else{direct(alb,n);T=T*alb;o=p+n*.004f;d=cosd(n,R);spec=false;eye=false;}}
    F pm=max(T.x,max(T.y,T.z));if(pm<.002f)return L;if(b>1){F q=min(.95f,pm*1.6f);if(R()>q)return L;T=T*(1/q);}}
  return L;}
int main(int c,char**v){string sc=v[1];MODE=sc=="door"?DOOR:sc=="lamps"?LAMPS:BUILDING;DAY=string(v[2])=="day";int W=atoi(v[3]),H=atoi(v[4]),S=atoi(v[5]);F A=(F)W/H;TALL=A<1;
  // a shifted lens: the pillars stay upright
  F hh=TALL?4.9f:4.35f,base=TALL?-2.05f:-1.35f,D=CD,eyeY=EYE,zp=0;PX=TALL?hh*A-.20f:hh*A-1.75f;
  V o(0,eyeY,zp-D);vector<F> px(W*H*4,0.f);vector<V> nn(W*H);atomic<int> row(0);auto work=[&](){for(;;){int y=row++;if(y>=H)return;for(int x=0;x<W;x++){V sum(0),ns(0);Rng R{(uint32_t)(x*73856093u^y*19349663u^0x9E3779B9u)|1u};for(int k=0;k<8;k++)R();
      for(int s=0;s<S;s++){F u=((x+R())/W*2-1)*hh*A,w=base+(1-(y+R())/H)*2*hh;V d=norm(V(u,w,zp)-o);V N;V l=trace(o,d,R,N);ns=ns+N;if(!(l.x+l.y+l.z<1e9f))l=V(0);F m=max(l.x,max(l.y,l.z));if(m>9)l=l*(9/m);sum=sum+l;}
      F*P=&px[(y*W+x)*4];P[0]=sum.x/S;P[1]=sum.y/S;P[2]=sum.z/S;P[3]=1;nn[y*W+x]=ns*(1.f/S);}}};
  vector<thread> th;int n=max(1u,thread::hardware_concurrency());for(int i=0;i<n;i++)th.emplace_back(work);for(auto&t:th)t.join();
  for(int it=0;it<3;it++){int st=1<<it;vector<F> q(px);atomic<int> r2(0);auto fl=[&](){for(;;){int y=r2++;if(y>=H)return;for(int x=0;x<W;x++){int i=y*W+x;V n0=nn[i];if(dot(n0,n0)<.02f)continue;F l0=px[i*4]*.3f+px[i*4+1]*.6f+px[i*4+2]*.1f,ws=0;V a(0);for(int v=-2;v<=2;v++)for(int u=-2;u<=2;u++){int X=x+u*st,Y=y+v*st;if(X<0||Y<0||X>=W||Y>=H)continue;int j=Y*W+X;V dn=nn[j]-n0;F l1=px[j*4]*.3f+px[j*4+1]*.6f+px[j*4+2]*.1f;F dl=(l1-l0)/(.055f+.55f*l0);F w=expf(-(u*u+v*v)*.40f-dot(dn,dn)*34.f-dl*dl*(it?5.0f:2.2f));a=a+V(px[j*4],px[j*4+1],px[j*4+2])*w;ws+=w;}q[i*4]=a.x/ws;q[i*4+1]=a.y/ws;q[i*4+2]=a.z/ws;}}};vector<thread> t2;for(int i=0;i<n;i++)t2.emplace_back(fl);for(auto&t:t2)t.join();px.swap(q);}
  FILE*f=fopen(v[6],"wb");int32_t wh[2]={W,H};fwrite(wh,4,2,f);fwrite(px.data(),4,px.size(),f);fclose(f);return 0;}
