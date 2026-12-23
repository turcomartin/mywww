// npm i jsqr sharp, and pdftoppm. Then: node check.cjs <desktop|android|iphone|narrow> <light|dark> <turn|keys|sheet|logo|words>: the page, the 3D card, the keyboard, each control, both languages
const {open,U,F}=require('./lib.cjs');
(async()=>{const{p,c,ok,over,still,top,alike,hit,touch,tag,end,size,scheme}=await open(process.argv[2],process.argv[3]);
const pressed=()=>p.$$eval('.turn [aria-pressed=true]',e=>e.map(x=>x.id).join());
const txt=s=>p.$eval(s,e=>e.textContent),val=s=>p.$eval(s,e=>e.value);
const part=process.argv[4];
try{
const r=await p.goto(U,{waitUntil:'networkidle'});ok('loads 200',r.status()===200);
const fonts=await p.evaluate(async()=>{await document.fonts.ready;return[...new Set([...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family))].join()});ok('web fonts load',/Federo/.test(fonts)&&/Figtree/.test(fonts)&&/Caslon/.test(fonts),fonts);
const bg=await p.evaluate(()=>getComputedStyle(document.body).backgroundColor);ok('light or dark colors',bg===(scheme==='dark'?'rgb(28, 10, 23)':'rgb(255, 250, 245)'),bg);
const front=await still(),first=await top();await over('start');
if(part==='turn'){
// Turn
await hit('#v-side');const side=await still();ok('Side turns the card',side!==front&&await pressed()==='v-side');
await hit('#v-back');const back=await still();ok('Back turns the card',back!==side&&back!==front&&await pressed()==='v-back');
await hit('#v-front');ok('Front comes back to the same picture',alike(await top(),first));
const box=await p.locator('#gl').boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2,cdp=await c.newCDPSession(p);
const swipe=async(dx,dy)=>{const T=(type,q)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:q});await T('touchStart',[{x,y}]);for(let i=1;i<=12;i++){await T('touchMove',[{x:x+dx*i/12,y:y+dy*i/12}]);await p.waitForTimeout(16)}await T('touchEnd',[])};
const page0=await p.evaluate(()=>scrollY);
if(touch)await swipe(110,0);else{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+200,y+30,{steps:12});await p.mouse.up()}
const dragged=await still();ok((touch?'finger':'mouse')+' drag turns the card, the page does not move',dragged!==front&&await pressed()===''&&await p.evaluate(()=>scrollY)===page0);
if(!touch){await p.mouse.move(x-100,y-40,{steps:5});ok('the card stops when the button is up',await still()===dragged);await p.mouse.move(5,5)}
if(touch){await swipe(0,-90);await p.waitForTimeout(700);const s=await p.evaluate(()=>scrollY);ok('a finger swipe up on the card scrolls the page',s>page0+20,s);await p.evaluate(()=>scrollTo(0,0))}
// Fold
await hit('#v-front');await still();const fold={};
for(const v of[0,50,100]){await p.$eval('#fold',(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v);fold[v]=await still()}
const cut=[];for(const v of[0,20,30,40,50,60,80,100]){await p.$eval('#fold',(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v);await p.waitForTimeout(700);
 const{data,info:{width:W,height:H}}=await require('sharp')(await p.locator('#gl').screenshot()).removeAlpha().raw().toBuffer({resolveWithObject:true});let n=0;for(let x=0;x<W;x++){const i=((H-6)*W+x)*3;n+=data[i]-data[i+1]>50}if(n)cut.push(v+'%')}
ok('the whole card shows at every fold',!cut.length,'cut at the bottom at fold '+cut);
await p.$eval('#fold',e=>e.scrollIntoView({block:'center'}));const f=await p.locator('#fold').boundingBox();
if(touch)await p.touchscreen.tap(f.x+f.width*.3,f.y+f.height/2);else{await p.mouse.move(f.x+f.width-8,f.y+f.height/2);await p.mouse.down();await p.mouse.move(f.x+f.width*.3,f.y+f.height/2,{steps:8});await p.mouse.up()}
const fv=+await val('#fold');ok((touch?'tap':'mouse drag')+' on the slider folds the card',fv>20&&fv<40&&await still()!==front,fv);
const st=await p.evaluate(()=>{scrollTo(0,1500);return new Promise(r=>setTimeout(()=>r([scrollY,document.querySelector('.view').getBoundingClientRect().top,document.querySelector('.view').getBoundingClientRect().bottom,innerHeight]),200))});
ok(touch?'the card scrolls away on a phone':'the card stays in view while you scroll',st[0]>1000&&(touch?st[2]<0:Math.abs(st[1])<1&&st[2]<=st[3]),st.join());await p.evaluate(()=>scrollTo(0,0));
await hit('#v-sheet');ok('Flat shows the sheet',await p.isVisible('#sheet')&&!await p.isVisible('#gl')&&await pressed()==='v-sheet');
}
if(part==='keys'){
// Keyboard only
await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0)});await hit('#v-front');await still();
await p.focus('#gl');const pic=async()=>{await still();return require('sharp')(await p.locator('#gl').screenshot()).removeAlpha().raw().toBuffer()},far=(a,b)=>{let n=0;for(let i=0;i<a.length;i++)n+=Math.abs(a[i]-b[i])>24;return n/a.length*100},ks=[];await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowRight');const k0=await pic();for(const k of['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']){await p.keyboard.press(k);ks.push(far(k0,await pic()))}
ok('arrow keys turn the card, and back',ks[0]>1&&ks[1]<.1&&ks[2]>1&&ks[3]<.1,'% of the picture that differs: '+ks.map(v=>v.toFixed(2)));
await p.focus('#v-back');await p.keyboard.press('Enter');ok('Enter on Back',await pressed()==='v-back');await p.focus('#v-front');await p.keyboard.press('Space');ok('Space on Front',await pressed()==='v-front');
await p.focus('#fold');await p.keyboard.press('Home');const h0=await val('#fold');await p.keyboard.press('End');ok('Home and End move the fold slider',h0==='0'&&await val('#fold')==='100');
await p.reload({waitUntil:'networkidle'});await still();const seen=[],hidden=[];
for(let i=0;i<110;i++){await p.keyboard.press('Tab');await p.waitForTimeout(30);const q=await p.evaluate(()=>{const e=document.activeElement;if(!e||e===document.body)return null;const v=e.type==='file'?e.parentElement:e,r=v.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,Math.min(innerHeight-1,r.top+r.height/2)),s=getComputedStyle(v);
  return{id:e.id||e.tagName+' '+e.textContent.slice(0,20),ok:r.top>=-1&&r.top<innerHeight&&!!t&&(v.contains(t)||t.contains(v)),ring:s.outlineStyle!=='none'}});if(!q||seen.includes(q.id))break;seen.push(q.id);if(!q.ok||!q.ring)hidden.push(q)}
