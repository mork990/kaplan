let lean=0,stride=0,went=0,pacing=0,walkX,walkY;
const paceLength=v=>1.08+.44*clamp((v-3)/1.4);      // one step of the commander, walking and running; the head and the sound keep to it
function motion(dt){
 let len=Math.hypot(x-walkX,y-walkY);walkX=x;walkY=y;
 let step=Number.isFinite(len)&&len<1.4&&nowGame()&&opt.animate&&!ride?len:0;
 pacing+=(step/Math.max(.004,dt)-pacing)*clamp(6*dt);stride+=step*Math.PI/paceLength(pacing);went+=step;
 lean+=(clamp(step/Math.max(.01,dt*2.85))-lean)*clamp(9*dt);
}
const troops=[1,4,9,10,13].map(i=>walkers[i]);
function follow(dt){
 for(let i=0;i<2;i++){
  const side=i===0?1:-1;
  let m=escorts[i];
  if(atPost()&&!game.exited){
   escorts[i]={x:-51.23,y:i===0?3.87:6.01,t:i===0?2.9:3.46,walk:0,phase:1.57,anchor:yaw};continue
  }
  game.exited=true;
  if(!m||Math.hypot(x-m.x,y-m.y)>11){
   m=escorts[i]={x:x+Math.sin(yaw)*(i?2.4:.7)+Math.cos(yaw)*side*1.8,y:y+Math.cos(yaw)*(i?2.4:.7)-Math.sin(yaw)*side*1.8,t:1.57-yaw,walk:.1,phase:1.57,anchor:yaw};
  }
  const ahead=i?1.9:.75,off=side*(i?1.85:1.6),tx=x+Math.sin(m.anchor)*ahead+Math.cos(m.anchor)*off,ty=y+Math.cos(m.anchor)*ahead-Math.sin(m.anchor)*off;      // the operator at the edge of your eye, the guard at your shoulder
  const d=Math.hypot(tx-m.x,ty-m.y);
  if(d>.44||Math.hypot(x-m.x,y-m.y)<1.55){
   m.anchor=yaw;
   let step=Math.min(d,dt*Math.min(5.9,d*2.15));
   let heading=Math.atan2(ty-m.y,tx-m.x);
   m.t+=Math.atan2(Math.sin(heading-m.t),Math.cos(heading-m.t))*Math.min(dt*10,1);
   let sx=m.x+Math.cos(heading)*step,sy=m.y+Math.sin(heading)*step;
   if(!fixtures(sx,sy)){m.x=sx;m.y=sy}else{m.x+=(x-m.x)*dt*1.5;m.y+=(y-m.y)*dt*1.5}m.phase+=step*4.3;m.walk=1;m.speed=step/Math.max(.001,dt);
  }else {m.walk=Math.max(0,m.walk-dt*5);m.t+=Math.sin(1.57-m.anchor-m.t)*dt*4}
 }
}
