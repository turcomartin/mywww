// node shots.cjs <desktop|android> <light|dark>: the screenshots
const {open,U,F}=require('./lib.cjs');
(async()=>{const{p,still,hit,tag,b,size}=await open(process.argv[2],process.argv[3],[],2);
const go=sel=>p.evaluate(s=>{document.activeElement?.blur();const e=s&&document.querySelector(s);scrollTo(0,e?e.getBoundingClientRect().top+scrollY-(innerWidth<900?document.querySelector('.stage').offsetHeight:0)-20:0)},sel);
const shot=async(k,sel)=>{await p.mouse.move(2,2);await still(await p.isVisible('#gl')?'#gl':'#sheet');await go(sel);await p.waitForTimeout(300);await p.screenshot({path:`${__dirname}/shots/${k}-${tag}.png`});console.log(tag,k)};
await p.goto(U,{waitUntil:'networkidle'});await still();await shot('01-start');
await hit('#v-side');await shot('02-side');await hit('#v-back');await shot('03-back');
await hit('#v-front');await still();await p.$eval('#fold',e=>{e.value=50;e.dispatchEvent(new Event('input',{bubbles:true}))});await shot('04-half-fold','#see');
await hit('#v-sheet');await shot('05-flat');await hit('#v-front');
await p.fill('#city','Rome');await p.fill('#area','Trastevere');await p.fill('#title','Ciao, Rome!');await p.fill('#line','Scan me before your first coffee.');await hit('#legends-2');await shot('06-words','#title');
await hit('#themes-sea');await hit('#sparks-qr');await p.setInputFiles('#logofile',F('logo.svg'));await p.waitForSelector('#logomore',{state:'visible'});await shot('07-logo','section:has(#logofile)');
await hit('#themes-night');await hit('#sizes-l');await hit('#tables-wood');await hit('#fonts-classic');await shot('08-night-large','section:has(#themes)');
await hit('#themes-dusk');await still();await Promise.all([p.waitForEvent('download'),hit('#pdf')]);await p.waitForFunction(()=>/Done/.test(document.getElementById('said').textContent));await shot('09-saved','section.save');
await hit('#reset');await hit('#es');await hit('#s-es');await shot('10-es');await shot('11-es-words','section:has(#title)');
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
