const sharp=require('sharp'),fs=require('fs');
(async()=>{fs.mkdirSync('ev6',{recursive:true});const ks=[...new Set(fs.readdirSync('shots6').filter(f=>/^[e]\d-/.test(f)).map(f=>f.replace(/-(desktop|android)-.*/,'')))];
for(const k of ks){const H=700,g=20,parts=[];for(const m of['light','dark'])for(const s of['desktop','android'])parts.push(await sharp(`shots6/${k}-${s}-${m}.png`).resize({height:H}).toBuffer({resolveWithObject:true}));
 const W=parts[0].info.width+g+parts[1].info.width,out=[];parts.forEach((x,i)=>out.push({input:x.data,left:g+(i%2?parts[0].info.width+g:0),top:g+(i>1?H+g:0)}));
 await sharp({create:{width:W+2*g,height:2*H+3*g,channels:3,background:'#8c8c8c'}}).composite(out).jpeg({quality:86}).toFile(`ev6/${k}.jpg`)}console.log(ks.join())})()
