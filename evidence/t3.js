// The page itself: every control changes what it should.
const h=require('./h.js'),fs=require('fs');let ok=0,bad=0;const T=(n,c,x='')=>{c?ok++:bad++;if(!c)console.log('FAIL',n,x)};
(async()=>{
 const p=await h({noGL:false,W:300,H:260}),{$,w}=p,st=()=>JSON.parse(w.localStorage.getItem('card.design'));const txt=id=>$(id).textContent;
 T('english first',w.document.documentElement.lang==='en'&&txt('v-front')==='Front');T('back starts in Spanish',st().sides[1].lang==='es');
 T('all page words filled',[...w.document.querySelectorAll('[data-t]')].every(e=>e.textContent.trim()));T('no undefined',!/undefined|\[object|NaN/.test(w.document.querySelector('main').textContent));
 p.type('city','Rome');await p.wait(50);T('city in title',$('title').value==='Let’s plan your trip to Rome');T('city in ready texts',txt('presets-3')==='New in Rome?');
 for(let i=0;i<5;i++){$('presets-'+i).click();T('ready text '+i,$('title').value&&$('line').value&&$('presets-'+i).getAttribute('aria-pressed')==='true')}
 for(const i of[1,2,-1,0]){$('legends-'+i).click();T('legend '+i,i<0?$('legend').value==='':$('legend').value===txt('legends-'+i))}
 p.type('title','My own <b>words</b>');T('own title kept as text',st().sides[0].title==='My own <b>words</b>'&&!w.document.querySelector('main b b'));T('no ready text is on',!w.document.querySelector('#presets [aria-pressed=true]'));
 $('t-1').click();T('back tab',$('title').value==='Preparemos tu viaje a Rome'&&$('v-back').getAttribute('aria-pressed')==='true'&&txt('facename')==='Picture of the back');
 $('s-en').click();T('back in English',$('title').value==='Let’s plan your trip to Rome');
 p.tick('same',true);T('same both sides',$('tabs').hidden&&$('title').value.startsWith('My own'));p.tick('same',false);
 T('all four papers show',[...$('papers').children].map(b=>b.id.slice(7)).join()==='a4,letter,a3,tabloid');for(const[k,ps]of[['s','a4'],['l','a3'],['m','a4']]){$('sizes-'+k).click();T('paper for '+k,st().paper===ps&&$('papers-'+ps).getAttribute('aria-pressed')==='true')}for(const[k,z]of[['letter','s'],['a4','s'],['tabloid','l'],['a3','l'],['a4','m']]){$('papers-'+k).click();T('size for '+k,st().paper===k&&st().size===z&&/mm/.test(txt('sizenow')),st().size)}
 for(const k of['night','sea','paper','own','dusk']){$('themes-'+k).click();T('colors '+k,st().theme===k&&$('own').hidden===(k!=='own'))}
 $('themes-own').click();p.type('own-a','#ffffff');p.type('own-ink','#eeeeee');await p.wait(400);T('pale warning',txt('pale').length>10);p.type('own-ink','#102030');await p.wait(400);T('pale warning goes',txt('pale')==='');
 for(const k of['modern','classic','poster']){$('fonts-'+k).click();T('font '+k,st().font===k)}for(const k of['qr','off','title']){$('sparks-'+k).click();await p.wait(20);T('sparkles '+k,st().sparks===k)}
 for(const k of['wood','dark','light']){$('tables-'+k).click();T('table '+k,st().table===k)}
 p.tick('sky',false);T('skyline off',st().sky===false);p.tick('sky',true);
 w.__file=fs.readFileSync('logo.svg');Object.defineProperty($('logofile'),'files',{configurable:true,value:[{type:'image/svg+xml'}]});$('logofile').dispatchEvent(new w.Event('change'));for(let i=0;i<60&&!st().logo;i++)await p.wait(50);
 T('logo is in',st().logo.startsWith('data:image/png')&&!$('nologo').hidden&&txt('pick')==='Change your logo');
 const im=await require('@napi-rs/canvas').loadImage(Buffer.from(st().logo.split(',')[1],'base64'));T('logo trimmed',im.width<1200&&im.width>700,im.width);
 const url='http://localhost/';const s2=w.localStorage.getItem('card.design');
 $('nologo').click();T('logo off',st().logo===''&&$('logomore').hidden);
 w.__file=Buffer.from('not a picture');$('logofile').dispatchEvent(new w.Event('change'));await p.wait(200);T('bad logo message',txt('logobad').length>10);
 $('v-sheet').click();T('flat view',!$('sheet').hidden&&$('gl').hidden);await p.wait(100);T('flat view drawn',$('sheet').height>1000);$('v-front').click();T('3D again',$('sheet').hidden);
 p.type('fold','0');T('fold slider frees the view',!w.document.querySelector('.turn [aria-pressed=true]'));await p.wait(300);
 const a=p.shot('gl');$('gl').dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft'}));await p.wait(500);T('arrow keys turn it',!a.equals(p.shot('gl')));
 const b=p.shot('gl'),pe=(t,x)=>{const e=new w.MouseEvent(t,{clientX:x,clientY:9,bubbles:true});$('gl').dispatchEvent(e)};pe('pointerdown',10);pe('pointermove',90);pe('pointerup',90);await p.wait(500);T('drag turns it',!b.equals(p.shot('gl')));
 $('es').click();T('Spanish page',txt('v-front')==='Frente'&&w.document.title==='Haz tu tarjeta de mesa'&&!/undefined/.test(w.document.querySelector('main').textContent));T('words stay',$('title').value!=='' );
 $('png3d').click();for(let i=0;i<200&&!p.saved.length;i++)await p.wait(50);T('3D picture name',p.saved[0]?.[0]==='card-rome-3d.png',p.saved[0]?.[0]);T('message after saving',txt('said').includes('card-rome-3d.png'));
 T('no errors',p.errors.length===0,p.errors.join('|').slice(0,300));
 // Saved choices come back, bad ones are ignored
 const q=await h({noGL:true,store:{'card.design':s2,'card.lang':'"es"'}});T('choices come back',q.$('city').value==='Rome'&&!q.$('nologo').hidden&&q.w.document.documentElement.lang==='es');T('no WebGL: flat card and a note',!q.$('nogl').hidden&&!q.$('sheet').hidden&&q.$('png3d').hidden);
 $('reset').click();T('start again asks first',st().city==='Rome'&&/borrar/i.test(txt('reset')));$('reset').click();T('start again',st().city===''&&$('city').value===''&&!st().sides[0].title);
 for(const v of['{"size":"zz","theme":"x","sides":7,"logo":"javascript:1","ownA":"red","sky":0,"paper":"b"}','[1','null','{"sides":[{"lang":"__proto__","set":99,"title":5}]}']){const z=await h({noGL:true,store:{'card.design':v}});T('bad saved choices '+v,z.errors.length===0&&z.$('title').value,z.errors[0])}
 for(const[l,x]of[[['es-AR'],'es'],[['fr-FR','es'],'es'],[['ja'],'en']]){const z=await h({noGL:true,lang:l});T('language '+l,z.w.document.documentElement.lang===x)}
 console.log(ok,'pass',bad,'fail');process.exit()})()
