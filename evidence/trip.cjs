const {chromium,devices}=require('playwright');const fs=require('fs');
const S=__dirname+'/shots/',U='http://localhost:4321/arrive/';
const D={desktop:{viewport:{width:1280,height:800},deviceScaleFactor:2},
 android:{...devices['Pixel 7']},iphone:{...devices['iPhone 14']},narrow:{...devices['Pixel 7'],viewport:{width:320,height:640}}};
delete D.iphone.defaultBrowserType;delete D.android.defaultBrowserType;delete D.narrow.defaultBrowserType;
let fail=0;const rows=[];
(async()=>{const b=await chromium.launch(process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost,127.0.0.1'}}:{});
console.log('Chromium',b.version());
for(const [n,o] of Object.entries(D).filter(([k])=>k===process.argv[2])){
 const c=await b.newContext({...o,locale:'en-US',timezoneId:'UTC',colorScheme:process.argv[3]});
 await c.grantPermissions(['clipboard-read','clipboard-write'],{origin:'http://localhost:4321'});
 const p=await c.newPage(),errs=[],bad=[],nav=[];
 p.on('console',m=>['error','warning'].includes(m.type())&&errs.push(m.text()));p.on('pageerror',e=>errs.push(String(e)));
 p.on('requestfailed',r=>bad.push(r.url()+' '+r.failure()?.errorText));p.on('response',r=>r.status()>=400&&bad.push(r.status()+' '+r.url()));
 const ok=(k,v,x='')=>{if(!v)fail++;rows.push([n,k,v,x]);console.log(v?'PASS':'FAIL',n,k,x)};
 const msg=()=>p.$eval('#msg',e=>e.textContent),txt=s=>p.$eval(s,e=>e.textContent);
 const over=async k=>{const r=await p.evaluate(()=>{const w=document.documentElement.clientWidth,out=[];
   for(const e of document.querySelectorAll('body *')){if(e.closest('svg')&&e.tagName!=='svg')continue;const q=e.getBoundingClientRect();if(!q.width)continue;
    if(q.right>w+.5||q.left<-.5)out.push(e.tagName+'#'+e.id+' '+q.left+'..'+q.right);
    if(e.tagName!=='svg'&&e.tagName!=='INPUT'&&e.scrollWidth>e.clientWidth+1&&e.clientWidth)out.push('inner '+e.tagName+'#'+e.id)}
   scrollTo(500,scrollY);const sx=scrollX;scrollTo(0,scrollY);return{w,sw:document.documentElement.scrollWidth,iw:innerWidth,sx,out}});
   ok('no sideways overflow: '+k,r.sw<=r.w&&r.sx===0&&!r.out.length,JSON.stringify(r))};
 const shot=async(k,sel,block='start')=>{if(n==='iphone'||n==='narrow')return;await p.evaluate(()=>document.activeElement?.blur());
   if(sel)await p.$eval(sel,(e,b)=>e.scrollIntoView({block:b}),block);else await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(150);await p.screenshot({path:S+n+'-'+k+'.png'})};
 const links=async k=>{const m=await msg();for(const [id,host,pkg] of [['chatgpt','https://chatgpt.com/?q=','com.openai.chatgpt'],['claude','https://claude.ai/new?q=','com.anthropic.claude']]){
   const h=await p.getAttribute('#'+id,'href');let url=h,good=true;
   if(/Android/.test(o.userAgent||'')){good=h.startsWith('intent://')&&h.includes(';package='+pkg+';');url=decodeURIComponent(h.match(/S\.browser_fallback_url=([^;]*);end$/)[1]);
     good=good&&h.slice(9).split('#Intent')[0]===url.slice(8)}
   ok(`${id} link = whole message: ${k}`,good&&url.startsWith(host)&&new URL(url).searchParams.get('q')===m,m.length+' chars')}};
 const copy=async(sel,k)=>{await p.evaluate(()=>navigator.clipboard.writeText('SENTINEL'));await p.click(sel);await p.waitForFunction(()=>document.getElementById('said').textContent);
   const got=await p.evaluate(()=>navigator.clipboard.readText()),m=await msg();ok(`${k} copies whole message`,got===m,got.length+'/'+m.length)};

 const r=await p.goto(U,{waitUntil:'networkidle'});ok('loads 200',r.status()===200);
 const fonts=await p.evaluate(async()=>{await document.fonts.ready;return [...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family)});ok('web fonts loaded',fonts.length>0,[...new Set(fonts)].join());
 ok('starts with no city',await txt('#title')==='Let’s plan your trip');await over('start');await shot('01-start');
 const m0=await msg();ok('empty dates: asks to find both',m0.includes('Find my travel dates in my email and calendar'));await shot('02-dates-empty','.place');
 await p.fill('#city','Kyoto');await p.fill('#area','Gion');
 ok('city changes title',await txt('#title')==='Let’s plan your trip to Kyoto'&&await p.title()==='Let’s plan your trip to Kyoto');
 ok('city and area change message',(await msg()).includes('City: Kyoto. My stay is near: Gion.'));await shot('03-city');await over('city');
 await p.fill('#from','2027-04-05');ok('one date: finds the other',(await msg()).includes('I arrive on 5 April 2027. Find my departure date'));
 await p.fill('#to','2027-04-09');ok('two dates in message',(await msg()).includes('I arrive on 5 April 2027 and leave on 9 April 2027.'));await shot('04-dates-filled','.place');await links('all topics, two dates');
 await p.fill('#from','2027-04-09');await p.fill('#to','2027-04-05');
 const w=await txt('#wrong'),ms=await msg();ok('swapped: warns, drops departure',w.startsWith('It looks like you leave before you arrive')&&ms.includes('I arrive on 9 April 2027. Find my departure')&&!ms.includes('5 April 2027'));await over('swapped');await shot('05-dates-swapped','.place');
 await p.fill('#from','2027-04-05');await p.fill('#to','2027-04-09');ok('fixed: warning goes',await txt('#wrong')==='');
 const full=await msg();ok('7 topics at start',(full.match(/^\d\. /gm)||[]).length===7);
 const tap=async i=>{const q=p.locator('#qs button').nth(i);o.hasTouch?await q.tap():await q.click()};
 await tap(2);await tap(4);const m5=await msg();
 ok('untick 2 topics',(m5.match(/^\d\. /gm)||[]).length===5&&!m5.includes('Shops:')&&!m5.includes('Eat:')&&await txt('#count')==='You have 5 topics in your message.');
 await shot('06-topics','#qs','center');await over('topics');await links('5 topics');
 for(const i of [0,1,3,5,6])await tap(i);ok('last topic stays',await txt('#count')==='Keep at least one, so your AI has something to answer.'&&(await msg()).includes('Departure:'));
 for(const i of [0,1,2,3,4,5])await tap(i);ok('all topics back',await msg()===full);
 // scroll with a real wheel / touch gesture
 const box=p.locator('#msg');await p.$eval('#msg',e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(100);
 const st=()=>p.$eval('#msg',e=>({top:e.scrollTop,h:e.clientHeight,sh:e.scrollHeight,fade:getComputedStyle(document.getElementById('box'),'::after').display,page:scrollY}));
 const a=await st();await shot('07-message-top','#step2');await p.$eval('#msg',e=>e.scrollIntoView({block:'center'}));const a2=await st();
 const bb=await box.boundingBox(),x=bb.x+bb.width/2,y=bb.y+bb.height/2;
 if(o.hasTouch){const cdp=await c.newCDPSession(p);const t=(type,q)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:q});await t('touchStart',[{x,y:y+55}]);for(let i=1;i<=12;i++){await t('touchMove',[{x,y:y+55-i*10}]);await p.waitForTimeout(16)}await t('touchEnd',[])}else{await p.mouse.move(x,y);await p.mouse.wheel(0,120)}
 await p.waitForTimeout(700);const mid=await st();
 ok((o.hasTouch?'touch swipe':'wheel')+' scrolls the box, not the page',a.sh>a.h&&mid.top>20&&mid.page===a2.page&&a.fade!=='none',JSON.stringify({a2,mid}));
 await p.$eval('#msg',e=>e.scrollTop=e.scrollHeight);await p.waitForTimeout(200);ok('fade goes at the end',(await st()).fade==='none');await shot('08-message-end','#step2');
 await copy('#copy','Copy button');await shot('09-copied','.apps','center');
 // AI buttons: stop the navigation, keep the address. Android intent links cannot open here: click with default prevented.
 await p.evaluate(()=>{window.nav=[];document.addEventListener('click',e=>{const l=e.target.closest('a.app');if(l){window.nav.push(l.href);e.preventDefault()}})});
 for(const id of ['chatgpt','claude','gemini']){await p.evaluate(()=>document.getElementById('said').textContent='');await copy('#'+id,id+' button')}
 console.log('INFO',n,'Share button visible:',await p.isVisible('#share'));
 await p.click('#es');const es=await msg();ok('ES: page and message',await txt('#title')==='Preparemos tu viaje a Kyoto'&&es.startsWith('Eres mi concierge de viaje. Ciudad: Kyoto.')&&es.includes('Llego el 5 de abril de 2027 y me voy el 9 de abril de 2027.')&&await p.getAttribute('html','lang')==='es');
 await shot('10-es');await over('ES');await links('ES');await shot('11-es-message','#step2');await copy('#copy','ES Copy button');
 await p.reload({waitUntil:'networkidle'});ok('ES, city and dates stay after reload',await msg()===es);
 await p.click('#en');ok('back to EN',await msg()===full);
 await p.fill('#city','Llanfairpwllgwyngyllgogerychwyrndrobwlll');await over('40-letter city');
 await p.fill('#city','Kyoto');
 if(n==='desktop'||n==='android'){await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:S+n+'-00-full.png',fullPage:true})}
 if(!/Android/.test(o.userAgent||''))for(const [id,host] of [['chatgpt','chatgpt.com'],['claude','claude.ai'],['gemini','gemini.google.com']]){
  const q=await c.newPage();let hit='';await q.route(u=>u.hostname===host,x=>{hit||=x.request().url();return x.fulfill({status:200,contentType:'text/html',body:'stopped by the test'})});
  await q.goto(U+'#city=Kyoto&area=Gion');const m=await q.$eval('#msg',e=>e.textContent);await q.click('#'+id);await q.waitForURL(u=>u.hostname===host);
  ok(id+' real click opens the right address',id==='gemini'?hit==='https://gemini.google.com/app':new URL(hit).searchParams.get('q')===m,hit.slice(0,60));await q.close()}
 ok('no console errors or warnings',!errs.length,errs.join('|'));ok('no failed requests',!bad.length,bad.join('|'));
 await c.close()}
console.log('TOTAL',process.argv[2]+'-'+process.argv[3],rows.length,'FAIL',fail);await b.close()})().catch(e=>{console.error(e);process.exit(1)});
