// Logo inside the QR, and the small copy of the card.
const h=require('./h.js'),fs=require('fs'),N=require('@napi-rs/canvas');let ok=0,bad=0;const T=(n,c,x='')=>{c?ok++:bad++;if(!c)console.log('FAIL',n,x)};
const png=(w,hh,col)=>{const c=N.createCanvas(w,hh),g=c.getContext('2d');g.fillStyle=col;g.beginPath();g.roundRect(0,0,w,hh,hh/5);g.fill();return'data:image/png;base64,'+c.toBuffer('image/png').toString('base64')};
(async()=>{const p=await h({noGL:true,store:{'card.design':JSON.stringify({city:'Rome',logo:png(300,300,'#0c3341'),sparks:'qr'})}}),{$}=p,st=()=>JSON.parse(p.w.localStorage.getItem('card.design')),txt=i=>$(i).textContent;
T('logo comes before the place',p.w.document.querySelector('.controls').innerHTML.indexOf('id="logofile"')<p.w.document.querySelector('.controls').innerHTML.indexOf('id="h-hotel"'));
T('starts at the top',$('logoats-top').getAttribute('aria-pressed')==='true'&&!$('logotop').hidden&&!!$('sparks-qr'));
$('logoats-qr').click();await p.wait(150);T('goes inside the QR',st().logoAt==='qr'&&$('logotop').hidden);T('sparkles leave the QR',!$('sparks-qr')&&$('sparks-title').getAttribute('aria-pressed')==='true');T('dark logo: no warning',txt('logopale')==='');
$('nologo').click();await p.wait(150);T('no logo: sparkles are back in the QR',$('sparks-qr').getAttribute('aria-pressed')==='true');
T('small copy is drawn',$('peek').firstElementChild.width>150);T('small copy waits',$('peek').hidden);let went=0;p.w.document.querySelector('.stage').scrollIntoView=()=>went++;$('peek').click();T('small copy takes you back',went===1);
T('back to the trip page',p.w.document.querySelector('.home').getAttribute('href')==='/arrive/'&&txt('peek')==='');
for(const[n,s,want]of[['white',png(400,200,'#ffffff'),true],['yellow',png(400,200,'#ffc62e'),false]]){const q=await h({noGL:true,store:{'card.design':JSON.stringify({logo:s,logoAt:'qr'})}});await q.wait(100);T(n+' logo warning',(q.$('logopale').textContent!=='')===want);T('no errors',!q.errors.length,q.errors[0]);q.close()}
T('no errors',!p.errors.length,p.errors.join('|'));
for(const[n,w,hh]of[['wide',900,200],['tall',200,700],['square',300,300]]){const q=await h({noGL:true,store:{'card.design':JSON.stringify({city:'Rome',logo:png(w,hh,'#8a2a45'),logoAt:'qr',size:'l',paper:'a3'})}});q.$('pngface').click();for(let i=0;i<200&&!q.saved.length;i++)await q.wait(25);fs.writeFileSync(`out/k-${n}-face0.png`,q.saved[0][1]._b);fs.writeFileSync(`out/k-${n}-face1.png`,q.saved[0][1]._b);fs.writeFileSync(`out/k-${n}.txt`,q.$('try').href);q.close()}
console.log(ok,'pass',bad,'fail');process.exit()})()
