# Draws the backgrounds and glitter textures used by slides.html (needs numpy + pillow).
import numpy as np
from PIL import Image, ImageFilter
R=np.random.default_rng(7); W,H=1080,1350
def noise(w,h,sx,sy,octs=5):
    o=np.zeros((h,w)); a=1; t=0
    for k in range(octs):
        gw,gh=max(2,int(w/sx*2**k)),max(2,int(h/sy*2**k))
        g=Image.fromarray((R.random((gh,gw))*255).astype('uint8')).resize((w,h),Image.BICUBIC)
        o+=a*np.asarray(g)/255; t+=a; a*=.52
    o/=t; return (o-o.min())/(o.max()-o.min())
def lerp(stops,t):
    xs=[s[0] for s in stops]; return np.stack([np.interp(t,xs,[s[1][c] for s in stops]) for c in range(3)],-1)
yy,xx=np.mgrid[0:H,0:W]
def save(a,n): Image.fromarray(np.clip(a,0,255).astype('uint8')).save(f'img/{n}.jpg',quality=92)
def clouds(base,lo,hi,sx=420,sy=170,top=0,bot=950,col=(255,255,255)):
    n=noise(W,H,sx,sy,6); m=np.clip((n-lo)/(hi-lo),0,1)**1.3
    m*=np.clip(1-(yy-bot)/200,0,1)*np.clip((yy-top)/150+.25,0,1)
    shade=np.roll(n,-14,0)-n
    c=np.array(col)[None,None]-np.clip(shade*260,0,60)[...,None]
    return base*(1-m[...,None])+c*m[...,None]
def grass(img,hor,cols,amp=45,ph=0):
    line=hor+amp*np.sin(xx/W*np.pi*1.25+ph)
    blades=noise(W,H,7,60,3); big=noise(W,H,400,160,3)
    d=np.clip((yy-line)/(H-hor),0,1)
    g=lerp([(0,cols[0]),(.35,cols[1]),(1,cols[2])],d)*(0.62+.55*blades[...,None]*(0.5+d[...,None])+.25*big[...,None])
    jag=(noise(W,H,5,2000,1)-.5)*14
    m=(yy>line+jag)[...,None]; return np.where(m,g,img)
sky=lerp([(0,(0,84,200)),(.45,(38,146,240)),(.8,(165,215,255)),(1,(205,235,255))],yy/H)
G=((150,220,60),(70,175,30),(20,95,12))
def flare(a,x,y,s=1):
    r=np.hypot(xx-x,yy-y); th=np.arctan2(yy-y,xx-x)
    f=np.exp(-r/(90*s))+.35*np.exp(-r/(420*s))*(.5+.5*np.cos(th*14))**3
    return a+(255*f)[...,None]
save(flare(grass(clouds(sky,.5,.78),1000,G),70,60),'sky')
save(grass(clouds(sky,.56,.85,520,150),1130,G,30,1.4),'sky2')
# fire
n=noise(W,H,190,430,6); f=np.clip(n*1.15+(yy/H)**1.5*1.0-.45,0,1)
save(lerp([(0,(22,0,30)),(.2,(70,0,40)),(.4,(190,20,10)),(.62,(255,120,0)),(.85,(255,215,40)),(1,(255,250,190))],f),'fire')
# pink clouds
p=lerp([(0,(255,72,170)),(.5,(255,150,215)),(1,(205,150,255))],yy/H)
save(clouds(p,.45,.85,420,240,0,1500,(255,238,250)),'pink')
# heaven: rays
r=np.hypot(xx-540,yy+60); th=np.arctan2(yy+60,xx-540)
b=lerp([(0,(255,250,205)),(.25,(255,214,90)),(.6,(120,120,230)),(1,(40,30,120))],np.clip(r/1500,0,1))
b=b+((np.cos(th*44)>0)*34*np.clip(1.3-r/1300,0,1))[...,None]
save(clouds(b,.55,.9,380,150,850,1500,(255,240,255)),'heaven')
# sunset
s=lerp([(0,(70,20,120)),(.3,(225,50,140)),(.55,(255,120,90)),(.75,(255,200,90)),(1,(255,235,160))],yy/H)
s=clouds(s,.52,.85,620,90,0,1000,(255,190,205)); rr=np.hypot(xx-540,yy-930)
s=s+(230*np.exp(-np.clip(rr-190,0,None)/60))[...,None]*np.array([1,.85,.45])
save(s,'sunset')
# night
t=lerp([(0,(10,8,50)),(.5,(45,22,110)),(.8,(140,45,130)),(1,(225,95,90))],yy/H)
for _ in range(330):
    x,y=R.integers(4,W-4),R.integers(4,900); k=R.integers(1,4); t[y:y+k,x:x+k]=(255,255,R.integers(180,255))
save(grass(t,1060,((70,120,60),(28,80,40),(8,30,20)),35,.6),'night')
# glitter tiles
def glit(n,cols):
    g=R.integers(0,len(cols),(90,90)); a=np.array(cols)[g].astype(float)
    a*=R.uniform(.7,1.15,(90,90,1)); a[R.random((90,90))>.93]=255
    Image.fromarray(np.clip(a,0,255).astype('uint8')).resize((360,360),Image.NEAREST).save(f'img/g_{n}.png')
glit('pink',[(255,40,160),(255,90,190),(225,0,130),(255,140,215)])
glit('gold',[(255,200,30),(240,165,0),(255,225,110),(215,140,0)])
glit('blue',[(30,120,255),(80,180,255),(0,80,220),(150,215,255)])
glit('red',[(230,10,40),(255,60,70),(180,0,30),(255,110,110)])
