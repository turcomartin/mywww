// node fold.cjs <size> <s|m|l> <front|side|back|above>: does the card stay inside the 3D view, at every fold, from the 3 buttons and from higher up?
const {open,U}=require('./lib.cjs'),sharp=require('sharp');
(async()=>{const{p,ok,still,hit,end}=await open(process.argv[2],'light');await p.goto(U,{waitUntil:'networkidle'});await hit('#tables-dark');await hit('#sizes-'+process.argv[3]);await still();
for(const v of[process.argv[4]==='above'?'front from above':process.argv[4]]){await hit('#v-'+v.split(' ')[0]);await p.waitForTimeout(900);if(v.includes('above')){await p.focus('#gl');for(let i=0;i<9;i++)await p.keyboard.press('ArrowUp');await p.evaluate(()=>document.activeElement.blur())}const cut=[];let seen=1e9;
 for(let f=0;f<=100;f+=10){await p.$eval('#fold',(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},f);await p.waitForTimeout(350);
  const{data:d,info:{width:W,height:H}}=await sharp(await p.locator('#gl').screenshot()).removeAlpha().raw().toBuffer({resolveWithObject:true}),card=(x,y)=>{const i=(y*W+x)*3;return d[i]-d[i+1]>45||d[i]>150};let n=0,a=0;
  for(let x=0;x<W;x++)n+=card(x,5)+card(x,H-6);for(let y=0;y<H;y++)n+=card(5,y)+card(W-6,y);for(let y=0;y<H;y+=4)for(let x=0;x<W;x+=4)a+=card(x,y);if(n)cut.push(f+'%');seen=Math.min(seen,a*16/W/H)}
 ok(`size ${process.argv[3]}, ${v}: the whole card shows at 11 folds`,!cut.length&&seen>.03,'cut at '+cut+', smallest: '+(seen*100).toFixed(0)+'% of the view')}
await end()})();
