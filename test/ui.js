// drives the release page through every control and prints state
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=swiftshader','--no-sandbox']});
 const p=await b.newPage({viewport:{width:1100,height:820}});let n=0;p.on('console',m=>{if(m.type()==='error'&&!/ERR_/.test(m.text())&&n++<6)console.log(m.text().slice(0,400))});p.on('pageerror',e=>console.log('PE',e.message,e.stack?.split('\n')[1]));
 await p.addInitScript(()=>{try{localStorage.setItem('burst',JSON.stringify({q:'Low',rs:.4}))}catch{}});
 await p.route(/googleapis/,r=>r.abort());await p.goto('file://'+require('path').resolve(__dirname,'../dist/index.html'));
 await p.waitForFunction(()=>document.querySelector('#load').hidden,null,{timeout:200000});const w=t=>p.waitForTimeout(t),hud=async l=>console.log(l,await p.evaluate(()=>(document.querySelector('#h-t').textContent+' '+document.querySelector('#hud').innerText).replace(/\n/g,' | ')+' || spd '+document.querySelector('#o-spd').textContent+' dist '+document.querySelector('#o-dist').textContent+' fov '+document.querySelector('#o-fov').textContent+' aim '+document.querySelector('#center').textContent+document.querySelector('#center').getAttribute('aria-pressed')));
 await w(3000);await p.keyboard.press('Space');await w(6000);await hud('orbit');
 await p.mouse.move(400,400);await p.mouse.down();await p.mouse.move(500,430,{steps:4});await p.mouse.up();await p.mouse.down({button:'right'});await p.mouse.move(450,380,{steps:4});await p.mouse.up({button:'right'});await p.mouse.wheel(0,-300);await w(3000);await hud('orbit moved');
 await p.keyboard.press('BracketLeft');await p.keyboard.press('BracketLeft');await hud('slower');await p.keyboard.press('Period');await w(1500);await hud('step');await p.keyboard.press('KeyP');
 await p.keyboard.press('Digit2');await w(2000);await p.keyboard.down('KeyW');await w(3000);await p.keyboard.up('KeyW');await p.mouse.wheel(0,-400);await w(1500);await hud('ground');
 await p.mouse.move(400,400);await p.mouse.down();await p.mouse.move(450,390,{steps:3});await p.mouse.up();await w(800);await hud('ground look');
 await p.keyboard.press('Digit3');await w(1500);await p.mouse.wheel(0,-600);await p.keyboard.down('KeyW');await p.keyboard.down('KeyE');await w(3000);await hud('fly');await p.keyboard.up('KeyW');await p.keyboard.up('KeyE');
 await p.screenshot({path:'ui1.png',timeout:90000});await p.keyboard.press('KeyF');await w(2500);await p.screenshot({path:'ui2.png',timeout:90000});await hud('aimed');
 await p.mouse.click(400,600,{button:'right'});await w(800);console.log('locked',await p.evaluate(()=>!!document.pointerLockElement));
 await b.close()})().catch(e=>{console.log(String(e).slice(0,800));process.exit(1)});
