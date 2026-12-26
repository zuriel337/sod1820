import sys,struct,numpy as np
from PIL import Image,ImageFilter
raw,out,ex=sys.argv[1],sys.argv[2],float(sys.argv[3]); q=int(sys.argv[4]) if len(sys.argv)>4 else 86
b=open(raw,'rb').read(); w,h=struct.unpack('ii',b[:8]); a=np.frombuffer(b,np.float32,offset=8).reshape(h,w,4)[...,:3].copy()*ex
def blur(x,r):
    from numpy.fft import rfft2,irfft2,fftfreq,rfftfreq
    p=int(r*3); y=np.pad(x,((p,p),(p,p),(0,0)),'edge'); H,W=y.shape[:2]; g=np.exp(-2*(np.pi*r)**2*(fftfreq(H)[:,None]**2+rfftfreq(W)[None,:]**2)); o=np.stack([irfft2(rfft2(y[...,i])*g,(H,W)) for i in range(3)],-1); return o[p:-p,p:-p]
br=np.clip(a-.62,0,3); s=w/1600 if w>h else w/820
a=a+.22*blur(br,5*s)+.20*blur(br,20*s)+.12*blur(br,58*s)
m=a.max(-1,keepdims=True); t=(m*(1+m/6.5))/(1+m); a=a/np.maximum(m,1e-5)*t; a=a+(t-a)*np.clip((m-1.0)*.18,0,.6)
c=np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-6,None)**(1/2.4)-.055); day=len(sys.argv)>5 and sys.argv[5]=='day'
if not day:
    c=np.clip(c,0,1); c=c*(.42+.58*np.clip(c*1.9,0,1)); yy=np.linspace(0,1,h)[:,None,None]; gr=np.array([3,10,27])/255.; k=np.clip((yy-.60)/.40,0,1)**1.35; c=c*(1-k)+gr*k
else:
    c=np.clip(c,0,1); c=c**1.12
rng=np.random.default_rng(7); c=c+rng.normal(0,.0035,c.shape[:2])[...,None]
Image.fromarray((np.clip(c,0,1)*255+.5).astype('uint8')).save(out,**({'quality':q,'method':6} if out.endswith('webp') else {}))
