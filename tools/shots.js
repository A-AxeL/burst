// node shots.js outTag scenario.json : one browser, many pictures. scenario: [{name, pre, js, t, w,h, q, N, frames}]
const {chromium}=require(process.env.PW||'playwright');const fs=require('fs');(async()=>{const[,,tag,file]=process.argv;const L=JSON.parse(fs.readFileSync(file));const html=process.env.HTML||require('path').resolve(__dirname,'../dist/test.html');
const b=await chromium.launch({channel:'chromium',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=swiftshader','--no-sandbox','--disable-gpu-watchdog']});
const p=await b.newPage({viewport:{width:480,height:300}});p.on('pageerror',e=>console.log('PE',e.message));p.on('console',m=>{const t=m.text();if((m.type()==='error'&&!/ERR_/.test(t))||t.startsWith('LOG'))console.log(t.slice(0,400))});
await p.addInitScript(()=>{window.__manual=1});await p.route(/googleapis/,r=>r.abort());await p.goto('file://'+html+(process.env.HASH||''));await p.waitForFunction(()=>window.__ready||window.__fail,null,{timeout:200000});
for(const s of L){const T=Date.now();try{await p.setViewportSize({width:s.w||480,height:s.h||300});
 await p.evaluate(([n,i])=>__T.init(n,i),[s.N||48,s.pre??0]);if(s.js)console.log(s.name,'js>',await p.evaluate(j=>__T.ev(j),s.js));
 const r=await p.evaluate(t=>__T.to(t),s.t||0);console.log(s.name,JSON.stringify(r),((Date.now()-T)/1000|0)+'s');
 if(s.after)console.log(s.name,'after>',await p.evaluate(j=>__T.ev(j),s.after));
 if(!s.noshot){const u=await p.evaluate(()=>__T.shot());fs.writeFileSync(`/tmp/${tag}_${s.name}.jpg`,Buffer.from(u.split(',')[1],'base64'))}}catch(e){console.log(s.name,'ERR',String(e).slice(0,500))}}
await b.close()})().catch(e=>{console.log(String(e).slice(0,900));process.exit(1)})
