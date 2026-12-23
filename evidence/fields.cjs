// node fields.cjs <size> <light|dark> <links|bad|typed|wifi|logo|peek>: the designer
const {open,U,F}=require('./lib.cjs'),D=require('./data.cjs');
(async()=>{const[,,size,scheme,part]=process.argv,{p,c,ok,over,still,hit,touch,end}=await open(size,scheme);
const txt=s=>p.$eval(s,e=>e.textContent),link=()=>p.$eval('#try',e=>e.href),q=async()=>new URLSearchParams(new URL(await link()).hash.slice(1)),vis=s=>p.isVisible(s),phone=size!=='desktop';
const sheet=async()=>{let a='';for(let i=0;i<30;i++){await p.waitForTimeout(180);const h=await p.evaluate(()=>{const c=document.getElementById('sheet'),o=document.createElement('canvas');o.width=c.width;o.height=c.height;const x=o.getContext('2d',{willReadFrequently:true});x.drawImage(c,0,0);const H=d=>{let h=5381;for(let i=0;i<d.length;i+=4)h=(h*33^(d[i]<<16|d[i+1]<<8|d[i+2]))>>>0;return h},z={375:[12,100],425:[12,108],525:[14,148]}[c.width];return H(x.getImageData(0,z[0]*5+6,c.width,z[1]*5-12).data)+'/'+H(x.getImageData(0,(z[0]+z[1])*5+6,c.width,z[1]*5-12).data)});if(h===a)return h.split('/');a=h}throw Error('sheet')};
const logo=async n=>{const[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#logofile')]);await fc.setFiles(F(n));await p.waitForSelector('#logomore',{state:'visible'})};
try{await p.goto(U,{waitUntil:'networkidle'});if(['links','bad','typed'].includes(part))await hit('#v-sheet');
if(part==='links'){
 ok('the hotel fields wait for a hotel name',!await vis('#details'));await p.fill('#city','Lisbon');await p.fill('#area','Alfama');await p.fill('#h-hotel',D.full.hotel);ok('a hotel name opens them',await vis('#details'));
 ok('the extra fields are folded',!await vis('#h-hi'));await hit('.extra summary');ok('and open with a tap',await vis('#h-hi'));
 for(const k of Object.keys(D.full).filter(k=>k!=='hotel')){const was=(await q()).get(k);await p.fill('#h-'+k,D.full[k]);const v=(await q()).get(k),want=D.LINKS.includes(k)?D.full[k].slice(8).replace(/^([^/]+)\/$/,'$1'):D.full[k];ok('in the link of the QR: '+k,was===null&&v===want,v)}
 ok('no warning with good links',(await p.$$eval('#details .warn',e=>e.map(x=>x.textContent).join('')))==='');await over('all hotel fields');
 ok('the meter shows the room',/used \d+%/.test(await txt('#room')),await txt('#room'));
}
if(part==='bad'){await p.fill('#h-hotel',D.full.hotel);await p.fill('#h-r1','A tip');for(const k of['web','map','l1'])await p.fill('#h-'+k,D.full[k]);await p.fill('#h-web','http://casaluma.com');await p.evaluate(()=>document.activeElement.blur());ok('http becomes https',(await q()).get('web')==='casaluma.com'&&await txt('#e-web')==='',(await q()).get('web'));
 for(const[k,v,re]of[['web','casaluma',/start with https/],['web','https://user@casaluma.com',/start with https/],['web','javascript:alert(1)',/start with https/],['map','https://casaluma.com/maps',/Google Maps/],['l1','https://x.example.com/'+'a'.repeat(110),/too long/]]){await p.fill('#h-'+k,D.full[k]);await p.fill('#h-'+k,v);ok('no warning while they type: '+k+' '+v.slice(0,20),await txt('#e-'+k)==='');await p.evaluate(()=>document.activeElement.blur());await p.waitForTimeout(400);ok('a bad link gives a warning and stays out: '+k+' '+v.slice(0,30),re.test(await txt('#e-'+k))&&!(await q()).has(k),await txt('#e-'+k));await p.fill('#h-'+k,D.full[k])}
 ok('a good link takes the warning away',await txt('#e-web')===''&&(await q()).get('web')==='casaluma.com');await p.fill('#h-web','casaluma.com');ok('no need to type https',(await q()).get('web')==='casaluma.com'&&await txt('#e-web')==='');
}
if(part==='typed'){await p.fill('#h-hotel',D.full.hotel);await hit('.extra summary');for(const k in D.full)if(k!=='hotel')await p.$eval('#h-'+k,(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},D.full[k]);
 await hit('#sizes-s');await p.waitForTimeout(400);ok('a card too small says so, with the number of letters',/\d+ letters too many/.test(await txt('#full')),await txt('#full'));await over('too long warning');await hit('#sizes-m');
 const saved=await link();await p.reload({waitUntil:'networkidle'});ok('the fields stay after a reload',await link()===saved);await hit('#v-sheet');await hit('.extra summary');
 // What a hotel types: it stays, or the page says so
 const warn=k=>txt('#e-'+k);
 for(const[k,v,want]of[['food','7:00–10:30, terrace'],['more','Spa — ask at the desk'],['desk','reception@casaluma.com'],['desk','Ask Ana (ana.lopez+desk@casa-luma.co.uk), or call'],['desk','WhatsApp +351 912 345 678'],['desk','Room phone: press #9'],['r1','Miradouro da Graça (15 min walk)'],['r2','The "Feira da Ladra" market',"The 'Feira da Ladra' market"],['r3','Pastelaria nº 1'],['rules','No pets. Pool: 25° all year'],['out','11:00 a.m.']]){await p.fill('#h-'+k,v);const w=want??v,l=(await q()).get(k);ok('stays, with no warning: '+v,l===w&&await warn(k)==='',l)
  const n=await c.newPage();await n.goto(await link());const g=await n.evaluate(()=>document.getElementById('msg').textContent+'\n@@'+document.getElementById('facts').textContent);await n.close();ok('and is on the guest page and in the message',g.split('@@'+'')[0].includes(w)&&g.slice(g.lastIndexOf('\n@@')).includes(w))}
 for(const[k,v,left]of[['hi','Welcome! 🌞','Welcome!'],['more','Book at www.casaluma.com today','Book at today'],['r1','casaluma.com',''],['r2','<b>Market</b>','b Market /b'],['rules','No pets*','No pets'],['desk','mail me@evil.com/x now','mail now'],['hotel','Casa 🌞 Luma','Casa Luma']]){await p.fill('#h-'+k,v);const l=(await q()).get(k)??'',w=await warn(k);ok('can not stay, and the hotel sees a warning: '+v,l===left&&w.length>20&&w.includes(left),l+' | '+w)}
 await over('warnings');for(const k of['city','area']){await p.fill('#'+k,'Rome & more');ok('a warning at the '+k+' too',(await warn(k)).includes('Rome more'));await p.fill('#'+k,'Rome');ok('and it goes',await warn(k)==='')}
 await hit('#es');await over('ES, all hotel fields');const same=await p.evaluate(()=>document.documentElement.lang);ok('ES page',same==='es'&&/Usaste el \d+%/.test(await txt('#room')));
 await hit('#reset');await hit('#reset');ok('Start again clears the hotel',await p.$$eval('[id^=h-]',e=>e.every(x=>!x.value))&&!new URL(await link()).hash);
}
if(part==='wifi'){
 await p.fill('#h-hotel','Casa Luma');await p.fill('#city','Lisbon');await hit('#v-sheet');let s=await sheet();const l=await link();
 await p.fill('#w-net',D.wifi.net);let t=await sheet();ok('the network shows on both sides',t[0]!==s[0]&&t[1]!==s[1]);s=t;await p.fill('#w-key',D.wifi.key);t=await sheet();ok('the password shows on both sides',t[0]!==s[0]&&t[1]!==s[1]);
 ok('the Wi-Fi does not change the link of the QR',await link()===l,l);const st=await p.evaluate(()=>JSON.stringify([localStorage,sessionStorage]));ok('the browser does not save the password',!st.includes('S3cret'));
 await over('Wi-Fi');await hit('#v-front');const g=await still();
 await p.fill('#w-key','another one');ok('3D view changes with the password',await still()!==g);await p.fill('#w-key','W'.repeat(63));await p.fill('#w-net','M'.repeat(32));await over('longest Wi-Fi');
 await p.fill('#w-key',D.wifi.key);await p.fill('#w-net',D.wifi.net);await p.reload({waitUntil:'networkidle'});ok('after a reload the network is there, the password is not',await p.inputValue('#w-net')===D.wifi.net&&await p.inputValue('#w-key')==='');
 const pop=async()=>{const[n]=await Promise.all([c.waitForEvent('page'),hit('#try')]);await n.waitForLoadState('networkidle');return n};await p.fill('#w-key',D.wifi.key);const n=await pop();
 const seen=await n.evaluate(()=>[location.href,document.body.innerText,document.documentElement.innerHTML,document.getElementById('msg').textContent].join());ok('"See what your guests see" opens the welcome page',seen.includes('Welcome to Casa Luma'));ok('no Wi-Fi in the guest page, its address or the message',!/CasaLuma_Guest|S3cret/.test(decodeURIComponent(seen.replace(/%(?![0-9a-f]{2})/gi,''))+seen));await n.close();
 await hit('#reset');await hit('#reset');ok('Start again clears the Wi-Fi',await p.inputValue('#w-net')===''&&await p.inputValue('#w-key')==='');
}
if(part==='logo'){
 await p.fill('#h-hotel','Casa Luma');await hit('#v-sheet');let s=await sheet();await logo('logo.svg');let t=await sheet();ok('logo at the top',t[0]!==s[0]&&t[1]!==s[1]&&await vis('#logotop')&&await vis('#sparks-qr'));s=t;
 await hit('#logoats-qr');t=await sheet();ok('logo inside the QR, both sides',t[0]!==s[0]&&t[1]!==s[1]);ok('size, white background and "sparkles inside the QR" go away',!await vis('#logotop')&&!await vis('#sparks-qr'));await over('logo in the QR');
 await hit('#v-front');const g=await still();await hit('#logoats-top');ok('3D view changes with the place of the logo',await still()!==g);await hit('#logoats-qr');
 await logo('white.png');await p.waitForTimeout(700);ok('a very light logo gives a warning',(await txt('#logopale')).length>10,await txt('#logopale'));await logo('logo.png');await p.waitForTimeout(700);ok('a dark logo does not',await txt('#logopale')==='');
 await hit('#logoats-top');await hit('#sparks-qr');await hit('#logoats-qr');ok('with sparkles in the QR first, the logo takes the place',await p.getAttribute('#sparks-title','aria-pressed')==='true');
 const pic=async()=>{await sheet();const u=await p.evaluate(()=>document.getElementById('sheet').toDataURL());return require('sharp')(Buffer.from(u.split(',')[1],'base64')).removeAlpha().raw().toBuffer()};
 await hit('#v-sheet');const b1=await pic();await p.reload({waitUntil:'networkidle'});await hit('#v-sheet');await p.waitForTimeout(1200);const b2=await pic();let far=0;for(let i=0;i<b1.length;i++)far+=Math.abs(b1[i]-b2[i])>96;ok('the logo in the QR stays after a reload',b1.length===b2.length&&!far,far+' dots differ in a way you can see');s=await sheet();
 await hit('#nologo');t=await sheet();ok('Take it off',t[0]!==s[0]&&!await vis('#logomore')&&await vis('#sparks-qr'));
}
if(part==='peek'){
 const st=()=>p.evaluate(()=>{const r=document.querySelector('.stage').getBoundingClientRect(),k=document.getElementById('peek'),q=k.getBoundingClientRect();return{top:r.top,bottom:r.bottom,peek:k.checkVisibility(),x:q.right,y:q.bottom,w:innerWidth,h:innerHeight,s:scrollY}});
 const small=()=>p.evaluate(()=>{const c=document.querySelector('#peek canvas');return c.width+'x'+c.height+c.toDataURL().slice(-3000)+c.toDataURL().length});
 await still();ok('no small copy at the top',!(await st()).peek);await p.evaluate(()=>scrollTo(0,2500));await p.waitForTimeout(500);let a=await st();
 if(phone){ok('the big card scrolls away',a.bottom<=0,JSON.stringify(a));ok('the small copy shows, inside the screen',a.peek&&a.x<=a.w&&a.y<=a.h);const w=await small();await p.fill('#title','Hello');await p.waitForTimeout(900);const w2=await small();ok('the small copy changes with the card',w2!==w);
  await hit('#t-1');await p.waitForTimeout(900);ok('the small copy shows the side that you edit',await small()!==w2);await p.evaluate(()=>scrollTo(0,2500));await p.waitForTimeout(400);
  await hit('#peek');await p.waitForTimeout(1200);a=await st();ok('a tap goes back to the big card',Math.abs(a.top)<2&&!a.peek,JSON.stringify(a));ok('the focus is on the card',await p.evaluate(()=>document.activeElement.id)==='gl');
  await p.evaluate(()=>scrollTo(0,document.body.scrollHeight));await p.waitForTimeout(400);const cov=await p.evaluate(()=>{const k=document.getElementById('peek').getBoundingClientRect();return['reset'].filter(i=>{const r=document.getElementById(i).getBoundingClientRect();return r.right>k.left&&r.left<k.right&&r.bottom>k.top&&r.top<k.bottom})});ok('at the end of the page it covers no button',!cov.length,cov.join());
  await p.focus('#peek');await p.keyboard.press('Enter');await p.waitForTimeout(1200);ok('Enter on it works too',Math.abs((await st()).top)<2);
  // Flat view: the way back goes to the flat card
  await hit('#v-sheet');await p.evaluate(()=>scrollTo(0,2500));await p.waitForTimeout(500);await hit('#peek');await p.waitForTimeout(1200);ok('from the flat view it goes back to the flat card',Math.abs((await st()).top)<2&&await vis('#sheet'))}
 else{ok('on a computer the big card stays, with no small copy',Math.abs(a.top)<1&&a.bottom<=a.h+1&&!a.peek,JSON.stringify(a))}
 await over('after scroll');await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(300);const[r]=await Promise.all([p.waitForNavigation(),hit('.home')]);ok('"Trip page" opens /arrive/',new URL(p.url()).pathname==='/arrive/'&&r.status()===200);
}}catch(e){ok('the script ran to the end',false,e.stack)}
await end()})();
