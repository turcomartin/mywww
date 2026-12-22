// Export checks: the QR in every exported file is read back with jsQR, from the PDF as a print would show it.
const h=require('./h.js'),fs=require('fs'),cp=require('child_process'),jsQR=require('jsqr'),N=require('@napi-rs/canvas');
const part=+process.argv[2]||0,parts=+process.argv[3]||1;let ok=0,bad=0;const T=(n,c,x='')=>{c?ok++:bad++;if(!c)console.log('FAIL',n,x)};
const sizes={s:[75,100,50,12],m:[85,108,54,12],l:[105,148,72,14]},pap={a4:[210,297],letter:[215.9,279.4],a3:[297,420],tabloid:[279.4,431.8]};
const read=c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height);return jsQR(d.data,c.width,c.height)?.data};
const crop=(im,x,y,w,hh,rot)=>{const c=N.createCanvas(Math.round(w),Math.round(hh)),g=c.getContext('2d');if(rot){g.translate(c.width,c.height);g.rotate(Math.PI)}g.drawImage(im,x,y,w,hh,0,0,c.width,c.height);return c};
const small=c=>{const k=N.createCanvas(480,600),g=k.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,480,600);const d=g.getImageData(0,0,480,600).data,o=new Float64Array(48*60*3);for(let y=0;y<600;y++)for(let x=0;x<480;x++)for(let i=0;i<3;i++)o[((y/10|0)*48+(x/10|0))*3+i]+=d[(y*480+x)*4+i]/100;return o};
const diff=(a,b)=>{const x=small(a),y=small(b);let s=0;for(let i=0;i<x.length;i++)s+=Math.abs(x[i]-y[i]);return s/x.length};
const png='data:image/png;base64,';
(async()=>{
 const lc=N.createCanvas(1200,387);lc.getContext('2d').drawImage(await N.loadImage(fs.readFileSync('logo.svg')),0,0,1200,387);const logo=png+lc.toBuffer('image/png').toString('base64');
 const cases=[
 ['default',{}],['small-letter',{size:'s',paper:'letter',city:'Rome',area:'Trastevere'}],['small-a4-logo',{size:'s',paper:'a4',logo,city:'Kyoto'}],
 ['medium-logo',{logo,city:'Rome',area:'Trastevere',theme:'sea'}],['medium-plate-night-spark-qr',{logo,plate:true,theme:'night',sparks:'qr',city:'Buenos Aires',area:'San Telmo'}],
 ['large-a3-classic',{size:'l',paper:'a3',font:'classic',theme:'paper',city:'São Paulo'}],['large-tabloid-qr',{size:'l',paper:'tabloid',sparks:'qr',font:'modern',city:'Budapest'}],
 ['own-nosky',{theme:'own',sky:false,city:'Lima'}],['long-words',{size:'m',logo,logoSize:20,city:'A'.repeat(40),area:'Ñandú '.repeat(6),sides:[{lang:'en',set:0,pick:1,title:'W'.repeat(60),line:'long words '.repeat(11),legend:'legend words here '.repeat(5)},{lang:'es',set:4,pick:2}]}],
 ['cyrillic-qr',{sparks:'qr',size:'l',paper:'a3',city:'Санкт-Петербург',area:'Адмиралтейский район'}],['bare',{sparks:'off',sky:false,sides:[{lang:'en',set:0,pick:-1,title:'',line:''},{lang:'es',set:3,pick:-1}]}],['cjk-small',{size:'s',paper:'a4',city:'京都市東山区祇園町南側',area:'花見小路'}]];
 for(const[i,[name,o]]of cases.entries()){if(i%parts!==part)continue;
  const p=await h({noGL:true,store:{'card.design':JSON.stringify(o)}});const size=o.size||'m',paper=o.paper||'a4',[w,hh,b,t]=sizes[size],[pw,ph]=pap[paper];
  const want='https://martinturco.com/arrive/'+(o.city?'#'+new URLSearchParams({city:o.city.trim(),...(o.area?{area:o.area.replace(/\s+/g,' ').trim()}:{})}):'');
  const get=async id=>{const n=p.saved.length;p.$(id).click();for(let k=0;k<400&&p.saved.length===n;k++)await p.wait(25);return p.saved[n]?.[1]._b};
  const pdf=await get('pdf'),f=`out/${name}`;T(name+' pdf',pdf);fs.writeFileSync(f+'.pdf',pdf);
  fs.writeFileSync(f+'-front.png',await get('pngface'));p.$('t-1').click();fs.writeFileSync(f+'-back.png',await get('pngface'));
  cp.execFileSync('pdftoppm',['-r','300','-png','-singlefile',f+'.pdf',f]);const im=await N.loadImage(fs.readFileSync(f+'.png')),d=300/25.4,x=(pw-w)/2,y=(ph-(2*hh+b+t))/2;
  T(name+' page size',Math.abs(im.width-pw*d)<2&&Math.abs(im.height-ph*d)<2,im.width+'x'+im.height);
  const front=crop(im,x*d,(y+t+hh)*d,w*d,hh*d),back=crop(im,x*d,(y+t)*d,w*d,hh*d,true);
  const F=await N.loadImage(fs.readFileSync(f+'-front.png')),B=await N.loadImage(fs.readFileSync(f+'-back.png'));
  const full=i=>crop(i,0,0,i.width,i.height);
  for(const[n,c]of[['pdf front',front],['pdf back',back],['png front',full(F)],['png back',full(B)]]){const r=read(c);T(`${name} ${n} QR`,r===want,r+' want '+want)}
  // After folding: the lower panel is upright, the upper one is upside down on the sheet. Each must match its own upright picture.
  T(name+' front way up',diff(front,F)<4,diff(front,F));T(name+' back way up',diff(back,B)<4,diff(back,B));console.log('   match',diff(front,F).toFixed(1),diff(back,B).toFixed(1),'turned',diff(crop(im,x*d,(y+t)*d,w*d,hh*d),B).toFixed(1));
  T(name+' back is turned',diff(crop(im,x*d,(y+t)*d,w*d,hh*d),B)>8);
  T(name+' no errors',!p.errors.length,p.errors[0]);console.log(name,p.$('qrsize').textContent,p.$('qrwarn').textContent?'(warns)':'');p.close();
 }
 console.log(ok,'pass',bad,'fail');process.exit()})()
