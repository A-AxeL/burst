// types weights, presses the buttons and reads the answer, the way a person would
const {chromium}=require(process.env.PW||'playwright');const path=require('path');
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:1000,height:900}});let bad=0;p.on('pageerror',e=>{bad++;console.log('PE',e.message)});
await p.addInitScript(()=>{window.__manual=1;try{localStorage.setItem('burst',JSON.stringify({q:'Low',rs:.4}))}catch{}});await p.route(/googleapis/,r=>r.abort());await p.goto('file://'+path.resolve(__dirname,'../dist/test.html'));await p.waitForFunction(()=>window.__ready,null,{timeout:100000});
const st=()=>p.evaluate(()=>({v:document.querySelector('#kg-v').value,u:document.querySelector('#kg-u').selectedOptions[0].textContent,a:document.querySelector('#q-a').textContent,x:document.querySelector('#q-b').textContent,eq:document.querySelector('#o-eq').textContent,n:__T.ev('S.dets.length+S.queue.length')}));
const is=async(l,f)=>{const s=await st(),ok=f(s);if(!ok)bad++;console.log(l,JSON.stringify(s),ok?'':'WRONG')};
// the build drawer has three pages: turn to the one a control is on, as a person would
const c0=p.click.bind(p);p.click=async(q,o)=>{await p.evaluate(q=>{const t=document.querySelector(q)?.closest('[data-tab]');if(t?.hidden)document.querySelector('#wep-t [data-t='+t.dataset.tab+']').click()},q);return c0(q,o)};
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
// exact numbers stay exact, and units can be typed
await p.click('[data-k=kind][data-v=he]');await p.click('[data-k=heT][data-v=tnt]');await type('12345.6 kg');await is('exact kilos',s=>s.v==='12,345.6'&&s.u==='kg'&&s.a==='12.3456 t');await type('500 lb');await is('pounds',s=>s.eq==='= 226.8 kg of TNT');await type('rubbish');await is('rubbish changes nothing',s=>s.eq==='= 226.8 kg of TNT');
const val=k=>p.evaluate(k=>document.querySelector('#o-'+k).value,k),put=async(k,v)=>{await p.click('#o-'+k,{clickCount:3});await p.keyboard.type(v);await p.keyboard.press('Enter');return val(k)},same=(l,a,b)=>{const ok=a===b;if(!ok)bad++;console.log(l,a,ok?'':'WRONG, wanted '+b)};
same('height',await put('h','583'),'583 m');same('height in feet',await put('h','1000 ft'),'304.8 m');same('height below',await put('h','27 m down'),'27 m down');await put('h','583 m');
await type('80 t');same('a height set by hand stays',await val('h'),'583 m');await p.click('[data-hob=air]');const h1=await val('h');await type('80000 t');const h2=await val('h');if(h1===h2)bad++;console.log('airburst follows the weight',h1,h2);await type('1 kg');await type('80 t');same('and comes back',await val('h'),h1);
// drag the weight slider across and back with the mouse: it must follow the hand, never run away, and end on round numbers
await type('10 t');const sl=await p.$('#kg');await sl.scrollIntoViewIfNeeded();const bx=await sl.boundingBox(),at=f=>[bx.x+8+(bx.width-16)*f,bx.y+bx.height/2],fr=()=>p.evaluate(()=>{const e=document.querySelector('#kg');return(e.value-e.min)/(e.max-e.min)}),f0=await fr();
await p.mouse.move(...at(f0));await p.mouse.down();let worst=0;for(const f of[.5,.3,.1,0,.2,.6,.9,1,1,1,.8,.7]){await p.mouse.move(...at(f),{steps:4});await p.waitForTimeout(120);worst=Math.max(worst,Math.abs(await fr()-f))}await p.mouse.up();await p.waitForTimeout(150);const dv=(await st()).v;if(worst>.02)bad++;console.log('drag: furthest from the hand',worst.toFixed(3),worst>.02?'WRONG':'','ends on',dv);
if(+parseFloat(dv.replace(/,/g,'')).toPrecision(2)!==parseFloat(dv.replace(/,/g,'')))bad++;
await type('4.437 t');await p.click('[data-n=kg][data-d="1"]');await is('plus goes to the next round number',s=>s.v==='4.5');await p.click('[data-n=kg][data-d="-1"]');await is('minus',s=>s.v==='4.4');await p.focus('#kg');await p.keyboard.press('ArrowRight');await is('arrow key',s=>s.v==='4.5');
await p.evaluate(()=>document.querySelector('details').open=true);const tnt=async v=>{await p.click('#tnt',{clickCount:3});await p.keyboard.type(v);await p.keyboard.press('Enter')};await p.click('[data-k=kind][data-v=fis]');await p.click('[data-k=lvl][data-v=first]');await tnt('15 kt');await is('asks for 15 kt',s=>s.eq==='= 15 kilotons of TNT');await tnt('2.5 Mt');await is('asks for 2.5 Mt',s=>s.eq==='= 2.5 megatons of TNT');
await p.click('[data-s=sky]');same('time',await put('tod','2:30 pm'),'14:30');same('humidity',await put('rh','63'),'63%');same('wind',await put('wind','20 mph'),'8.941 m/s');same('wind from words',await put('wdir','north'),'0° N');same('wind in degrees',await put('wdir','135'),'135° SE');await p.click('[data-s=view]');same('distance',await put('dist','7.35 km'),'7.35 km');same('distance in miles',await put('dist','1 mile'),'1.6093 km');same('lens',await put('fov','35'),'35°');same('speed',await put('spd','1/1000'),'1/1,000×');same('speed',await put('spd','0.37'),'0.37×');
await p.screenshot({path:'/tmp/w.png'});await p.click('[data-s=wep]');await p.screenshot({path:'/tmp/w2.png'});console.log(bad?'FAIL':'ok');await b.close();process.exit(bad?1:0)})().catch(e=>{console.log(String(e).slice(0,700));process.exit(1)})
