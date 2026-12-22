// node shot.js preset "t1,t2,..." [N] [w] [h] [js]
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
(async()=>{const [,,pre,times,N='64',w='640',h='360',js='',tag='']=process.argv;
 const b=await chromium.launch({channel:'chromium',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=swiftshader','--no-sandbox']});
 const p=await b.newPage({viewport:{width:+w,height:+h}});
 let nl=0;p.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED/.test(m.text())&&(/LOG/.test(m.text())||nl++<5))console.log('['+m.type()+']',m.text().slice(0,500))});p.on('pageerror',e=>{console.log('PE',e.message);process.exit(1)});
 await p.addInitScript(()=>{window.__manual=1});
 await p.route(/googleapis/,r=>r.abort());
 const t0=Date.now();await p.goto('file://'+require('path').resolve(__dirname,process.env.PAGE||'../dist/test.html')+'');
 await p.waitForFunction(()=>window.__ready||window.__fail,null,{timeout:400000});
 console.log('ready',await p.evaluate(()=>window.__fail||'ok'),(Date.now()-t0)/1000);
 const r=await p.evaluate(([N,pre,js])=>window.__T.init(N,pre,js),[+N,+pre,js]);
 for(const t of times.split(',')){const s=Date.now();const i=await p.evaluate(t=>window.__T.to(t),+t);
  const u=await p.evaluate(()=>window.__T.shot());require('fs').writeFileSync(`out_${pre}${tag}_${t}.jpg`,Buffer.from(u.split(',')[1],'base64'));console.log(t,JSON.stringify(i),(Date.now()-s)/1000);}
 if(process.env.COL){const c=await p.evaluate(()=>window.__T.col());for(const k in c)console.log(k,c[k].map(x=>x.join(',')).join(' | '))}
 console.log('err',await p.evaluate(()=>JSON.stringify((window.__err||[]).slice(0,4))));
 await b.close();})().catch(e=>{console.log(String(e).slice(0,2000));process.exit(1)});
