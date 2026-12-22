// node shots.cjs <desktop|android> <light|dark>: the screenshots of both pages
const {open,U,F}=require('./lib.cjs'),D=require('./data.cjs');
(async()=>{const{p,still,hit,tag,b,size}=await open(process.argv[2],process.argv[3],[],2),big=size==='desktop';
const shot=async(k,sel,off=20)=>{await p.evaluate(()=>document.activeElement?.blur());if(!sel)await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(1500);if(sel)await p.evaluate(([s,o])=>scrollTo(0,document.querySelector(s).getBoundingClientRect().top+scrollY-o),[sel,off]);await p.waitForTimeout(big?2500:900);await p.screenshot({path:`${__dirname}/shots/${k}-${tag}.png`});console.log(tag,k)};
const set=o=>p.evaluate(o=>{for(const[k,v]of Object.entries(o)){const e=document.getElementById(k);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}},o);
await p.goto(U,{waitUntil:'networkidle'});await still();
await set({city:'Lisbon',area:'Alfama',...Object.fromEntries(Object.entries(D.full).map(([k,v])=>['h-'+k,v]))});await hit('.extra summary');await shot('c1-hotel-name','#h-hotel',60);await shot('c2-fields','#h-food',60);await shot('c3-meter','.extra',20);
await set({'w-net':D.wifi.net,'w-key':D.wifi.key});await shot('c4-wifi','section:has(#w-net)');
await hit('#sizes-l');await p.setInputFiles('#logofile',F('logo.svg'));await p.waitForSelector('#logomore',{state:'visible'});await hit('#logoats-qr');await shot('c5-logo-in-qr','section:has(#logofile)',big?20:450);
await hit('#sizes-s');await p.fill('#h-map','https://casaluma.com/map');await shot('c6-warnings','#h-web',60);await shot('c7-too-long','.meter',300);
await p.fill('#h-desk','Dial 0, or see www.casaluma.com/desk');await p.fill('#h-hi','Welcome! 🌞');await shot('c8-text-warning','#h-desk',90);
const G='http://localhost:4321/arrive/';const h=new URLSearchParams({...D.place,...D.full});await p.goto(G+'#'+h,{waitUntil:'networkidle'});await shot('g1-welcome');await hit('#by');await shot('g2-details','#hotel');await shot('g3-message','#step2');
await hit('#es');await shot('g4-es');await p.goto('about:blank');await p.goto(G,{waitUntil:'networkidle'});await hit('#en');await shot('g5-trip');await shot('g6-for-hotels','#business',big?500:560);
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
