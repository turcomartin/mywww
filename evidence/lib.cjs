// Shared by check.cjs and files.cjs
const {chromium,devices}=require('playwright'),crypto=require('crypto');
const pick=n=>{const{defaultBrowserType,...o}=devices[n];return o};
const D={desktop:{viewport:{width:1280,height:800},deviceScaleFactor:2},android:pick('Pixel 7'),iphone:pick('iPhone 14'),narrow:{...pick('Pixel 7'),viewport:{width:320,height:640}}};
const U='http://localhost:4321/arrive/card/',md5=b=>crypto.createHash('md5').update(b).digest('hex');
const F=n=>__dirname+'/fx/'+n;
async function open(size,scheme,args=[],dpr=0){
  const b=await chromium.launch({args,...(process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY,bypass:'localhost,127.0.0.1'}}:{})});
  const c=await b.newContext({...D[size],...(size==='desktop'?{deviceScaleFactor:dpr||1}:{}),locale:'en-US',timezoneId:'UTC',colorScheme:scheme,acceptDownloads:true}),p=await c.newPage(),errs=[],bad=[],rows=[];let stall=0;
  // Screenshots read the 3D view back from the software renderer, which prints this one driver message. It is counted, not hidden.
  p.on('console',m=>{if(/GPU stall due to ReadPixels/.test(m.text()))stall++;else if(['error','warning'].includes(m.type()))errs.push(m.text())});
  p.on('pageerror',e=>errs.push(String(e)));p.on('requestfailed',r=>bad.push(r.url()+' '+r.failure()?.errorText));p.on('response',r=>r.status()>=400&&bad.push(r.status()+' '+r.url()));
  // Guest links point to the real site. The test serves the local page in its place, so nothing leaves this computer.
  await c.route(u=>u.hostname==='martinturco.com',async r=>{const u=new URL(r.request().url());await r.fulfill({response:await c.request.get('http://localhost:4321'+u.pathname)})});
  // The older checks open every closed part of the designer first. easy.cjs starts with them closed.
  if(!process.env.CLOSED)await p.addInitScript(()=>addEventListener('DOMContentLoaded',()=>{if(location.pathname==='/arrive/card/')document.querySelectorAll('details.fold').forEach(d=>d.open=true)}));
  const tag=size+'-'+scheme,ok=(k,v,x='')=>{rows.push([k,!!v]);console.log(v?'PASS':'FAIL',tag,k,x)};
  const touch=!!D[size].hasTouch,hit=s=>touch?p.tap(s):p.click(s);
  // The 3D view, after it stops changing
  const still=async(s='#gl')=>{let a='';await p.waitForTimeout(600);for(let i=0;i<40;i++){const x=await p.locator(s).screenshot(),h=md5(x);if(h===a)return h;a=h;await p.waitForTimeout(250)}throw Error('the view never stops')};
  // The first screen, with the page at the top: 2 of these can be compared, a crop of a sticky view can move half a dot
  const top=async()=>{await still();await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,500)});await p.waitForTimeout(200);await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(400);return require('sharp')(await p.screenshot()).removeAlpha().raw().toBuffer()};
  // The same picture: less than 1 dot in 10,000 differs in a way you can see
  const alike=(a,b)=>{let n=0;for(let i=0;i<a.length;i++)n+=Math.abs(a[i]-b[i])>24;return a.length===b.length&&n/a.length<1e-4};
  const over=async k=>{const r=await p.evaluate(()=>{const w=document.documentElement.clientWidth,out=[];
    for(const e of document.querySelectorAll('body *')){if(e.closest('svg')&&e.tagName!=='svg')continue;const q=e.getBoundingClientRect();if(!q.width||e.tagName==='OPTION')continue;if(q.right>w+.5||q.left<-.5)out.push(e.tagName+'#'+e.id+' '+q.left+'..'+q.right);
      if(!['INPUT','CANVAS'].includes(e.tagName)&&e.clientWidth&&e.scrollWidth>e.clientWidth+1)out.push('inner '+e.tagName+'#'+e.id+' '+e.scrollWidth+'>'+e.clientWidth)}
    const y=scrollY;scrollTo(500,y);const sx=scrollX;scrollTo(0,y);return{w,sw:document.documentElement.scrollWidth,sx,out}});
    ok('no sideways overflow: '+k,r.sw<=r.w&&r.sx===0&&!r.out.length,JSON.stringify(r))};
  const end=async()=>{ok('no console errors or warnings from the page',!errs.length,errs.join('|')+' (driver messages: '+stall+')');ok('no failed requests',!bad.length,bad.join('|'));
    console.log('TOTAL',tag,rows.length,'FAIL',rows.filter(r=>!r[1]).length);await b.close()};
  return{b,c,p,ok,over,still,top,alike,hit,touch,tag,end,size,scheme};
}
module.exports={open,U,F,md5,D};
