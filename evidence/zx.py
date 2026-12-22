# Reads the QR of each print file with ZXing: as printed, and as a simulated phone photo from 30 cm (1080p, tilt, blur, noise).
import sys,glob,random,numpy as np,zxingcpp
from PIL import Image,ImageFilter
random.seed(5);np.random.seed(5);ok=bad=0;T=12
def photo(im,px):
    k=px/(300/25.4);im=im.convert('L');W,H=im.size;z=3;s=k*z;j=lambda v:random.uniform(-.04,.04)*v
    w,h=W*s,H*s;P=int(w*.12);dst=[(P+j(w),P+j(h)),(P+w+j(w),P+j(h)),(P+w+j(w),P+h+j(h)),(P+j(w),P+h+j(h))];src=[(0,0),(W,0),(W,H),(0,H)]
    M=[];v=[]
    for(x,y),(u,t) in zip(dst,src):M+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-t*x,-t*y]];v+=[u,t]
    c=np.linalg.solve(np.array(M),np.array(v));O=(int(w+2*P)//z*z,int(h+2*P)//z*z)
    im=im.filter(ImageFilter.BoxBlur(max(0,(1/s-1)/2))).transform(O,Image.PERSPECTIVE,c,Image.BILINEAR,fillcolor=200).filter(ImageFilter.GaussianBlur(.7*z)).resize((O[0]//z,O[1]//z),Image.BOX)
    d=np.asarray(im,float)*.75+35;return np.clip(d+np.random.normal(0,9,d.shape),0,255).astype(np.uint8)
for f in sorted(glob.glob('/tmp/t/out/h-'+sys.argv[1]+'-*.txt')):
    url=open(f).read();r=[]
    for side in '01':
        im=Image.open(f[:-4]+f'-face{side}.png');hit=any(b.text==url for b in zxingcpp.read_barcodes(im));ok+=hit;bad+=not hit
        n=sum(any(b.text==url for b in zxingcpp.read_barcodes(photo(im,5))) for _ in range(T));r.append(f'{"read" if hit else "NOT READ"}, photo {n*100//T}%')
    print(f.split('/')[-1][:-4],len(url),'| front:',r[0],'| back:',r[1])
print(ok,'read',bad,'not read')
