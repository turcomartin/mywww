// node race.cjs: take the logo off at different moments after a change. Does the page throw?
const {open,U,F}=require('./lib.cjs');
(async()=>{const{p,b,still,hit}=await open('android','light');const e=[];p.on('pageerror',x=>e.push(String(x).slice(0,90)+' '+(x.stack.match(/at \w+/g)||[]).join(' ')));
await p.goto(U,{waitUntil:'networkidle'});await still();let n=0,bad=[],stale=0;
const list=process.argv[2].split(",").map(Number);for(const ms of list){await p.setInputFiles('#logofile',F('logo.png'));await p.waitForSelector('#logomore',{state:'visible'});await p.waitForTimeout(500);const was=e.length;
 await p.evaluate(ms=>new Promise(r=>{document.getElementById(['themes-sea','themes-dusk'][Math.random()*2|0]).click();setTimeout(()=>{document.getElementById('nologo').click();r()},ms)}),ms);await p.waitForTimeout(700);n++;if(e.length>was)bad.push(ms)}
console.log('tries',n,'errors',e.length,'at ms',bad.join(),e[0]);
const after=await still();await p.reload({waitUntil:'networkidle'});console.log('card after the errors = card after a reload:',await still()===after);await b.close()})();
