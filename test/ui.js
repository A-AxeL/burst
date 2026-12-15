const {chromium}=require('/opt/npm-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=swiftshader','--no-sandbox']});
 const p=await b.newPage({viewport:{width:1100,height:800}});let n=0;p.on('console',m=>{if(m.type()==='error'&&!/ERR_/.test(m.text())&&n++<6)console.log(m.text().slice(0,400))});p.on('pageerror',e=>console.log('PE',e.message));
 await p.addInitScript(()=>{try{localStorage.setItem('burst',JSON.stringify({q:'Low',rs:.4}))}catch{}});
 await p.route(/googleapis/,r=>r.abort());await p.goto('file://'+require('path').resolve(__dirname,'../dist/index.html')+'');
 await p.waitForFunction(()=>document.querySelector('#load').hidden,null,{timeout:100000});await p.waitForTimeout(9000);
 await p.screenshot({path:'ui1.png',timeout:90000});
 await p.keyboard.press('Space');await p.waitForTimeout(15000);console.log('hud',await p.evaluate(()=>document.querySelector('#hud').innerText.replace(/\n/g,' | ')));
 for(const s of ['[data-v="4"]','[data-v="fly"]','[data-v="ground"]','[data-k=rings]','#go']){await p.evaluate(s=>document.querySelector(s).click(),s);await p.waitForTimeout(5000)}
 await p.evaluate(()=>{const c=document.querySelector('#c');c.dispatchEvent(new MouseEvent('dblclick',{clientX:400,clientY:760}))});await p.waitForTimeout(6000);
 console.log('hud',await p.evaluate(()=>document.querySelector('#hud').innerText.replace(/\n/g,' | ')));
 await p.screenshot({path:'ui2.png',timeout:90000});
 await p.setViewportSize({width:390,height:780});await p.waitForTimeout(6000);await p.screenshot({path:'ui3.png',timeout:90000});
 await b.close()})().catch(e=>{console.log(String(e).slice(0,800));process.exit(1)})
