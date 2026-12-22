// node nogl.cjs: a real Chromium with WebGL off, and 1 with reduced motion
const {open,U}=require('./lib.cjs');
(async()=>{const{p,ok,over,end,hit}=await open('android','light',['--disable-3d-apis']);
await p.goto(U,{waitUntil:'networkidle'});ok('WebGL is off',await p.evaluate(()=>!document.createElement('canvas').getContext('webgl')));
ok('the flat card and a note show, the 3D controls do not',await p.isVisible('#sheet')&&await p.isVisible('#nogl')&&!await p.isVisible('#png3d')&&!await p.isVisible('#see'));await over('no WebGL');
const[d]=await Promise.all([p.waitForEvent('download'),hit('#pdf')]);ok('the PDF still downloads',d.suggestedFilename()==='card-a4.pdf');await p.waitForTimeout(500);await end()})();
