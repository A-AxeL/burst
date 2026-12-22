// physics-only harness for the rooms: builds a room and runs a shock through it
const fs=require('fs');const src=fs.readFileSync(''+require("path").resolve(__dirname,"../src/3d_rooms.js")+'','utf8');
const pre=`
const V={add:(a,b)=>a.map((x,i)=>x+b[i]),sub:(a,b)=>a.map((x,i)=>x-b[i]),mul:(a,s)=>a.map(x=>x*s),dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len:a=>Math.hypot(...a),norm:a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)},cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]};
const clamp=(x,a,b)=>Math.min(Math.max(x,a),b),mix=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const S={env:1,dets:[],shel:'house',cam:'ground',wind:3},OB={w:[0,0,0],seis:0,wind:0},cam={shake:0},G={},last={},snd=[];let frame=0,gen=0;
const roomSound=(k,v,p)=>snd.push(k),roomShock=()=>{},groundY=()=>-.22;const document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})};
`;
const AT_FIX=src.replace("const AT={s:2048,x:0,y:0,h:0,r:{}};","const AT={s:2048,x:0,y:0,h:0,r:new Proxy({},{get:()=>[0,0,1,1]})};");
const body=AT_FIX.split('/* its numbers for the shaders')[0];
module.exports=new Function(pre+body+`;return {RM,BUILD,roomBuild,roomReset,roomHit,roomStep,S,OB,snd,setB:b=>{RM.b=b;RM.on=true;RM.k=b.k;RM.key=b.k}}`)();
