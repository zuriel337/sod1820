// Royal art renderer: the gold, the gems and the laurel of the palace, path traced once and kept as small pictures.
// g++ -O3 -march=native -ffast-math -pthread royal-art.cpp -o royal-art
// royal-art <piece> <gem> <metal> <size> <samples> <out.raw>      piece: ring | crowned | divider | laurel
// Output: size (w,h as int32), then w*h*4 float32 (linear RGB, premultiplied, and coverage). encode-royal-art.py turns it into WebP.
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <string>
#include <thread>
#include <vector>
#include <atomic>
#include <algorithm>
using namespace std;
typedef float F;
struct V{F x,y,z;V(F a=0):x(a),y(a),z(a){}V(F a,F b,F c):x(a),y(b),z(c){}};
static inline V operator+(V a,V b){return V(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V operator-(V a,V b){return V(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V operator*(V a,V b){return V(a.x*b.x,a.y*b.y,a.z*b.z);} static inline V operator*(V a,F s){return V(a.x*s,a.y*s,a.z*s);}
static inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V cross(V a,V b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline F len(V a){return sqrtf(dot(a,a));} static inline V norm(V a){return a*(1/len(a));}
static inline F clamp(F v,F a,F b){return v<a?a:v>b?b:v;} static inline F mix(F a,F b,F t){return a+(b-a)*t;}
static inline F sst(F a,F b,F v){F t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);}
static inline F smin(F a,F b,F k){F h=max(k-fabsf(a-b),0.f)/k;return min(a,b)-h*h*k*.25f;}
struct Rng{uint32_t s;F operator()(){s^=s<<13;s^=s>>17;s^=s<<5;return (s>>8)*(1.f/16777216.f);}};
static const F PI=3.14159265f;

enum Piece{RING,CROWNED,DIVIDER,LAUREL}; static Piece PIECE; static V GEM_ABS,DISC,GLOW; static bool SILVER=false,HASGEM=true;

// ── gems: convex stones, exact planes ──
struct Plane{V n;F d;};
struct Gem{V c;F r;vector<Plane> p;};
static vector<Gem> GEMS;
static void addGem(F cx,F cy,F cz,F a,F b,F h){ // a lozenge cut: half width a, half height b, height h
  Gem g;g.c=V(cx,cy,cz);g.r=max(a,b)*1.05f;
  V sides[4];F L=sqrtf(a*a+b*b);for(int i=0;i<4;i++){F sx=(i&1)?-1:1,sy=(i&2)?-1:1;sides[i]=V(sx*b/L,sy*a/L,0);}F d=a*b/L;
  for(int i=0;i<4;i++){V n=sides[i];g.p.push_back({n,d});
    auto tilt=[&](F deg,F k){F t=deg*PI/180;V m=norm(n*cosf(t)+V(0,0,sinf(t)));g.p.push_back({m,d*k*cosf(t)+0});};
    // crown: two steps, pavilion: two steps
    F t1=34*PI/180,t2=60*PI/180;g.p.push_back({n*cosf(t1)+V(0,0,sinf(t1)),d*cosf(t1)+h*.10f*sinf(t1)});g.p.push_back({n*cosf(t2)+V(0,0,sinf(t2)),d*.62f*cosf(t2)+h*.52f*sinf(t2)});
    g.p.push_back({n*cosf(t1)+V(0,0,-sinf(t1)),d*cosf(t1)+h*.10f*sinf(t1)});g.p.push_back({n*cosf(t2)+V(0,0,-sinf(t2)),d*.55f*cosf(t2)+h*.70f*sinf(t2)});(void)tilt;}
  V ax[4]={V(1,0,0),V(-1,0,0),V(0,1,0),V(0,-1,0)};
  for(int i=0;i<4;i++){F e=i<2?a:b;F t=40*PI/180;g.p.push_back({ax[i]*cosf(t)+V(0,0,sinf(t)),e*.80f*cosf(t)+h*.16f*sinf(t)});g.p.push_back({ax[i]*cosf(t)+V(0,0,-sinf(t)),e*.80f*cosf(t)+h*.2f*sinf(t)});}
  g.p.push_back({V(0,0,1),h*.62f});g.p.push_back({V(0,0,-1),h*.95f});GEMS.push_back(g);
}
static bool gemHit(const Gem&g,V o,V d,F&t0,V&n0,F&t1,V&n1){V q=o-g.c;F b=dot(q,d),c=dot(q,q)-g.r*g.r*1.6f;if(b*b-c<0)return false;
  t0=-1e9;t1=1e9;for(auto&p:g.p){F dn=dot(d,p.n),s=p.d-dot(q,p.n);if(fabsf(dn)<1e-7f){if(s<0)return false;continue;}F t=s/dn;if(dn<0){if(t>t0){t0=t;n0=p.n;}}else if(t<t1){t1=t;n1=p.n;}}return t0<t1&&t1>1e-4f;}

// ── gold: signed distances ──
static inline F tor(F r,F z,F R,F a,F b){F x=(r-R)/a,y=z/b;F k=sqrtf(x*x+y*y);return (k-1)*min(a,b);} // elliptic torus profile (a bound)
static inline F lozenge(F x,F y,F a,F b){x=fabsf(x);y=fabsf(y);F L=sqrtf(a*a+b*b);return (x*b+y*a-a*b)/L;}
static inline F frame2(F d,F z,F w,F h,F r){F x=fabsf(d)-w,y=fabsf(z)-h;return min(max(x,y),0.f)+sqrtf(max(x,0.f)*max(x,0.f)+max(y,0.f)*max(y,0.f))-r;}
static F setting(F x,F y,F z,F a,F b){ // a stepped gold frame around a lozenge stone, with four grains
  F d=lozenge(x,y,a+.012f,b+.018f);F o=frame2(d-.008f,z-.02f,.0045f,.030f,.0065f);
  F o2=frame2(d-.0255f,z+.002f,.0055f,.022f,.007f);F base=max(d,fabsf(z+.052f)-.012f);
  F gx=fabsf(x),gy=fabsf(y);F g1=len(V(gx-(a+.052f),y,z-.018f))-.017f,g2=len(V(x,gy-(b+.066f),z-.018f))-.019f;
  return min(min(min(o,o2),base),min(g1,g2));}
static inline F arcTube(F x,F y,F z,F R,F rad){F r=sqrtf(x*x+y*y);return sqrtf((r-R)*(r-R)+z*z)-rad;}
static F scroll(F x,F y,F z){ // a small volute beside a setting
  F a=arcTube(x-.165f,y+.022f,z-.012f,.040f,.0125f);if(y+.022f<-.004f&&x<.17f)a=max(a,-(y+.026f));
  F b=len(V(x-.165f,y+.022f,z-.016f))-.018f;F c=sqrtf((y-.012f)*(y-.012f)*1.f+(z-.01f)*(z-.01f))-.011f;c=max(c,fabsf(x-.115f)-.062f);return min(min(a,b),c);}
static F leaf(F x,F y,F z,F L,F W){ // along +x from 0 to L
  F u=x/L;F w=W*sinf(PI*powf(clamp(u,0.f,1.f),.72f));F e=(fabsf(y)-w)*.72f;F ov=max(-x,x-L);F bend=.045f*sinf(PI*clamp(u,0.f,1.f));
  F crease=.016f*(1-min(1.f,fabsf(y)/(W*.95f)))-.011f*expf(-(y*y)/(.0000105f*8));F zz=fabsf(z-bend)-(.006f+crease);
  F d=max(max(e,ov),zz*.75f);return d-.003f;}
static F laurel(V p){ // both sides, mirrored
  F x=fabsf(p.x),y=p.y,z=p.z;F r=sqrtf(x*x+y*y);if(r<.90f)return max(.9f-r,.02f);if(r>1.42f)return r-1.38f;
  F ang=atan2f(x,-y); // 0 at the bottom, grows up the side
  const F R=1.085f;F best=sqrtf((r-R)*(r-R)+z*z)-.0125f*(1.15f-.35f*ang/2.3f);best=max(best,(ang-2.30f)*R*.8f);
  const int N=12;const F a0=.235f,st=.170f;int k=(int)floorf((ang-a0)/st);
  for(int i=max(0,k-2);i<=min(N,k+1);i++){F t=a0+i*st;F s=sinf(t),c=-cosf(t);F X=x-R*s,Y=y-R*c;F tx=cosf(t),ty=sinf(t),nx=s,ny=c; // tangent up the side, normal outward
    F lx=X*tx+Y*ty,ly=X*nx+Y*ny;F sc=1.05f-.026f*i;for(int q=0;q<(i==N?1:2);q++){F sg=q?-1:1;F th=(i==N?0.f:sg*(q?.62f:.52f));F ct=cosf(th),sn=sinf(th);F ax=lx*ct+ly*sn,ay=-lx*sn+ly*ct;
      F d=leaf(ax,ay,z-(q?.004f:.012f),(q?.205f:.275f)*sc,(q?.043f:.054f)*sc);best=min(best,d);}
    if(i<N&&(i%2)==0){F b=len(V(lx-.02f,ly+.030f,z-.022f))-.0165f;best=min(best,b);}}
  F knot=len(V(p.x*.7f,(y+R),(z-.01f)))-.034f;return min(best,knot);}
static F medal(V p){
  F r=sqrtf(p.x*p.x+p.y*p.y),z=p.z;if(r<.70f)return .78f-r;
  F d=tor(r,z,.930f,.027f,.046f);d=smin(d,tor(r,z+.018f,.969f,.0155f,.018f),.009f);d=min(d,tor(r,z-.002f,.846f,.0165f,.030f));d=min(d,tor(r,z+.014f,.818f,.0065f,.010f));
  F band=max(fabsf(r-.885f)-.040f,fabsf(z+.036f)-.012f);d=min(d,band);
  F a=atan2f(p.y,p.x);const F N=108;F s=2*PI/N;F am=a-s*floorf(a/s+.5f);F bx=r*cosf(am)-.886f,by=r*sinf(am);d=min(d,sqrtf(bx*bx+by*by+(z+.012f)*(z+.012f))-.0122f);
  return d;}
static F field(V p){
  F d=1e9;
  if(PIECE==RING||PIECE==CROWNED){d=medal(p);
    F ty=p.y-.965f;if(fabsf(p.x)<.42f&&ty>-.32f&&ty<.34f){d=min(d,setting(p.x,ty,p.z-.045f,.088f,.128f));d=min(d,scroll(fabsf(p.x)-.012f,ty+.02f,p.z-.040f));}else d=min(d,max(max(fabsf(p.x)-.30f,fabsf(ty)-.22f),.05f));
    F by=-(p.y+.955f);if(fabsf(p.x)<.32f&&fabsf(by)<.26f)d=min(d,setting(p.x,by,p.z-.040f,.060f,.082f));else d=min(d,max(max(fabsf(p.x)-.2f,fabsf(by)-.18f),.05f));
    F sx=fabsf(p.x)-.932f;d=min(d,len(V(sx,p.y,p.z-.052f))-.036f);d=min(d,sqrtf((sqrtf(sx*sx+p.y*p.y)-.044f)*(sqrtf(sx*sx+p.y*p.y)-.044f)+(p.z-.040f)*(p.z-.040f))-.011f);
    if(PIECE==CROWNED){ // a small coronet above the stone
      F cy=p.y-1.145f;for(int i=-1;i<=1;i++){F X=p.x-i*.082f,Y=cy-(i?-.026f:.030f);d=min(d,len(V(X,Y,p.z-.045f))-(i?.021f:.027f));F st=sqrtf((X+ i*(Y+.06f)*-.25f)*(X+ i*(Y+.06f)*-.25f)+(p.z-.040f)*(p.z-.040f))-.0095f;d=min(d,max(st,fabsf(Y+.05f)-.05f));}}}
  else if(PIECE==LAUREL)d=laurel(p);
  else {F ax=fabsf(p.x);d=setting(p.x,p.y,p.z,.070f,.100f);d=min(d,scroll(ax-.010f,p.y+.012f,p.z));F u=clamp((ax-.20f)/1.05f,0,1);F th=.0155f*(1-u)*(1-u*.4f)+.0022f;
    F rod=sqrtf(p.y*p.y+p.z*p.z)-th;rod=max(rod,max(.13f-ax,ax-1.30f));d=min(d,rod);F lf=min(leaf(ax-.235f,p.y*.96f-(ax-.235f)*.16f,p.z,.17f,.021f),leaf(ax-.235f,-p.y*.96f-(ax-.235f)*.16f,p.z,.17f,.021f));d=min(d,lf);
    d=min(d,len(V(ax-.45f,p.y,p.z))-.0165f);d=min(d,lozenge(ax-.56f,p.y,.030f,.017f)>fabsf(p.z)-.012f?max(lozenge(ax-.56f,p.y,.030f,.017f),fabsf(p.z)-.012f):fabsf(p.z)-.012f);}
  return d;}
static V nrm(V p){const F e=.0011f;V a(e,-e,-e),b(-e,-e,e),c(-e,e,-e),d(e,e,e);return norm(a*field(p+a)+b*field(p+b)+c*field(p+c)+d*field(p+d));}

// ── the light of the hall: a warm lamp above, a cool window at the side, a dark room ──
static inline F box(V d,V c,V u,F w,F h,F soft){F k=dot(d,c);if(k<=0)return 0;V v=cross(c,u);F x=dot(d,u)/k,y=dot(d,v)/k;return sst(w+soft,w-soft,fabsf(x))*sst(h+soft,h-soft,fabsf(y));}
static V env(V d){
  static const V key=norm(V(-.42f,.80f,.46f)),keyU=norm(cross(V(0,1,0),norm(V(-.42f,.80f,.46f))));static const V win=norm(V(.90f,.28f,.34f)),winU=norm(cross(V(0,1,0),norm(V(.90f,.28f,.34f))));
  static const V lo=norm(V(-.88f,-.30f,.36f)),loU=norm(cross(V(0,1,0),norm(V(-.88f,-.30f,.36f))));
  V c=V(.020f,.030f,.062f)*(1+.9f*d.y)+V(.05f,.030f,.014f)*max(0.f,-d.y);
  c=c+V(1.f,.94f,.80f)*(13.5f*box(d,key,keyU,.50f,.30f,.16f));c=c+V(.66f,.84f,1.f)*(6.2f*box(d,win,winU,.16f,.95f,.10f));c=c+V(1.f,.80f,.52f)*(2.6f*box(d,lo,loU,.20f,.70f,.14f));
  F f=max(0.f,d.z);c=c+V(1.f,.90f,.74f)*(.62f*powf(f,5)*sst(-.36f,.62f,d.y));c=c+V(1.f,.95f,.86f)*(4.2f*box(d,norm(V(.06f,.30f,1.f)),V(1,0,0),.55f,.035f,.05f));return c;}

static void basis(V n,V&t,V&b){F s=copysignf(1.f,n.z),a=-1/(s+n.z),c=n.x*n.y*a;t=V(1+s*n.x*n.x*a,s*c,-s*n.x);b=V(c,s+n.y*n.y*a,-n.y);}
static V ggx(V wo,V n,F al,Rng&R,F&w){V t,b;basis(n,t,b);V v=V(dot(wo,t),dot(wo,b),max(.02f,dot(wo,n)));V vh=norm(V(al*v.x,al*v.y,v.z));F l2=vh.x*vh.x+vh.y*vh.y;V T1=l2>0?V(-vh.y,vh.x,0)*(1/sqrtf(l2)):V(1,0,0),T2=cross(vh,T1);
  F r=sqrtf(R()),ph=2*PI*R(),t1=r*cosf(ph),t2=r*sinf(ph),s=.5f*(1+vh.z);t2=(1-s)*sqrtf(max(0.f,1-t1*t1))+s*t2;V nh=T1*t1+T2*t2+vh*sqrtf(max(0.f,1-t1*t1-t2*t2));V m=norm(V(al*nh.x,al*nh.y,max(1e-4f,nh.z)));
  V l=m*(2*dot(v,m))-v;if(l.z<=0){w=0;return n;}F g=(1.f)*2*l.z/(l.z+sqrtf(al*al+(1-al*al)*l.z*l.z));w=g;return t*l.x+b*l.y+n*l.z;}
static F fres(F c,F eta){c=clamp(c,0,1);F g2=eta*eta-1+c*c;if(g2<0)return 1;F g=sqrtf(g2);F A=(g-c)/(g+c),B=(c*(g+c)-1)/(c*(g-c)+1);return .5f*A*A*(1+B*B);}
static F grain(V p){F s=sinf(p.x*127.1f+p.y*311.7f+p.z*74.7f)*43758.5453f;return s-floorf(s);}
static F noise(V p){V i(floorf(p.x),floorf(p.y),floorf(p.z)),f=p-i;f=f*f*(V(3)-f*2);F r=0;for(int k=0;k<8;k++){V o(k&1,(k>>1)&1,k>>2);F w=(o.x?f.x:1-f.x)*(o.y?f.y:1-f.y)*(o.z?f.z:1-f.z);r+=w*grain(i+o);}return r;}

static bool march(V o,V d,F tmax,F&t){t=.0015f;for(int i=0;i<150&&t<tmax;i++){V p=o+d*t;F h=field(p);if(h<.00045f)return true;t+=max(h*.82f,.0005f);if(p.z>.5f&&d.z>0)return false;if(p.z<-.4f&&d.z<0)return false;}return false;}
static V trace(V o,V d,Rng&R,bool&hit){V T(1),L(0);hit=false;const V gold=SILVER?V(.62f,.66f,.72f):V(1.f,.655f,.215f);
  for(int b=0;b<9;b++){
    F tg=1e9;V ng;int gi=-1;for(size_t i=0;i<GEMS.size();i++){F a,c;V na,nc;if(gemHit(GEMS[i],o,d,a,na,c,nc)&&a>1e-4f&&a<tg){tg=a;ng=na;gi=i;}}
    F t;bool m=march(o,d,tg,t);
    if(!m&&gi<0){ // the lit disc behind the ring is seen by reflections only
      if(b>0){if(d.z<-.02f){F k=(-.10f-o.z)/d.z;V q=o+d*k;F r=sqrtf(q.x*q.x+q.y*q.y);if(PIECE!=DIVIDER&&PIECE!=LAUREL&&k>0&&r<.80f){L=L+T*DISC*(.35f+.9f*sst(.0f,.8f,r));return L;}}L=L+T*env(d);}
      return L;}
    if(b==0)hit=true;
    if(m){V p=o+d*t,n=nrm(p);F nb=.018f;V g(noise(p*46)-.5f,noise(p*46+V(9,3,5))-.5f,noise(p*46+V(2,8,1))-.5f);n=norm(n+g*nb);if(dot(n,d)>0)n=norm(n-d*(1.02f*dot(n,d)));
      F ao=clamp(field(p+n*.022f)/.022f,0,1);F al=mix(.20f,.060f,ao);V wo=d*-1;F w;V l=ggx(wo,n,al,R,w);if(w<=0)return L;F c=clamp(dot(norm(wo+l),l),0,1),f5=powf(1-c,5);V Fc=gold+(V(1)-gold)*f5;
      T=T*Fc*w*mix(.42f,1.f,ao);o=p+n*.0012f;d=l;}
    else{V p=o+d*tg,n=ng;F c=-dot(d,n),Fr=fres(c,1.72f);if(R()<Fr){o=p+n*1e-4f;d=norm(d+n*(2*c));}
      else{F e=1/1.72f,k=1-e*e*(1-c*c);d=norm(d*e+n*(e*c-sqrtf(k)));V q=p-n*1e-4f;const Gem&G=GEMS[gi];bool out=false;
        for(int j=0;j<14;j++){F a,z;V na,nz;if(!gemHit(G,q,d,a,na,z,nz)){out=true;break;}V x=q+d*z;V ab=GEM_ABS*(-z*9.f);L=L+T*GLOW*min(1.f,z*7.f);T=T*V(expf(ab.x),expf(ab.y),expf(ab.z));F ci=dot(d,nz);F s2=1.72f*1.72f*(1-ci*ci);F Fi=s2>=1?1:fres(sqrtf(1-s2),1.72f);
          if(R()<Fi||nz.z<-.2f){/* a foil sits behind the stone */if(nz.z<-.2f&&!(s2>=1))T=T*V(.86f,.90f,.96f);d=norm(d-nz*(2*ci));q=x-nz*1e-4f;}else{d=norm(d*1.72f+nz*(sqrtf(1-s2)-1.72f*ci));q=x+nz*2e-4f;out=true;break;}}
        if(!out)return L;o=q;}}
    F pm=max(T.x,max(T.y,T.z));if(b>3){if(R()>pm)return L;T=T*(1/pm);}}
  return L;}

int main(int c,char**v){string pc=v[1],gem=v[2],met=v[3];int W=atoi(v[4]),S=atoi(v[5]);int H=W;F half=1.24f,cy=0;
  PIECE=pc=="ring"?RING:pc=="crowned"?CROWNED:pc=="laurel"?LAUREL:DIVIDER;SILVER=met=="silver";
  // absorption of the stone, and the light of the disc behind it
  if(gem=="azure"){GEM_ABS=V(1.90f,.50f,.05f);DISC=V(.02f,.20f,.62f);GLOW=V(.004f,.055f,.16f);}else if(gem=="teal"){GEM_ABS=V(2.10f,.26f,.14f);DISC=V(.0f,.36f,.42f);GLOW=V(.002f,.11f,.13f);}else if(gem=="ruby"){GEM_ABS=V(.08f,1.9f,1.15f);DISC=V(.42f,.02f,.10f);GLOW=V(.13f,.004f,.022f);}
  else if(gem=="amethyst"){GEM_ABS=V(.46f,1.5f,.06f);DISC=V(.26f,.06f,.52f);GLOW=V(.075f,.008f,.16f);}else{GEM_ABS=V(.60f,.52f,.44f);DISC=V(.05f,.07f,.10f);GLOW=V(.004f,.005f,.007f);}
  if(PIECE==RING||PIECE==CROWNED){addGem(0,.965f,.058f,.088f,.128f,.066f);addGem(0,-.955f,.052f,.060f,.082f,.050f);}
  if(PIECE==DIVIDER){addGem(0,0,.012f,.070f,.100f,.060f);half=1.32f;H=(int)(W*.14f);} if(PIECE==LAUREL){half=1.36f;}
  if(PIECE==CROWNED)half=1.24f;
  vector<F> px(W*H*4,0.f);atomic<int> row(0);auto work=[&](){for(;;){int y=row++;if(y>=H)return;for(int x=0;x<W;x++){V sum(0);F cov=0;Rng R{(uint32_t)(x*73856093u^y*19349663u^0x9E3779B9u)|1u};for(int k=0;k<8;k++)R();
      for(int s=0;s<S;s++){F u=(x+R())/W*2-1,w=1-(y+R())/H*2;F X=u*half,Y=w*half*H/W+cy;V o(X*.965f,Y*.965f,1.9f);V t(X,Y,0);V d=norm(t-o);bool h;F st=1.3f;V q=o+d*st;V l=trace(q,d,R,h);if(!(l.x+l.y+l.z<1e9f))l=V(0);if(h){F m=max(l.x,max(l.y,l.z));if(m>14)l=l*(14/m);sum=sum+l;cov+=1;}}
      F*P=&px[(y*W+x)*4];P[0]=sum.x/S;P[1]=sum.y/S;P[2]=sum.z/S;P[3]=cov/S;}}};
  vector<thread> th;int n=max(1u,thread::hardware_concurrency());for(int i=0;i<n;i++)th.emplace_back(work);for(auto&t:th)t.join();
  FILE*f=fopen(v[6],"wb");int32_t wh[2]={W,H};fwrite(wh,4,2,f);fwrite(px.data(),4,px.size(),f);fclose(f);return 0;}