const all=await p.$$eval('button,input,textarea,canvas[tabindex]',e=>e.filter(x=>x.checkVisibility()).map(x=>x.id));
ok('Tab reaches every control, each in view with a focus ring',!hidden.length&&all.every(i=>seen.includes(i)),seen.length+' of '+all.length+' '+JSON.stringify(hidden)+' missing '+all.filter(i=>!seen.includes(i)));
await p.focus('#themes-night');await p.keyboard.press('Enter');ok('the focus stays on the color after Enter',await p.evaluate(()=>document.activeElement.id)==='themes-night');await p.click('#themes-dusk');
await p.evaluate(()=>scrollTo(0,0));
}
// Each control, in the flat view: which side of the paper changes?
await hit('#v-sheet');
const sheet=async()=>{let a='';for(let i=0;i<30;i++){await p.waitForTimeout(180);const h=await p.evaluate(()=>{const c=document.getElementById('sheet'),o=document.createElement('canvas');o.width=c.width;o.height=c.height;const x=o.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0);const H=x=>{let h=5381;for(let i=0;i<x.length;i+=4)h=(h*33^(x[i]<<16|x[i+1]<<8|x[i+2]))>>>0;return h};const z={s:[12,100,75],m:[12,108,85],l:[14,148,105]},s=Object.values(z).find(q=>q[2]*5===c.width);
  return{w:c.width,h:c.height,back:H(x.getImageData(0,s[0]*5+6,c.width,s[1]*5-12).data),front:H(x.getImageData(0,(s[0]+s[1])*5+6,c.width,s[1]*5-12).data)}});if(JSON.stringify(h)===JSON.stringify(a))return h;a=h}throw Error('sheet')};
