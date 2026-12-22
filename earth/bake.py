# Makes the planet's maps from NASA images (Visible Earth, public domain): Blue Marble land surface 57730, topography 73934, clouds 57747, city lights 55167.
# usage: python3 bake.py <folder with Albedo.jpg Bump.jpg Clouds.png Ocean.png night_lights_modified.png>
import sys,os,numpy as np,cv2
src=sys.argv[1];out=os.path.dirname(os.path.abspath(__file__));W,H=8192,4096
rd=lambda f,m=cv2.IMREAD_COLOR:cv2.imread(os.path.join(src,f),m)
os.environ['OPENCV_IO_MAX_IMAGE_PIXELS']=str(2**34)
col=rd('Albedo.jpg')                                                   # BGR
b,g,r=[col[...,i].astype(np.float32)/255 for i in range(3)]
lat=np.linspace(90,-90,H,dtype=np.float32)[:,None]
# ---- water: where the picture is blue, and where the ocean mask agrees
oc=cv2.resize(rd('Ocean.png',cv2.IMREAD_UNCHANGED)[...,0],(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255
blue=np.clip(((b-r)/(b+r+.03)-.12)*6,0,1)
dark=np.clip((.75-r)*6,0,1)
w=np.maximum(blue*dark,np.clip((oc-.35)*2.2,0,1)*np.clip((.62-r)*5,0,1)*np.clip((b-r*.9)*8+.2,0,1))
w=cv2.GaussianBlur(w,(0,0),.55)
cv2.imwrite(out+'/water.webp',(w*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,62])
cv2.imwrite(out+'/ground.webp',col,[cv2.IMWRITE_WEBP_QUALITY,80])
# ---- height, kept as its root so that low hills keep their steps
e=cv2.resize(rd('Bump.jpg',cv2.IMREAD_GRAYSCALE),(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)
e=np.clip((cv2.GaussianBlur(e,(0,0),.5)-float(np.median(e[oc>.9]))-1)/235,0,1)*(1-np.clip(w*1.5-.5,0,1))
cv2.imwrite(out+'/height.webp',(np.sqrt(e)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,74])
# ---- clouds: as the satellites saw them. The strips at the poles are holes in the data
c=rd('Clouds.png',cv2.IMREAD_GRAYSCALE).astype(np.float32)/255
la=np.abs(np.linspace(90,-90,c.shape[0],dtype=np.float32))[:,None];c=c*np.clip((84-la)/10,0,1)+.25*np.clip((la-74)/10,0,1)
s=np.linspace(90,-90,c.shape[0],dtype=np.float32)[:,None];c*=1-.75*np.clip((-s-66)/6,0,1)                  # over Antarctica the ice was taken for cloud
cv2.imwrite(out+'/clouds.webp',(np.clip(c,0,1)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,78])
# ---- night lights: towns as they lie, brightest where they crowd together
n=cv2.resize(rd('night_lights_modified.png',cv2.IMREAD_GRAYSCALE),(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255
core=cv2.GaussianBlur(n,(0,0),3.5);wide=cv2.GaussianBlur(n,(0,0),14)
L=n*(.10+.75*np.clip(core*1.3-.2,0,1)**1.3+.35*np.clip(wide*2,0,1))
cv2.imwrite(out+'/lights.webp',(np.sqrt(np.clip(L,0,1))*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,74])
for f in('ground','height','water','clouds','lights'):print(f,os.path.getsize(f'{out}/{f}.webp')//1024,'KB')
