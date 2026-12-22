import json,random,sys,numpy as np,zxingcpp
from PIL import Image,ImageFilter
random.seed(3);np.random.seed(3)
qs=json.load(open('/tmp/t/qrs.json'));T=30
def shot(m,mm,px,blur):
    n=len(m);a=np.pad(255*(1-np.array(m,dtype=np.uint8)),4,constant_values=255).astype(np.uint8);k=10
    im=Image.fromarray(np.kron(a,np.ones((k,k),np.uint8)));B=im.width;z=mm*(n+8)/n*px;W=int(z*1.35)
    # perspective: random corners
    j=lambda:random.uniform(-.05,.05)*z;c=(W-z)/2
    dst=[(c+j(),c+j()),(c+z+j(),c+j()),(c+z+j(),c+z+j()),(c+j(),c+z+j())];src=[(0,0),(B,0),(B,B),(0,B)]
    M=[];v=[]
    for(x,y),(u,w) in zip([(p[0]*3,p[1]*3) for p in dst],src):M+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-w*x,-w*y]];v+=[u,w]
    h=np.linalg.solve(np.array(M),np.array(v));im=im.transform((W*3,W*3),Image.PERSPECTIVE,h,Image.BILINEAR,fillcolor=220).filter(ImageFilter.GaussianBlur(blur*3)).resize((W,W),Image.BOX)
    d=np.asarray(im,float)*.75+35+np.random.normal(0,9,(W,W));return np.clip(d,0,255).astype(np.uint8)
for px,name in((5,'30 cm'),(7.5,'20 cm')):
    print(name,'| bytes modules | QR 28 / 31 / 35 / 44 / 50 mm wide: read rate (mm per module)')
    for t,m in qs:
        r=[]
        for mm in(28,31,35,44,50):
            ok=sum(any(b.text==t for b in zxingcpp.read_barcodes(shot(m,mm,px,.7))) for _ in range(T));r.append(f'{ok*100//T}% ({mm/len(m):.2f})')
        print(len(t),len(m),'|','  '.join(r))
