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
   m=escorts[i]={x:x+Math.sin(yaw)*2.85+Math.cos(yaw)*side*1.73,y:y+Math.cos(yaw)*2.85-Math.sin(yaw)*side*1.73,t:1.57-yaw,walk:.1,phase:1.57,anchor:yaw};
  }
  const ahead=1.8,tx=x+Math.sin(m.anchor)*ahead+Math.cos(m.anchor)*side*1.73,ty=y+Math.cos(m.anchor)*ahead-Math.sin(m.anchor)*side*1.73;
  const d=Math.hypot(tx-m.x,ty-m.y);
  if(d>.44||Math.hypot(x-m.x,y-m.y)<1.55){
   m.anchor=yaw;
   let step=Math.min(d,dt*Math.min(5.9,d*2.15));
   let heading=Math.atan2(ty-m.y,tx-m.x);
   m.t+=Math.atan2(Math.sin(heading-m.t),Math.cos(heading-m.t))*Math.min(dt*10,1);
   let sx=m.x+Math.cos(heading)*step,sy=m.y+Math.sin(heading)*step;
   if(!fixtures(sx,sy)){m.x=sx;m.y=sy}else{m.x+=(x-m.x)*dt*1.5;m.y+=(y-m.y)*dt*1.5}m.phase+=step*4.3;m.walk=1;
  }else {m.walk=Math.max(0,m.walk-dt*5);m.t+=Math.sin(1.57-m.anchor-m.t)*dt*4}
 }
}
function streetCast(visible,tf,pv,ps,axl){

 const g=game;
 if(visible(-49,5,3,20))renderBatch(...dyn[120]);if(mode==='tour')return;
 const squad=(id,px,py,zref,ang,phase,move)=>{
  if(!visible(px,py,zref+1,2)||Math.hypot(x-px,y-py)>(opt.quality?98:60)||Math.hypot(x-px,y-py)<.65)return;
  let [_,ax,ay,bx,by,u,off,dir,cx,cy,base,h]=id>9?walkers[id-10]:troops[id],a=Math.atan2((by-ay)*dir,(bx-ax)*dir);
  if(tf!==uTf&&footIndex<12&&Math.hypot(px-x,py-y)<9){nearbyFeet[footIndex++]=px;nearbyFeet[footIndex++]=py}
  let fv=floorAt(px,py,zref),delta=ang-a;
  if(!Number.isFinite(fv))fv=zref;
  gl.uniform4f(tf,Math.cos(delta),Math.sin(delta),px-cx,py-cy);
  gl.uniform2f(pv,cx,cy);gl.uniform2f(axl,Math.cos(a),Math.sin(a));
  gl.uniform4f(ps,move<.05?(id===10?-102:id===1?-107:id===3?-106:-100):phase,h,base,fv+.012);renderBatch(...dyn[Math.hypot(x-px,y-py)<(opt.quality?26:12)?(id>9?190+id:230+id):(id>9?walkers[id-10][0]:100+id)])
 };
 if(nowGame()&&idx!==4&&g.busyGuard<=g.t)escorts.forEach((m,i)=>squad(i,m.x,m.y,z-1.675,m.t,m.phase,m.walk));
 // A small office staff, two aides, and six pairs of mobile responders
 if(visible(-56,5,3,12)){
  for(let [id,a,b,ang] of [[1,-53.86,5.98,3.3],[0,-59.42,4.11,.5],[3,-57.91,6.03,1.72],[0,-51.3,7.53,-1.25]]){
    squad(id,a,b,grade(a,b),ang+.11*Math.sin(clock*.71+a),0,0)
  }
  if(nowGame()){
    let angle=Math.atan2(y-6.47,x+47.51);
    squad(10,-47.51,6.47,grade(-47.51,6.47),Math.hypot(x+47.51,y-6.47)<5?angle:3.44+.16*Math.sin(clock),0,0)
  }
 }
 for(let i=0;i<6;i++){
   const [a,b,c,ang,d,moving]=unitPose(i);
   const id=[2,3,4,4,3,4][i];
   for(let k=0;k<2;k++){
    const r=k===0?-.48:.48;
    const u=a-r*Math.sin(ang)-k*.41*Math.cos(ang),v=b+r*Math.cos(ang)-k*.41*Math.sin(ang);
    squad(k?(i===0?id:i%2):id,u,v,c,moving?ang:ang+k*.77+.07*Math.sin(clock+i*4),d*4.22+k*3,moving)
   }
 }
 const group=(id,a,b,h,angle,r=8,pct=100,walk=0)=>{
  if(!visible(a,b,h+1,r)||Math.hypot(x-a,y-b)>173&&idx!==4)return;
  let range=Math.hypot(x-a,y-b);
  if(id===115||!casting[id]||range>(opt.quality?30:17)||idx===4){
   gl.uniform4f(tf,Math.cos(angle),Math.sin(angle),a,b);
   gl.uniform2f(pv,0,0);gl.uniform4f(ps,walk,-1,h,0);renderBatch(dyn[id][0],portion(id,pct/100));return
  }
  const cr=casting[id],ca=Math.cos(angle),sa=Math.sin(angle),time=g?.t??-8;
  for(let i=0;i<Math.round(cr.length*pct*.01);i++){
   const [u,v,H,dir,kind]=cr[i],seed=(i*17+id*29)%137;
   let px=a+ca*u-sa*v+.19*Math.sin(seed*4.1),py=b+sa*u+ca*v+.18*Math.cos(seed*9.7);
   let pace=walk>0?clamp(Math.min(walk/3,1)):0;
   let phase=seed*.65+time*2.1;
   if(walk&&time<175){
    let left=walk-1;
    let stagger=(1.1+seed%8*.42)*clamp((35-left)*.143);
    let delta=Math.min(left,stagger);
    px-=delta;py+=.09*delta;phase=(left-delta)*4.28;
    pace=clamp((left-delta)*1.4)
   }
   px+=pace*(.27*Math.cos(seed*9+time*.65));
   py+=pace*.38*Math.sin(seed*.31+time*.62);
   let D=Math.hypot(px-x,py-y);
   if(!visible(px,py,h+1.5,kind?2.1:1.2)||D<.46)continue;
   let head=angle+dir+.39*Math.cos(seed*.74)+.14*Math.sin(seed+clock*.736);
   if(pace>0){let aim=time>175?0:Math.PI;head+=pace*Math.atan2(Math.sin(aim-head),Math.cos(aim-head))}
   if(D<2.68){
    let push=clamp((1.24-D)/.71);
    px+=push*(px-x)/D*.49;py+=push*(py-y)/D*.49;
    if(!walk)head+=Math.atan2(Math.sin(Math.atan2(y-py,x-px)-head),Math.cos(Math.atan2(y-py,x-px)-head))*.54*clamp((2.68-D)*.69);
   }
   let zref=floorAt(px,py,h);if(!Number.isFinite(zref))zref=h;
   let who=kind===1?seed%6:kind===2?6+seed%2:seed%22;
   const [_,ax,ay,bx,by,u0,off,dr,cx,cy,base,h0]=walkers[who];
   let orient=Math.atan2((by-ay)*dr,(bx-ax)*dr),turn=head-orient;
   gl.uniform4f(tf,Math.cos(turn),Math.sin(turn),px-cx,py-cy);
   gl.uniform2f(pv,cx,cy);gl.uniform2f(axl,Math.cos(orient),Math.sin(orient));
   const style=kind?1:[2,6,9,14,18,20].includes(who)?3:[0,2,4,0,2,6,0,5,2][seed%9];
   gl.uniform4f(ps,pace>.09?phase:-100-style,h0,base,zref+.012);
   let fine=D<(opt.quality?9.7:5.5)&&tf===uTf;
   renderBatch(...dyn[kind?250+who:(fine?200:70)+who])
  }
 };
 if(opt.gather){
   const time=g?.t??(-8);
   if(time<218)group(113,-28.1,-7.2,grade(-28.1,-7.2),-.95,7,Math.min(100,(218-time)*5));
   // Arrive from the far end of the street, without a single mass appearance
   for(let [id,tx,ty,t0,ang] of [[113,-19,2,-3,-1.1],[111,-21,-5,10,-1.26],[110,-30,4,29,-1.19],[111,-29,-15,41,-1.32],[110,-13,4,54,-1.46],[110,3,-10,66,-1.3],[111,-5,9,78,-.91],[111,12,3,94,.22],[112,9,-8,105,.82]]){
     let u=clamp((time-t0+17)/17),v=clamp((time-188-(t0%34))/25);
     if(!u||v>=1)continue;
     const distance=(1-u)*35+v*35,a=tx+distance,b=ty-.09*distance;
     group(id,a,b,grade(a,b)+.024,ang,12,Math.round((u<.15?u/.15:v>.87?(1-v)/.13:1)*100),u<1||v>0?1+distance:0)
   }
   if(time>=-18&&time<230){
    for(let j=0;j<(opt.quality?24:12);j++){
      let f=((time+19)*2.66+j*5.96)%72;let dir=j%3!==0?-1:1;
      let a=dir===1?f-39:34-f,b=(j%4)*1.26+(j%2===0?-13:2)+.39*Math.sin(j+f*.19);
      if(a>26&&j%2)continue;if(b>0&&a< -31)b-=2.91*clamp((-31-a)/3);
      squad(10+(j*5)%22,a,b,grade(a,b),dir>0?0:Math.PI,f*4.42+j,1)
    }
   }
 }
 if(nowGame())for(let e of g.open){
   const p=eventPos(e),orient=-p.d;
   if(!visible(p.u,p.v,p.w,9)||Math.hypot(p.u-x,p.v-y)>175&&idx!==4)continue;
   let large=['traffic','road','ramp','north','march'].includes(e.id);
   group(e.id==='family'?115:large&&!e.assisted?112:(!e.assisted&&['driver','press'].includes(e.id)?114:113),p.u,p.v,p.w+.029,orient);
 }
 gl.uniform4f(ps,0,0,0,0);gl.uniform4f(tf,1,0,0,0);gl.uniform2f(pv,0,0)
}
function stopped(road){
 return nowGame()&&game.open.some(e=>road===0&&e.id==='road'||road===1&&['traffic','injured'].includes(e.id))
}
