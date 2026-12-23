// node files.cjs <size> <light|dark> <plain|logo>: the 3 downloads (5 files), checked with tools that do not share code with the page
const {open,U,F}=require('./lib.cjs'),fs=require('fs'),{execFileSync}=require('child_process'),jsQR=require('jsqr'),sharp=require('sharp');
const SIZES={s:[75,100,50,12],m:[85,108,54,12],l:[105,148,72,14]},PAPER={a4:[210,297],letter:[215.9,279.4],a3:[297,420],tabloid:[279.4,431.8]};
// [card size, paper, colors, sparkles, city, area, legend button]
const CARDS={'desktop-light-plain':['m','a4','dusk','title','Rome','Trastevere'],'desktop-light-logo':['l','a3','sea','qr','Rome','Trastevere'],
'desktop-dark-plain':['s','letter','night','title','',''],'desktop-dark-logo':['m','a4','night','qr','Kyoto','Gion'],
'android-light-plain':['s','a4','paper','qr','Kraków',''],'android-light-logo':['m','a4','own','title','Rome','Trastevere'],
'android-dark-plain':['l','tabloid','sea','off','京都','祇園'],'android-dark-logo':['s','letter','dusk','title','Rome','Trastevere'],
'iphone-light-plain':['m','a4','night','qr','Buenos Aires','San Telmo'],'iphone-light-logo':['s','a4','sea','qr','Rome',''],
'iphone-dark-plain':['s','letter','dusk','title','São Paulo','Vila Madalena'],'iphone-dark-logo':['l','a3','paper','title','Kyoto','Gion'],
'narrow-light-plain':['l','a3','own','title','Rome','Trastevere'],'narrow-light-logo':['m','a4','dusk','qr','Rome','Trastevere'],
'narrow-dark-plain':['m','a4','sea','title','Rome',''],'narrow-dark-logo':['s','a4','night','off','','']};
(async()=>{const[,,size,scheme,kind]=process.argv,{p,ok,still,top,alike,hit,tag,end}=await open(size,scheme),name=tag+'-'+kind,dir=__dirname+'/dl/'+name;fs.mkdirSync(dir,{recursive:true});
const read=async(img,label)=>{for(const w of[0,1200,800]){let i=sharp(img).flatten({background:'#fff'});if(w)i=i.resize({width:w});const{data,info}=await i.ensureAlpha().raw().toBuffer({resolveWithObject:true}),r=jsQR(new Uint8ClampedArray(data),info.width,info.height);if(r)return r}return null};
try{
const[sz,paper,theme,sparks,city,area]=CARDS[name],q=new URLSearchParams();if(city)q.set('city',city);if(area)q.set('area',area);const want='https://martinturco.com/arrive/'+(q+''?'#'+q:'');
await p.goto(U,{waitUntil:'networkidle'});if(city)await p.fill('#city',city);if(area)await p.fill('#area',area);
await hit('#sizes-'+sz);await hit('#papers-'+paper);await hit('#themes-'+theme);await hit('#sparks-'+sparks);
if(kind==='logo'){await p.setInputFiles('#logofile',F('logo.svg'));await p.waitForSelector('#logomore',{state:'visible'})}
await still();
const get=async(k,sel)=>{const[d]=await Promise.all([p.waitForEvent('download',{timeout:45000}),hit(sel)]),f=dir+'/'+d.suggestedFilename();await d.saveAs(f);
  await p.waitForFunction(n=>document.getElementById('said').textContent.includes(n),d.suggestedFilename(),{timeout:20000}).then(()=>ok(k+' downloads, and the page says so',fs.statSync(f).size>5000,d.suggestedFilename()+' '+fs.statSync(f).size+' bytes'),()=>ok(k+' downloads, and the page says so',false));return f};
const qr=(k,r)=>ok('QR reads: '+k,r?.data===want,r?r.data:'not read');
const[w,h,base,tab]=SIZES[sz],pdf=await get('PDF','#pdf');
const info=execFileSync('pdfinfo',[pdf]).toString(),pt=info.match(/Page size:\s+([\d.]+) x ([\d.]+)/).slice(1).map(v=>v/72*25.4);
ok('PDF: 1 page of the right paper',/Pages:\s+1\b/.test(info)&&Math.abs(pt[0]-PAPER[paper][0])<.2&&Math.abs(pt[1]-PAPER[paper][1])<.2,paper+' '+pt.map(v=>v.toFixed(1)).join('x'));
execFileSync('pdftoppm',['-r','300','-png','-singlefile',pdf,dir+'/page']);const m=await sharp(dir+'/page.png').metadata(),d=300/25.4,x0=(PAPER[paper][0]-w)/2,y0=(PAPER[paper][1]-tab-2*h-base)/2;
const cut=y=>sharp(dir+'/page.png').extract({left:Math.round(x0*d),top:Math.round((y0+y)*d),width:Math.round(w*d),height:Math.round(h*d)}).png().toBuffer();
const back=await read(await cut(tab)),front=await read(await cut(tab+h));qr('PDF front',front);qr('PDF back',back);
ok('PDF: front upright, back upside down',front&&back&&front.location.topLeftCorner.x<front.location.topRightCorner.x&&front.location.topLeftCorner.y<front.location.bottomLeftCorner.y&&back.location.topLeftCorner.x>back.location.topRightCorner.x&&back.location.topLeftCorner.y>back.location.bottomLeftCorner.y);
const dim=async(k,f)=>{const m=await sharp(f).metadata();ok(k+': right size in dots',m.format==='png'&&Math.abs(m.width-w*400/25.4)<2&&Math.abs(m.height-h*400/25.4)<2,m.width+'x'+m.height)};
await hit('#t-0');await still();let f=await get('PNG of the front','#pngface');await dim('PNG of the front',f);qr('PNG front',await read(f));
await hit('#v-front');await still();f=await get('PNG in 3D, front','#png3d');fs.renameSync(f,f=dir+'/3d-front.png');const m3=await sharp(f).metadata();ok('PNG in 3D: 1600 x 1600',m3.width===1600&&m3.height===1600);qr('3D picture, front',await read(f));
await hit('#t-1');const live=await top();f=await get('PNG of the back','#pngface');await dim('PNG of the back',f);qr('PNG back',await read(f));
f=await get('PNG in 3D, back','#png3d');fs.renameSync(f,f=dir+'/3d-back.png');qr('3D picture, back',await read(f));
ok('the 3D view is the same after the downloads',alike(await top(),live));
}catch(e){ok('the script ran to the end',false,e.stack)}
await end()})();
