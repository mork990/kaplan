function fixtures(a,b){if(a>-57.62&&a< -56.38&&b>2.24&&b<4.36)return true;if(stageBlocks(a,b)&&stageOn())return true;if(wall&&nowGame()&&wall.stops(a,b))return true;for(const [p,q] of towers)if(Math.hypot(a-p,b-q)<2.55)return true;for(const [p,q] of farTowers)if(Math.hypot(a-p,b-q)<1.25)return true;if(a>-65.95&&a< -64.75&&b>.55&&b<9.9)return true;if(a>-36.73&&a< -28.2&&b> -5.36&&b< -2.28)return true;
 if(a< -62||a> -32||b<.74||b>10.5)return false;
 let X=a+56,Y=b-5;
 return Math.abs(X+.15)<3.38&&Math.abs(Y-3.555)<1.24||
 Math.abs(X-9.2)<2.6&&Math.abs(Y+2.8)<1.23||
 Math.abs(X-19)<3.12&&Math.abs(Y-1)<1.27||
 Math.abs(X-1.03)<.67&&Math.abs(Y-1.03)<1.28||
 Math.abs(X+.71)<1.59&&Math.abs(Y-1.6)<.62||
 Math.abs(Math.abs(X)-3.8)<.19&&Math.abs(Math.abs(Y)-2.21)<.19||
 Math.abs(X+2.89)<.6&&Math.abs(Y-1.63)<.55
}
// somebody who walks a straight line, in the direction (dx, dy), bends round what stands on it and comes back to the line
const inWay=()=>[...towers.map(([a,b])=>[a,b,3.0,3.0]),[-56.15,8.55,4.2,1.9],[-46.8,2.2,3.4,1.9],[-37,6,3.9,1.95],[-32.5,-3.83,5.0,2.3],[-65.35,5.2,1.4,5.2]];let wayList=null;
function skirt(a,b,dx,dy){
 for(const [p,q,A,B] of wayList||(wayList=inWay())){
  const s=(a-p)*dx+(b-q)*dy,t=(b-q)*dx-(a-p)*dy,wide=Math.hypot(A*dy,B*dx),long=Math.hypot(A*dx,B*dy);if(Math.abs(t)>=wide||Math.abs(s)>=long+2.6)continue;
  const k=clamp((long+2.6-Math.abs(s))/2.6),to=(t<0?-wide:wide)-t,m=to*k*k*(3-2*k);a-=dy*m;b+=dx*m}
 return [a,b]}
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const place=(a,b,h)=>[a,b,floorAt(a,b,h)];
function pass(a,b,precision=.26){
 let n=Math.ceil(gap(a,b)/precision),h=a[2];
 for(let j=1;j<=n;j++){
  h=floorAt(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,h);
  if(!Number.isFinite(h))return NaN
 }
 return h
}
function roadPath(start,end){
 if(Math.abs(pass(start,end)-end[2])<.45)return [start,end];
 let heap=[],seen=new Map,loops=0;
 function put(p,parent,g){
  let key=(p[0]+320)*50000+(p[1]+380)*50+Math.round(p[2]+15);
  if(seen.has(key)&&seen.get(key)<=g+.001)return;
  seen.set(key,g);
  let item={p,parent,g,key,f:g+1.085*gap(p,end)},i=heap.length;
  heap.push(item);
  while(i>0){let j=(i-1)>>1;if(heap[j].f<=item.f)break;heap[i]=heap[j];i=j}heap[i]=item
 }
 function get(){
  let best=heap[0],t=heap.pop();
  if(heap.length){let i=0;while(2*i+1<heap.length){
   let j=i*2+1;if(j+1<heap.length&&heap[j+1].f<heap[j].f)j++;
   if(heap[j].f>=t.f)break;heap[i]=heap[j];i=j
  }heap[i]=t}
  return best
 }
 for(let i=Math.floor(start[0])-1;i<=Math.ceil(start[0])+1;i++)for(let j=Math.floor(start[1])-1;j<=Math.ceil(start[1])+1;j++){
  let p=[i,j,pass(start,[i,j])];if(Number.isFinite(p[2]))put(p,null,gap(start,p))
 }
 const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 while(heap.length&&loops++<185000){
  let node=get(),p=node.p;
  if(seen.get(node.key)<node.g-.001)continue;
  if(gap(p,end)<2.1&&Math.abs(pass(p,end)-end[2])<.45){
   let seq=[end];for(let n=node;n;n=n.parent)seq.push(n.p);seq.push(start);seq.reverse();
   let res=[start],i=0;
   while(i<seq.length-1){
    let j=Math.min(i+24,seq.length-1);
    while(j>i+1&&!(Math.abs(pass(seq[i],seq[j],.16)-seq[j][2])<.31))--j;
    if(gap(seq[i],seq[j])>.005)res.push(seq[j]);i=j
   }
   return res
  }
  for(let k=0;k<8;k++){
   let d=dirs[k],q=[p[0]+d[0],p[1]+d[1]],g=node.g+(k<4?1:1.414214);
   let h=floorAt(q[0],q[1],p[2]);if(!Number.isFinite(h))continue;
   let key=(q[0]+320)*50000+(q[1]+380)*50+Math.round(h+15);
   if(seen.has(key)&&seen.get(key)<=g+.001)continue;
   h=pass(p,q);
   if(Number.isFinite(h))put([q[0],q[1],h],node,g)
  }
 }
 return null
}
const lengthOf=path=>path?.reduce((d,b,i)=>d+(i?gap(path[i-1],b):0),0)??Infinity;
function along(path,d){
 let i=0;
 while(i<path.length-2&&gap(path[i],path[i+1])<d){d-=gap(path[i],path[i+1]);++i}
 let a=path[i],b=path[i+1]||a,r=Math.max(0,Math.min(1,d/Math.max(.0001,gap(a,b))));
 let u=a[0]+r*(b[0]-a[0]),v=a[1]+r*(b[1]-a[1]),z=a[2]+r*(b[2]-a[2]),h=floorAt(u,v,z);
 return [u,v,Number.isFinite(h)?h:z,Math.atan2(b[1]-a[1],b[0]-a[0])]
}
const hq=[-58.43,4.68,grade(-58.43,4.68)],outGate=place(-48.2,4.8,grade(-48.2,4.8));
const dispatchBase=[[-49.4,4.96,1],[-53,3.32,1],[-25,5,.49],[210.4,-116,-3.4],[342.6,-6,-2.2],[245,-58,-.42]].map(a=>place(...a));
const jobPoint=e=>{const p=eventPos(e);return [p.u,p.v,p.w]};
const atPost=()=>Math.abs(x+56)<4.12&&Math.abs(y-5)<2.4;
const myPos=()=>[x,y,z-1.675];
const pace=.40;
const timeLeft=v=>Math.max(0,Math.ceil(v/pace));
function destination(p){return [p.u,p.v,p.w]}
const levelsNav=[hq,...dispatchBase,...points.map(destination),outGate];
function route(a,b){
 const key=v=>levelsNav.findIndex(k=>gap(k,v)<.003&&Math.abs(k[2]-v[2])<.4);
 let i=key(a),j=key(b);
 let r=i>=0&&j>=0?routeBank[i+','+j]:null;
 if(r&&r.some((p,i)=>i&&((Math.max(p[0],r[i-1][0])>-36.73&&Math.min(p[0],r[i-1][0])< -28.2&&Math.max(p[1],r[i-1][1])>-5.36&&Math.min(p[1],r[i-1][1])< -2.28)&&!Number.isFinite(pass(r[i-1],p)))))r=null;return r||roadPath(a,b)
}
let travel=null,greeting=0;
function stopWalk(msg){
 if(travel&&msg)say(msg);travel=null;dirty=true
}
function walkTo(t,label,id){
 reset();
 const path=route(myPos(),t);
 if(!path){say('אין מסלול הליכה רציף מכאן. אפשר לפנות לצוות בקשר.');return}
 const total=lengthOf(path);
 if(total<3.5){say('הגעת ליעד');return}
 travel={path,total,d:0,id,label};say('הליכה אל '+label+'');refresh()
}
function keepWalking(dt){
 if(!travel||!nowGame()){
  if(greeting>0&&atLiaison()&&!look&&!mx&&!my&&Object.values(k).every(v=>!v)){
   greeting-=dt;let angle=Math.atan2(-47.51-x,6.47-y)-yaw;
   yaw+=clamp(Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*4.2),-dt*2.2,dt*2.2);pitch+=(-.087-pitch)*Math.min(1,dt*3.6);dirty=true
  }else greeting=0;
  return
 }
 if(mx||my||k.KeyS||k.KeyW||k.KeyA||k.KeyD||k.ArrowLeft||k.ArrowRight){stopWalk();return}
 const t=travel;
 const left=t.total-t.d;
 const standoff=t.id==='hq'||t.id==='gate'||t.id==='sector'?.35:scenes[t.id]?1.25:3.15;
 const pace=left>20?4.62:2.35;
 const ahead=along(t.path,Math.min(t.total,t.d+2.72));
 let target=Math.atan2(ahead[0]-x,ahead[1]-y),angle=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw));
 if(!look){yaw+=clamp(angle*Math.min(1,dt*5.4),-dt*2.4,dt*2.4);pitch+=(.035-pitch)*Math.min(1,dt*2.9)}
 t.d=Math.min(t.total-standoff,t.d+Math.min(.15,dt)*pace*(look?1:Math.max(.05,Math.cos(angle))));
 const next=along(t.path,t.d);
 x=next[0];y=next[1];z+=(next[2]+1.675-z)*Math.min(1,dt*15);
 if(t.d>=t.total-standoff-.001){
  if(t.id==='gate'&&atLiaison()){
    stopWalk();greeting=1.1
  }else stopWalk('הגעת · '+t.label)
 }
 dirty=true
}