let now=await sheet();
const step=async(k,act,want)=>{const was=now;await act();now=await sheet();const fr=now.front!==was.front,ba=now.back!==was.back;ok(k,fr===want.includes('f')&&ba===want.includes('b'),`front ${fr?'changes':'same'}, back ${ba?'changes':'same'}`)};
if(part==='sheet'){
await step('a title of your own (front)',()=>p.fill('#title','Hello from the test'),'f');
await step('a line of your own (front)',()=>p.fill('#line','One short line.'),'f');
await step('a legend of your own (front)',()=>p.fill('#legend','My own legend'),'f');
await step('pick a legend',()=>hit('#legends-1'),'f');await step('no legend',()=>hit('#legends--1'),'f');
await step('pick a ready text',()=>hit('#presets-2'),'f');await step('the language of the front',()=>hit('#s-es'),'f');
await hit('#t-1');await hit('#v-sheet');now=await sheet();
await step('a title of your own (back)',()=>p.fill('#title','El dorso'),'b');await step('a legend (back)',()=>hit('#legends-2'),'b');
await step('the same on both sides',()=>p.click('#same'),'b');ok('the side tabs go away',!await p.isVisible('#tabs'));await p.click('#same');now=await sheet();
await step('a city',()=>p.fill('#city','Rome'),'fb');await step('an area',()=>p.fill('#area','Trastevere'),'fb');
for(const t of['night','sea','paper'])await step('colors: '+t,()=>hit('#themes-'+t),'fb');
await hit('#themes-own');now=await sheet();const col=(s,v)=>p.$eval(s,(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},v);
await step('your own background',()=>col('#own-a','#ffd400'),'fb');ok('hard to read colors give a warning',(await txt('#pale')).length>10);await step('your own text color',()=>col('#own-ink','#1a1015'),'fb');ok('the warning goes',await txt('#pale')==='');
for(const t of['modern','classic'])await step('lettering: '+t,()=>hit('#fonts-'+t),'fb');
await step('sparkles inside the QR',()=>hit('#sparks-qr'),'fb');await step('no sparkles',()=>hit('#sparks-off'),'fb');await step('sparkles by the title',()=>hit('#sparks-title'),'fb');
await step('no skyline',()=>p.click('#sky'),'fb');await p.click('#sky');now=await sheet();
for(const[t,w,h,paper]of[['s',375,1310,'a4,letter,a3,tabloid'],['l',525,1910,'a4,letter,a3,tabloid'],['m',425,1410,'a4,letter,a3,tabloid']]){await hit('#sizes-'+t);now=await sheet();const pp=await p.$$eval('#papers button',e=>e.map(x=>x.id.slice(7)).join());ok('size '+t+': sheet and papers',now.w===w&&now.h===h&&pp===paper,now.w+'x'+now.h+' '+pp)}
}
// Logo, with the real file picker
const logo=async n=>{const[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#logofile')]);await fc.setFiles(F(n))};
if(part==='logo'){
await p.fill('#city','Rome');await hit('#themes-own');await hit('#t-1');await hit('#v-sheet');now=await sheet();
for(const n of['logo.svg','logo.png','logo.jpg','logo.webp']){await step('logo in: '+n,()=>logo(n),'fb');ok('its controls show',await p.isVisible('#logomore')&&await p.isVisible('#nologo'));if(n!=='logo.webp'){await step('logo out',()=>hit('#nologo'),'fb')}}
await logo('bad.png');await p.waitForTimeout(300);ok('a bad logo file gives a message, the logo stays',(await txt('#logobad')).length>10&&(await sheet()).front===now.front);await over('bad logo message, own colors');
await step('logo size',()=>p.$eval('#logosize',e=>{e.value=18;e.dispatchEvent(new Event('input',{bubbles:true}))}),'fb');await step('logo on white',()=>p.click('#plate'),'fb');
await step('words with a logo (back)',()=>p.fill('#title','Con logo'),'b');await step('colors with a logo',()=>hit('#themes-sea'),'fb');await step('sparkles with a logo',()=>hit('#sparks-qr'),'fb');await step('legend with a logo (back)',()=>hit('#legends-1'),'b');
await hit('#sizes-l');ok('size with a logo',(await sheet()).w===525);now=await sheet();
const saved=now;await p.reload({waitUntil:'networkidle'});await hit('#v-sheet');now=await sheet();ok('all choices stay after a reload',JSON.stringify(now)===JSON.stringify(saved));
// The same kind of change reaches the 3D view
await hit('#v-front');let g=await still();const see=async(k,act)=>{await act();const h=await still();ok('3D view changes: '+k,h!==g);g=h};
await see('title',()=>p.fill('#title','Ciao!'));await see('colors',()=>hit('#themes-night'));await see('sparkles',()=>hit('#sparks-title'));await see('legend',()=>hit('#legends-2'));await see('size',()=>hit('#sizes-s'));await see('logo out',()=>hit('#nologo'));await see('table',()=>hit('#tables-wood'));
}
if(part==='words'){await hit('#v-front');await still();
// Typing in the middle of the words
await p.fill('#title','abcd');await p.focus('#title');await p.keyboard.press('Home');await p.keyboard.press('ArrowRight');await p.keyboard.type('XY');ok('typing in the middle of a title',await val('#title')==='aXYbcd',await val('#title'));
await p.fill('#line','one two');await p.focus('#line');await p.$eval('#line',e=>e.setSelectionRange(3,3));await p.keyboard.press('Enter');await p.keyboard.type('x');ok('Enter in the middle of the line keeps the cursor there',await val('#line')==='one x two',JSON.stringify(await val('#line')));
// Languages
await hit('#reset');await hit('#reset');ok('Start again: back to the first card',alike(await top(),first)&&await val('#title')==='Let’s plan your trip');
const w=await p.$$eval('[data-t]',e=>e.map(x=>x.textContent));await hit('#es');await p.waitForTimeout(200);
const s=await p.$$eval('[data-t]',e=>e.map(x=>x.textContent)),same=w.filter((v,i)=>v===s[i]&&v);ok('ES: every text of the page changes',await p.getAttribute('html','lang')==='es'&&await p.title()==='Haz tu tarjeta de mesa'&&!same.length&&!s.includes(''),'same: '+same);
await over('ES');await hit('#s-es');ok('ES words on the front',await val('#title')==='Preparemos tu viaje');
await hit('#themes-own');await p.click('#own-a',{trial:true});await logo('logo.svg');await still();await over('ES, all controls open');
await p.reload({waitUntil:'networkidle'});ok('ES stays after a reload',await p.getAttribute('html','lang')==='es'&&await txt('h1')==='Haz tu tarjeta de mesa');
await hit('#en');ok('back to EN',await txt('h1')==='Make your table card');
await p.fill('#city','Llanfairpwllgwyngyllgogerychwyrndrobwlll');await p.fill('#title','W'.repeat(60));await p.fill('#line','Donaudampfschifffahrt'.repeat(6));await p.fill('#legend','Legend'.repeat(15));await still();await over('very long words');
}}catch(e){ok('the script ran to the end',false,e.stack)}
await end()})();
