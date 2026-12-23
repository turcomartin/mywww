process.env.CLOSED=1;
// node shots.cjs <desktop|android> <light|dark>: the screenshots of both pages
const {open,U,F}=require('./lib.cjs'),D=require('./data.cjs');
(async()=>{const{p,still,hit,tag,b,size}=await open(process.argv[2],process.argv[3],[],2),big=size==='desktop';
const shot=async(k,sel,off=20)=>{await p.evaluate(()=>document.activeElement?.blur());if(!sel)await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(1500);if(sel)await p.evaluate(([s,o])=>scrollTo(0,document.querySelector(s).getBoundingClientRect().top+scrollY-o),[sel,off]);await p.waitForTimeout(big?2500:900);await p.screenshot({path:`${__dirname}/shots6/${k}-${tag}.png`});console.log(tag,k)};
const set=o=>p.evaluate(o=>{for(const[k,v]of Object.entries(o)){const e=document.getElementById(k);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}},o);
await p.goto(U,{waitUntil:'networkidle'});await still();
await shot('e1-start');await p.fill('#h-hotel','Casa Luma');await p.fill('#city','Lisbon');await still();await shot('e2-name-and-city','#h-hotel',big?60:120);
await shot('e3-optional-parts','#extras',20);
await p.evaluate(()=>{navigator.canShare=()=>innerWidth<600;navigator.share=async()=>{}});await hit('#jump');await p.waitForTimeout(1200);await Promise.all([p.waitForEvent('download'),hit('#pdf')]);await p.waitForFunction(()=>/card-/.test(document.getElementById('said').textContent));await shot('e4-after-save','section.save',20);
await p.$$eval('details',e=>e.forEach(d=>d.open=false));await hit('#details summary');await p.fill('#h-web','casaluma');await hit('#details summary');await hit('#f-wifi summary');await p.fill('#w-net','CasaLuma');await hit('#f-wifi summary');await p.waitForTimeout(500);await shot('e5-the-list','section.save',20);
await hit('#fixes button');await p.waitForTimeout(1200);await shot('e6-after-a-tap-on-the-list','#h-web',big?350:350);
await set({web:'','h-web':'',...{}}).catch(()=>{});await p.fill('#h-web','');const jp='朝食は七時から十時半まで庭の部屋でどうぞ、皆様のお越しをお待ちしております。'.repeat(3);await set(Object.fromEntries(['food','out','desk','r1','r2','r3','more','about','quiet','rules'].map(k=>['h-'+k,jp.slice(0,30)])));await p.$$eval('details',e=>e.forEach(d=>d.open=false));await p.waitForTimeout(700);await hit('#pdf');await p.waitForTimeout(400);await shot('e7-no-file','section.save',20);
await p.evaluate(()=>localStorage.clear());await p.goto('about:blank');await p.goto(U,{waitUntil:'networkidle'});await hit('#es');await p.fill('#h-hotel','Casa Luma');await p.fill('#city','Lisboa');await still();await hit('#f-look summary');await hit('#papers-a3');await shot('e8-spanish-look','#f-look',60);
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
