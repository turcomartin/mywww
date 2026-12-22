// Runs the real page file: page logic in jsdom, canvas drawing in Skia (@napi-rs/canvas), 3D in headless WebGL.
const fs=require('fs'),{JSDOM}=require('jsdom'),N=require('@napi-rs/canvas'),GL=require('gl');
for(const[f,w,n]of[['federo','400','Federo'],['figtree','400','Figtree'],['figtree','500','Figtree'],['figtree','600','Figtree'],['libre-caslon-text','400','Libre Caslon Text'],['ibm-plex-mono','500','IBM Plex Mono']])
 N.GlobalFonts.register(fs.readFileSync(`node_modules/@fontsource/${f}/files/${f}-latin-${w}-normal.woff2`),n);
module.exports=async function({W=390,H=340,lang=['en-US'],store={},reduced=true,file=process.env.PAGE||'/home/claude/mywww/public/arrive/card/index.html',noGL=false,dark=false}={}){
 const saved=[],errors=[];const vc=new (require('jsdom').VirtualConsole)();vc.on('jsdomError',e=>errors.push(String(e.detail||e)));vc.on('error',e=>errors.push(String(e&&e.stack||e)));
 const d=new JSDOM(fs.readFileSync(file,'utf8').replace(/<link rel="stylesheet"[^>]*>/,''),{runScripts:'dangerously',url:'http://localhost/arrive/card/',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
  Object.defineProperty(w.navigator,'languages',{value:lang});
  for(const k in store)w.localStorage.setItem(k,store[k]);
  w.matchMedia=q=>({matches:/reduced/.test(q)?reduced:/dark/.test(q)?dark:false,addEventListener(){}});
  w.TextEncoder=TextEncoder;w.devicePixelRatio=2;w.document.fonts={load:async()=>[],addEventListener(){}};
  w.URL.createObjectURL=b=>{w.__b=b;return 'blob:'+(b.type||'')};w.URL.revokeObjectURL=()=>{};
  w.HTMLAnchorElement.prototype.click=function(){if(this.download)saved.push([this.download,w.__b])};
  const C=w.HTMLCanvasElement.prototype,back=c=>{const k=c._n;if(!k||k.width!==c.width||k.height!==c.height){c._n=N.createCanvas(c.width,c.height);c._x=null}return c._n};
  Object.defineProperty(C,'clientWidth',{get(){return W}});Object.defineProperty(C,'clientHeight',{get(){return H}});
  C.getContext=function(t){
   if(t==='webgl'){if(noGL)return null;if(this._g)return this._g;const g=GL(1600,1600,{antialias:true,preserveDrawingBuffer:true});this._g=g;const ti=g.texImage2D.bind(g);
    g.texImage2D=(...a)=>{if(a.length===6){const c=back(a[5]),p=c.getContext('2d').getImageData(0,0,c.width,c.height).data,o=new Uint8Array(p.length),r=c.width*4;for(let y=0;y<c.height;y++)o.set(p.subarray(y*r,y*r+r),(c.height-1-y)*r);g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false);ti(a[0],a[1],a[2],c.width,c.height,0,a[3],a[4],o)}else ti(...a)};
    const bd=g.bufferData.bind(g);g.bufferData=(t,v,u)=>bd(t,Float32Array.from(v),u);const um=g.uniformMatrix4fv.bind(g);g.uniformMatrix4fv=(l,t,v)=>um(l,t,Float32Array.from(v));
    return g}
   const n=back(this);if(this._x)return this._x;const x=n.getContext('2d'),di=x.drawImage.bind(x);x.drawImage=(i,...a)=>di(i._n||i._i||i,...a);return this._x=x};
  const shot=c=>{if(!c._g)return back(c);const g=c._g,w=c.width,h=c.height,p=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,p);const n=N.createCanvas(w,h),x=n.getContext('2d'),im=x.createImageData(w,h);for(let y=0;y<h;y++)im.data.set(p.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4);x.putImageData(im,0,0);return n};
  w.shot=c=>shot(c).toBuffer('image/png');
  C.toBlob=function(cb,t,q){const n=shot(this),b=t==='image/jpeg'?n.toBuffer('image/jpeg',Math.round((q||.92)*100)):n.toBuffer('image/png');setTimeout(()=>cb({arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length),_b:b,type:t}))};
  C.toDataURL=function(){return 'data:image/png;base64,'+shot(this).toBuffer('image/png').toString('base64')};
  w.Blob=class{constructor(p,o){this._b=Buffer.concat(p.map(x=>Buffer.from(x)));this.type=o&&o.type}};
  w.Image=class{set src(s){let b;if(s.startsWith('data:image/svg+xml,'))b=Buffer.from(decodeURIComponent(s.slice(19)));else if(s.startsWith('data:'))b=Buffer.from(s.split(',')[1],'base64');else b=w.__file;N.loadImage(b).then(i=>{this._i=i;this.width=this.naturalWidth=i.width;this.height=this.naturalHeight=i.height;this.onload()},e=>this.onerror(e))}};
 }});
 const w=d.window,$=i=>w.document.getElementById(i),wait=ms=>new Promise(r=>setTimeout(r,ms));
 await wait(1500);
 return{w,$,wait,saved,errors,shot:id=>w.shot($(id)),type:(id,v,ev='input')=>{$(id).value=v;$(id).dispatchEvent(new w.Event(ev))},tick:(id,v)=>{$(id).checked=v;$(id).dispatchEvent(new w.Event('change'))},close:()=>w.close()};
};
