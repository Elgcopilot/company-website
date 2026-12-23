"""One-off asset prep for the 2027 redesign.
Reads the original case-study photos and writes the curated set used by the site
to src/assets/work/<slug>/<nn>.jpg, plus the traced hummingbird.
Run from the repo root on a checkout that still has public/images/case-studies."""
from PIL import Image, ImageOps
import numpy as np, os, json, potrace
P='public/images/case-studies/'
SEL={
'isuzu-motorsport-telemetry':['field/%s/01','field/%s/02','field/%s/07','field/%s/03','field/%s/08','field/%s/15','field/%s/14','field/%s/13','field/%s/04'],
'toyota-racing-telemetry':['field/%s/21','field/%s/22','field/%s/17','field/%s/13','field/%s/11','field/%s/02','field/%s/16','field/%s/23'],
'pt-racing-emission-telemetry':['field/%s/01','field/%s/03','field/%s/18','field/%s/04','field/%s/02','field/%s/16','field/%s/13','deck/deck-15'],
's63-motorsport-telemetry':['field/%s/01','field/%s/09','field/%s/07','field/%s/10','field/%s/02'],
'lg-smart-laundry-iot':['field/%s/01','field/%s/03','field/%s/04','field/%s/05','field/%s/02','pdf/lg-smart-laundry-iot-2'],
'lng-solar-farm-monitoring':['field/%s/12','field/%s/04','field/%s/19','field/%s/06','field/%s/10','field/%s/21','field/%s/26','field/%s/30'],
'kmitl-edge-ai-agri-board':['field/%s/01','field/%s/02','field/%s/03','pdf/kmitl-edge-ai-agri-board-1'],
'bee-sync-zigbee-gateway':['field/%s/05','field/%s/01','field/%s/02','field/%s/04','field/%s/07'],
'smart-home-automation':['field/%s/04','field/%s/01','field/%s/02','field/%s/05','field/%s/06'],
'tera-tail-light-control-board':['field/%s/04','field/%s/01','field/%s/02','field/%s/03'],
'burapha-education-board':['field/%s/06','field/%s/01','field/%s/07','field/%s/03','field/%s/02','field/%s/04'],
'cooler-master-rc-streaming':['field/%s/09','field/%s/05','field/%s/11','field/%s/03','field/%s/04','pdf/cooler-master-rc-streaming-3'],
}
# photos exported with rounded corners baked in: crop them back to a clean rectangle
ROUND={('bee-sync-zigbee-gateway',i) for i in (0,1,2,3,4)}|{('pt-racing-emission-telemetry',i) for i in (0,1,4)}|{('smart-home-automation',i) for i in (0,1,2,3,4)}
for slug,files in SEL.items():
    d=f'src/assets/work/{slug}'; os.makedirs(d,exist_ok=True)
    for i,f in enumerate(files):
        im=ImageOps.exif_transpose(Image.open(P+(f%slug if '%s' in f else f)+'.jpg')).convert('RGB')
        if (slug,i) in ROUND:
            m=int(min(im.size)*(.085 if 'pt-racing' in slug else .045)); im=im.crop((m,m,im.width-m,im.height-m))
        a=np.asarray(im.convert('L')).astype(int)            # trim black screenshot bars
        rows=np.where(a.max(1)>40)[0]; cols=np.where(a.max(0)>40)[0]
        if slug in('s63-motorsport-telemetry','pt-racing-emission-telemetry') and (rows[0]>40 or cols[0]>20):
            im=im.crop((cols[0]+2,rows[0]+2,cols[-1]-1,rows[-1]-1))
        if slug=='s63-motorsport-telemetry' and i==4: im=im.crop((0,0,im.width,int(im.height*.86)))
        im.save(f'{d}/{i+1:02d}.jpg',quality=86,optimize=True,progressive=True)
# hummingbird -> vector
src=Image.open('public/images/brand/elg-logo-light.png').crop((58,60,206,205)).getchannel('A')
S=8; big=np.asarray(src.resize((src.width*S,src.height*S),Image.LANCZOS))
big=big.copy(); big[:, 148*S-20:]=0
bm=potrace.Bitmap(big>128); pl=bm.trace(turdsize=200,alphamax=1.1,opttolerance=.6)
out=''
for c in list(pl)[1:]:  # contour 0 is the frame
    p=lambda q:f'{q.x/S:.2f} {q.y/S:.2f}'
    out+='M'+p(c.start_point)
    for s in c.segments:
        out+=('L'+p(s.c)+'L'+p(s.end_point)) if s.is_corner else ('C'+p(s.c1)+' '+p(s.c2)+' '+p(s.end_point))
    out+='Z'
ys,xs=np.where(big>128); print('bbox',xs.min()/S,ys.min()/S,xs.max()/S,ys.max()/S,len(out))
open('src/data/bird.ts','w').write(f"// Traced from the official ELG mark by tools/prepare-assets.py.\nexport const BIRD_VIEWBOX = '0 24 96 104';\nexport const BIRD_PATH = '{out}';\n")
os.makedirs('public/textures',exist_ok=True)
Image.open('src/assets/work/isuzu-motorsport-telemetry/02.jpg').resize((1280,740),3).save('public/textures/dashboard.webp',quality=82)
logo=Image.open('public/images/brand/elg-logo-light.png').crop((58,60,567,203)); logo.save('src/assets/logo-light.png')

# 1200x630 share images, one per project
from PIL import ImageOps as _o
FOCUS={'s63-motorsport-telemetry':(.5,.62),'kmitl-edge-ai-agri-board':(.5,.4)}
os.makedirs('public/og',exist_ok=True)
for slug in SEL:
    _o.fit(Image.open(f'src/assets/work/{slug}/01.jpg'),(1200,630),Image.LANCZOS,centering=FOCUS.get(slug,(.5,.5))).save(f'public/og/{slug}.jpg',quality=80,optimize=True,progressive=True)
