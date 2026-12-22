// The QR maker against a second, independent decoder and encoder.
const fs=require('fs'),jsQR=require('jsqr'),Q=require('qrcode');const s=fs.readFileSync('src.html','utf8'),a=s.indexOf('const ECC='),b=s.indexOf('/* ---------- Drawing');
const qr=new Function(s.slice(a,b)+';return qr')();let ok=0,bad=0,size=0;
for(const l of['M','Q'])for(let n=1;n<=900;n+=n<60?1:23){const t='https://martinturco.com/arrive/#'+Array.from({length:n},(_,i)=>'aZ9%é'[(i*7+n)%5]).join('');const m=qr(t,l),N=m.length,k=4,W=(N+8)*k,d=new Uint8ClampedArray(W*W*4).fill(255);
 m.forEach((r,y)=>r.forEach((v,x)=>{if(v)for(let i=0;i<k;i++)for(let j=0;j<k;j++)d.fill(0,4*(((y+4)*k+i)*W+(x+4)*k+j),4*(((y+4)*k+i)*W+(x+4)*k+j)+3)}));
 const v=Q.create([{data:Buffer.from(t),mode:'byte'}],{errorCorrectionLevel:l}).modules.size;const g=jsQR(d,W,W)?.data===t,z=v===N;g?ok++:(bad++,console.log('no read',l,n,N));z?size++:console.log('size differs',l,n,N,v)}
console.log(ok,'read back',bad,'failed',size,'same size as the qrcode library');
