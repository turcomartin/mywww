// node shots.cjs <desktop|android> <light|dark>: the screenshots of both pages
const {open,U,F}=require('./lib.cjs'),D=require('./data.cjs');
(async()=>{const{p,still,hit,tag,b,size}=await open(process.argv[2],process.argv[3],[],2),big=size==='desktop';
const shot=async(k,sel,off=20)=>{await p.evaluate(()=>document.activeElement?.blur());if(!sel)await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(1500);if(sel)await p.evaluate(([s,o])=>scrollTo(0,document.querySelector(s).getBoundingClientRect().top+scrollY-o),[sel,off]);await p.waitForTimeout(big?2500:900);await p.screenshot({path:`${__dirname}/shots/${k}-${tag}.png`});console.log(tag,k)};
const set=o=>p.evaluate(o=>{for(const[k,v]of Object.entries(o)){const e=document.getElementById(k);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}},o);
await p.goto(U,{waitUntil:'networkidle'});await still();
await shot('c1-order','#h-hotel',big?120:330);await p.fill('#h-hotel','Casa Luma');await hit('.extra summary');await shot('c2-example-text','#h-food',60);
await hit('#themes-night');await p.setInputFiles('#logofile',F('logo.svg'));await p.waitForSelector('#logomore',{state:'visible'});await p.waitForTimeout(1500);await shot('c3-logo-warning','section:has(#logofile)');await hit('#themes-dusk');await hit('#logoats-qr');
await set({city:'Lisbon',area:'Alfama',...Object.fromEntries(Object.entries(D.full).map(([k,v])=>['h-'+k,v]))});await shot('c4-fields-and-logo-in-qr','#h-food',60);
const jp='朝食は七時から十時半まで庭の部屋でどうぞ、皆様のお越しをお待ちしております。'.repeat(3);await set(Object.fromEntries(['food','out','desk','r1','r2','r3','more','about','quiet','rules'].map(k=>['h-'+k,jp.slice(0,28)])));await p.waitForTimeout(800);await hit('#pdf');await shot('c5-too-much-text','section:has(#pdf)',big?400:300);
const G='http://localhost:4321/arrive/';const h=new URLSearchParams({...D.place,...D.full});await p.goto(G+'#'+h,{waitUntil:'networkidle'});await shot('g1-hotel');await hit('#es');await shot('g2-hotel-es');await hit('#en');await shot('g4-topics','#qs',150);await hit('#by');await shot('g5-details','#hotel');
await p.evaluate(()=>{document.addEventListener('click',e=>{if(e.target.closest('a.app'))e.preventDefault()});scrollTo(0,0)});await hit('#chatgpt');await p.waitForTimeout(300);await shot('g6-after-the-tap','#go');
await p.goto('about:blank');await p.goto(G,{waitUntil:'networkidle'});await shot('g3-trip');
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
