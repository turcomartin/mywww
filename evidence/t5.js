// The hotel's details: designer -> QR in the print file -> guest page -> message.
const h=require('./h.js'),fs=require('fs'),cp=require('child_process'),jsQR=require('jsqr'),N=require('@napi-rs/canvas'),{JSDOM}=require('jsdom'),{usual,full}=require('./hash.js');let ok=0,bad=0;const T=(n,c,x='')=>{c?ok++:bad++;if(!c)console.log('FAIL',n,String(x).slice(0,300))};
const part=process.argv[2]||'a',KEY='Il1O0-Sunny_2026!',NET='CasaLuma Guests';
const guest=u=>{const d=new JSDOM(fs.readFileSync('/home/claude/hotel/public/arrive/index.html','utf8').replace(/<link rel="stylesheet"[^>]*>/,''),{runScripts:'dangerously',url:u,beforeParse(w){Object.defineProperty(w.navigator,'languages',{value:['en']})}});return{t:i=>d.window.document.getElementById(i).textContent,all:d.window.document.querySelector('main').textContent}};
const sizes={s:[75,100,50,12],m:[85,108,54,12],l:[105,148,72,14]},pap={s:[210,297],m:[210,297],l:[297,420]};
const fill=(p,o)=>{for(const k in o)p.type(k==='city'||k==='area'?k:'h-'+k,o[k])};
(async()=>{
 const p=await h({noGL:part!=='v'}),{$}=p;const store=()=>p.w.localStorage.getItem('card.design');
 if(part==='a'){
  T('details wait for the name',$('details').hidden);fill(p,full);await p.wait(150);T('details show',!$('details').hidden);T('no link warnings',['web','map','l1','l2','l3','site'].every(k=>$('e-'+k).textContent===''));
  const url=$('try').href,g=guest(url),m=g.t('msg');for(const[k,v]of Object.entries(full))T('the AI gets '+k,m.includes(/^(web|map|site|l\d)$/.test(k)?new URL('https://'+v).href:v));console.log('full link',url.length);
  p.type('w-net',NET);p.type('w-key',KEY);await p.wait(150);T('Wi-Fi: not in the link',$('try').href===url);T('Wi-Fi: password not saved',!store().includes('Sunny'));T('Wi-Fi: network is saved',store().includes(NET));T('Wi-Fi: not on the guest page',!guest($('try').href).all.includes('Sunny')&&!guest($('try').href).all.includes(NET));
  const n=p.saved.length;$('pdf').click();for(let i=0;i<300&&p.saved.length===n;i++)await p.wait(25);T('Wi-Fi: not as text in the PDF file',!p.saved[n][1]._b.includes('Sunny'));
  for(const[k,v,msg]of[['web','hello',/https/],['map','casaluma.example',/Google Maps/],['map','https://www.google.com/maps/place/'+'x'.repeat(200),/too long/],['site','https://a.example/'+'y'.repeat(150),/too long/]]){p.type('h-'+k,v);T(`warning for ${k} ${v.slice(0,20)}`,msg.test($('e-'+k).textContent),$('e-'+k).textContent);T('and it stays out of the QR',!new URL($('try').href).hash.includes('&'+k+'='))}
  p.type('h-web','http://old.example/a');T('http becomes https',$('try').href.includes('web=old.example')&&!$('e-web').textContent);p.type('h-web','https://www.Casaluma.example/');T('a pasted link gets short',$('try').href.includes('web=www.casaluma.example&'));T('no quarrel while typing',$('h-web').value==='https://www.Casaluma.example/');
  $('presets-4').click();T('welcome uses the hotel',$('title').value==='Welcome to Casa Luma!');
  p.type('h-hotel','');await p.wait(60);T('no name, no details in the link',!/r1=|web=/.test($('try').href)&&$('details').hidden);p.type('h-hotel','Casa Luma');T('details come back with the name',$('h-food').value===full.food);
  const q=await h({noGL:true,store:{'card.design':store()}});T('details stay after a reload',q.$('h-r1').value===full.r1&&q.$('w-net').value===NET&&q.$('w-key').value==='');
  $('es').click();T('Spanish',$('h-food').placeholder.includes('jardín')&&!/undefined/.test(p.w.document.querySelector('main').textContent));$('reset').click();$('reset').click();T('reset clears it',$('h-hotel').value===''&&$('w-net').value==='');T('no word prompt',!/prompt/i.test([...p.w.document.querySelectorAll('[data-t]')].map(e=>e.textContent).join(' ')));
  for(const v of['{"hotel":7}','{"hotel":{"r1":5,"web":["x"],"zz":"a"},"net":9,"key":"saved?"}']){const z=await h({noGL:true,store:{'card.design':v}});T('bad saved details',!z.errors.length&&z.$('w-key').value==='',z.errors[0])}
 }else{ // print files: size x details x extras
  const lc=N.createCanvas(1200,387);lc.getContext('2d').drawImage(await N.loadImage(fs.readFileSync('logo.svg')),0,0,1200,387);const logo='data:image/png;base64,'+lc.toBuffer('image/png').toString('base64');
  for(const[name,o]of[['usual',usual],['full',full]])for(const ex of['plain','logo+wifi','qr-sparkles','logo-in-qr+wifi']){
   const S={city:o.city,area:o.area,hotel:o,size:part,net:NET,sides:[{lang:'en',set:4,pick:0},{lang:'es',set:0,pick:0}],...(/logo/.test(ex)?{logo,logoAt:ex==='logo+wifi'?'top':'qr'}:{net:''}),...(ex==='qr-sparkles'?{sparks:'qr'}:{})};
   const z=await h({noGL:true,store:{'card.design':JSON.stringify(S)}});if(/wifi/.test(ex))z.type('w-key',KEY);await z.wait(150);z.$('pdf').click();for(let i=0;i<300&&!z.saved.length;i++)await z.wait(25);const f=`out/h-${part}-${name}-${ex}`;fs.writeFileSync(f+'.pdf',z.saved[0][1]._b);cp.execFileSync('pdftoppm',['-r','300','-png','-singlefile',f+'.pdf',f]);
   const url=z.$('try').href,im=await N.loadImage(fs.readFileSync(f+'.png')),d=300/25.4,[w,hh,b,t]=sizes[part],[pw,ph]=pap[part],x=(pw-w)/2,y=(ph-(2*hh+b+t))/2;
   for(const rot of[0,1]){const c=N.createCanvas(w*d|0,hh*d|0),q=c.getContext('2d');if(rot){q.translate(c.width,c.height);q.rotate(Math.PI)}q.drawImage(im,x*d,(y+t+(rot?0:hh))*d,w*d,hh*d,0,0,c.width,c.height);const I=q.getImageData(0,0,c.width,c.height);{fs.writeFileSync(f+'-face'+rot+'.png',c.toBuffer('image/png'));fs.writeFileSync(f+'.txt',url)}}
   T('no errors',!z.errors.length,z.errors);const sm=!!z.$('qrwarn').textContent,over=!!z.$('full').textContent;T('meter and warning agree',sm===over,z.$('qrwarn').textContent+'|'+z.$('full').textContent+z.$('room').textContent);
   console.log(part,name,ex,url.length,'|',z.$('qrsize').textContent,z.$('room').textContent||z.$('full').textContent.split(',')[0]);z.close()}
 }
 T('no errors',!p.errors.length,p.errors.join('|'));console.log(part,ok,'pass',bad,'fail');process.exit()})()
