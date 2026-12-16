// types weights, presses the buttons and reads the answer, the way a person would
const {chromium}=require(process.env.PW||'playwright');const path=require('path');
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:1000,height:900}});let bad=0;p.on('pageerror',e=>{bad++;console.log('PE',e.message)});
await p.addInitScript(()=>{window.__manual=1;try{localStorage.setItem('burst',JSON.stringify({q:'Low',rs:.4}))}catch{}});await p.route(/googleapis/,r=>r.abort());await p.goto('file://'+path.resolve(__dirname,'../dist/test.html'));await p.waitForFunction(()=>window.__ready,null,{timeout:100000});
const st=()=>p.evaluate(()=>({v:document.querySelector('#kg-v').value,u:document.querySelector('#kg-u').selectedOptions[0].textContent,a:document.querySelector('#q-a').textContent,x:document.querySelector('#q-b').textContent,eq:document.querySelector('#o-eq').textContent,n:__T.ev('S.dets.length+S.queue.length')}));
const is=async(l,f)=>{const s=await st(),ok=f(s);if(!ok)bad++;console.log(l,JSON.stringify(s),ok?'':'WRONG')};
await p.click('[data-s=wep]');
for(const[n,t]of[['Trinity','24.8 kiloton'],['Little Boy','15 kiloton'],['Tsar Bomba','50 megaton'],['Beirut','550 t']]){await p.evaluate(n=>__T.ev(`preset(PRE.findIndex(p=>p.n==='${n}'))`),n);await is(n,s=>s.eq.includes(t))}
await p.click('[data-k=kind][data-v=he]');await p.click('[data-k=heT][data-v=tnt]');
const type=async t=>{await p.click('#kg-v',{clickCount:3});await p.keyboard.type(t);await p.keyboard.press('Enter')};
await type('25');await is('typed 25 t of TNT',s=>s.eq==='= 25 t of TNT'&&!s.n);
await p.click('#kg-x');await is('times ten',s=>s.eq==='= 250 t of TNT');await p.click('#kg-d');await p.click('#kg-d');await is('divided twice',s=>s.eq==='= 2.5 t of TNT');
await p.selectOption('#kg-u',{label:'kg'});await is('same number in kg',s=>s.eq==='= 2.5 kg of TNT');
await type('1 2r3p');await type('3000000000000000');await is('three quadrillion kilos',s=>s.eq.includes('teraton')&&!s.n);
for(let i=0;i<20;i++)await p.click('#kg-x');await is('and twenty times more',s=>/10\^|ton/.test(s.eq)&&!/NaN|Infinity/.test(s.eq));
await p.click('[data-k=kind][data-v=hyd]');await p.click('[data-k=lvl][data-v=best]');await is('best hydrogen',s=>s.x==='5.2 million'&&s.eq==='= 5.2 megatons of TNT');
await p.click('[data-k=kind][data-v=he]');await p.click('[data-k=kind][data-v=hyd]');await is('remembers',s=>s.a==='1 t');
await p.screenshot({path:'/tmp/w.png'});console.log(bad?'FAIL':'ok');await b.close();process.exit(bad?1:0)})().catch(e=>{console.log(String(e).slice(0,700));process.exit(1)})
