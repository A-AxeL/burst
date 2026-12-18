// the room solver without a graphics card: every room at four strengths of shock. Nothing may go non-finite, sink through the floor or keep trembling;
// a weak shock must leave the house walls standing and a strong one must bring them down, in stages
const load=()=>{delete require.cache[require.resolve('./roomsim_lib.js')];return require('./roomsim_lib.js')};let ok=true;
for(const k of['house','office','base','bunk','car'])for(const dp of[.05,.15,.35,.9]){const H=load();H.S.shel=k;const b=H.roomBuild(k);H.setB(b);H.roomReset();H.S.dets=[{t:1,type:1,chem:1,X:{}}];H.RM.gen=0;
  H.OB.w=[0,0,-Math.min(dp*200,90)];H.roomHit(dp,[0,-1]);const dt=1/60,t0=Date.now();let first=-1;
  for(let i=0;i<60*8;i++){H.roomStep(dt,dt);H.OB.w=H.OB.w.map(x=>x*Math.exp(-dt*1.5));if(first<0&&H.RM.wn)first=i*dt}
  const on=b.dyn.filter(x=>x.on&&!x.gone),r={k,dp,ms:+((Date.now()-t0)/480).toFixed(2),on:on.length,wn:H.RM.wn,nan:b.dyn.filter(x=>!x.p.every(Number.isFinite)).length,sunk:on.filter(x=>x.p[1]<-.4).length,shaking:on.filter(x=>x.slp<.3&&Math.hypot(...x.v)>.3).length,staged:H.RM.q.length===0};
  let good=r.nan===0&&r.sunk===0&&r.shaking<8&&r.staged;if(k==='house'&&dp<=.15)good&&=r.wn<20;if(k==='house'&&dp>=.35)good&&=r.wn>60;ok&&=good;console.log(JSON.stringify(r),good?'':'<-')}
console.log(ok?'ok':'FAIL')
