var roomDraw_,roomPost_,roomPre_;
window.__T={
 async init(n,pre,js){await G.all();await G.roomInit();if(n)for(const k in QUAL)QUAL[k].N=n;for(const k in QUAL)QUAL[k].st=170;S.autoRes=false;dyn=dynV=1;preset(pre);if(js)(0,eval)(js);if(window.__pre)window.__pre(S,cam);sync();
  R.outT=null;return 1},
 async to(t){let n=0,mxdt=0;if(t<=0){for(let i=0;i<3;i++)await this.r(.5);return{}}
  if(!S.dets.length){detonate()}
  while(S.t<t-1e-6){const D=S.dets[S.dets.length-1],cap=3.2*dom.L/N/umax;let dt=Math.min(D.t<D.ts?Math.min(cap,D.ts/10):cap*.9,Math.max(D.t*.12,.02),t-S.t);if(window.__dt)dt=Math.min(window.__dt,t-S.t);camera(.03);simStep(dt);n++;if(window.__log&&n%window.__log===0)console.error('LOG t='+S.t.toFixed(2)+' L='+Math.round(dom.L)+' top='+Math.round(top)+' umax='+umax.toFixed(0)+' gain='+ubuf[101].toFixed(1));mxdt=dt;await dev.queue.onSubmittedWorkDone();await new Promise(r=>setTimeout(r,0));if(n%10===0)dev.queue.writeBuffer(G.exp,12,new Float32Array([0]))}
  camera(50);for(let i=0;i<(window.__fr||7);i++)await this.r(.4);
  return{n,dt:+mxdt.toFixed(3),umax:+umax.toFixed(1),top:Math.round(top),L:Math.round(dom.L),Rf:Math.round(S.dets[0].Rf),I:fire.I.toExponential(2),red:lastRed&&[Math.round(lastRed.x0),Math.round(lastRed.x1)]}},
 async col(){const out={};for(const [k,v] of [['s',G.sT?.[sw]??simTex[3+sw]],['v',simTex[0]]]){const row=Math.ceil(N*8/256)*256,b=dev.createBuffer({size:row*N,usage:9});const e=dev.createCommandEncoder();e.copyTextureToBuffer({texture:v,origin:[0,0,N/2]},{buffer:b,bytesPerRow:row,rowsPerImage:N},[N,N,1]);dev.queue.submit([e.finish()]);await b.mapAsync(1);const a=new Float16Array(b.getMappedRange()),o=[];for(let j=0;j<N;j+=j<12?1:4){const i=j*row/2+N/2*4;o.push([...a.slice(i,i+4)].map(x=>+x.toFixed(3)))}out[k]=o}return out},
 ev(j){return eval(j)},
 move(n){const a=cam.p.slice();for(let i=0;i<n;i++)camera(.03);return{from:a.map(Math.round),to:cam.p.map(Math.round),v:Math.round(V.len(cam.vel)),dist:S.dist,pan:cam.gpan.map(Math.round)}},
 async r(d){render(d);await dev.queue.onSubmittedWorkDone()},
 async shot(){const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;render(.3);c.getContext('2d').drawImage(cv,0,0);return c.toDataURL('image/jpeg',.9)}
};
