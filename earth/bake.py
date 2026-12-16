# Makes the planet's maps from Natural Earth III images (Tom Patterson, shadedrelief.com, public domain).
# usage: python3 bake.py <folder with 2_no_clouds_4k.jpg elev_bump_4k.jpg water_4k.png fair_clouds_4k.png>
import sys,os,numpy as np
from PIL import Image
from scipy import ndimage as nd
src=sys.argv[1];out=os.path.dirname(os.path.abspath(__file__));W,H=4096,2048
G=lambda f,s=(W,H):np.asarray(Image.open(os.path.join(src,f)).convert('L').resize(s,Image.LANCZOS),np.float32)/255
col=np.asarray(Image.open(os.path.join(src,'2_no_clouds_4k.jpg')).convert('RGB').resize((W,H)),np.float32)/255
water=G('water_4k.png');elev=G('elev_bump_4k.jpg')
elev=np.clip((elev-.092)/(1-.092),0,1)
# ---- colour: the map is painted in map colours. Bring it to what the ground looks like from space
lin=np.where(col<=.04045,col/12.92,((col+.055)/1.055)**2.4);r,g,b=lin[...,0],lin[...,1],lin[...,2]
lum=r*.3+g*.55+b*.15;mn=lin.min(-1);mx=lin.max(-1);sat=(mx-mn)/(mx+1e-4)
green=np.clip((g-r)/(g+1e-3)*3.2+.12,0,1);dry=np.clip((r-g)/(r+1e-3)*4.0,0,1);snow=np.clip((mn-.50)*4,0,1)*np.clip(1-sat*2.2,0,1)
shade=np.clip(lum/(nd.gaussian_filter(lum,12)+1e-3),.55,1.5)
wood=np.clip((.30-lum)*5,0,1)
mix=lambda a,b,t:a*(1-t[...,None])+np.array(b)*t[...,None]
c=mix(np.ones((H,W,3))*np.array([.165,.150,.085]),[.36,.245,.145],np.clip(dry*1.2,0,1))       # steppe to desert
c=mix(c,[.52,.40,.27],np.clip((lum-.42)*3,0,1)*np.clip(dry*2,0,1))                              # bright sand
c=mix(c,[.070,.092,.034],green);c=mix(c,[.020,.042,.014],green*wood)                            # grass, then forest
lat=np.linspace(90,-90,H)[:,None]*np.ones((1,W));tun=np.clip((np.abs(lat)-58)/10,0,1)*(1-snow);c=mix(c,[.115,.105,.070],tun*.55)
c*=(shade[...,None]**.9);c=mix(c,[.80,.84,.88],snow)
wf=np.clip(water,0,1);ice=(np.clip((mn-.6)*4,0,1)*(wf>.5))
sea=np.ones((H,W,3))*np.array([.006,.020,.040]);
land=wf<.5;d=nd.distance_transform_edt(~land)                                                   # shallow shelves near the coast
shelf=np.exp(-d/5.)*np.clip(1-np.abs(lat)/55,0,1);sea=mix(sea,[.012,.085,.105],shelf*.55);sea=mix(sea,[.74,.79,.84],ice)
c=c*(1-wf[...,None])+sea*wf[...,None]
s=np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055)
Image.fromarray((np.clip(s,0,1)*255).astype(np.uint8)).save(out+'/ground.webp',quality=78,method=6)
# ---- height, water (sea ice counts as land), clouds
Image.fromarray((np.sqrt(elev)*(1-wf)*255).astype(np.uint8)).save(out+'/height.webp',quality=72,method=6)
w2=np.clip(wf-ice,0,1);Image.fromarray((w2*255).astype(np.uint8)).save(out+'/water.webp',quality=60,method=6)
cl=Image.open(os.path.join(src,'fair_clouds_4k.png')).convert('RGBA').split()[3].resize((W//2,H//2),Image.LANCZOS);cl.save(out+'/clouds.webp',quality=62,method=6)
# ---- night lights, from where people live
cities=[l.strip().split(',') for l in open(out+'/cities.csv') if l.strip() and l[0]!='#']
w,h=W,H;L=np.zeros((h,w),np.float32);rg=np.random.default_rng(4)
lw=np.asarray(Image.fromarray((1-wf)*255).resize((w,h)),np.float32)/255
den=np.zeros((h,w),np.float32)
for n,la,lo,p,dv in cities:
    la,lo,p,dv=float(la),float(lo),float(p),float(dv);y=(90-la)/180*h;x=(lo+180)/360*w;k=1/max(np.cos(np.radians(la)),.2)
    for rad,a in((.55+.34*p**.5,dv*(.75+.25*p**.3)),(7+4.6*p**.5,.15*dv*p**.4),(20,.05*dv*min(p,3)**.5)):
        R=int(rad*3*k)+2;R2=int(rad*3)+2;yy,xx=np.mgrid[int(y)-R2:int(y)+R2+1,int(x)-R:int(x)+R+1];q=np.exp(-(((yy+.5-y)/rad)**2+((xx+.5-x)/(rad*k))**2)/2);m=(yy>=0)&(yy<h)
        np.add.at(L if rad<4 else den,(yy[m],xx[m]%w),(a*q)[m])
n1=rg.random((h,w)).astype(np.float32);n2=nd.zoom(rg.random((h//4,w//4)),4,order=1).astype(np.float32);n3=nd.zoom(rg.random((h//16,w//16)),16,order=1).astype(np.float32)
speck=np.clip((n1*.5+n2*.5-.66)*7,0,1)*(.4+1.2*n3)
L=L*(.55+.9*n1*.5+.45*n2)+np.clip(den,0,1.4)*speck*1.5+np.clip(den,0,1)*.05
L=nd.gaussian_filter(L,.45)*np.clip(lw*1.4,0,1);Image.fromarray((np.clip(L,0,1)**.5*255).astype(np.uint8)).save(out+'/lights.webp',quality=74,method=6)
for f in('ground','height','water','clouds','lights'):print(f,os.path.getsize(f'{out}/{f}.webp')//1024,'KB')
