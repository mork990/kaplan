// who stands where: turns the game's people into crowd entries
const civil=s=>{const w=(s*7919%100)<38,l=w?crowd.women:crowd.men;return l[(s*31+7)%l.length]},squadBody=s=>crowd.police[[0,1,3,0,2,1,0,3][s%8]];
// what people do while they stand, and what they hold: 1 flag, 2 placard, 3 phone
const STANCE=[['idle',0],['flag',1],['talk',0],['film',3],['idle2',0],['flag2',1],['clap',0],['flag',2],['angry',0],['flag',1],['fist',0],['text',3],['cheer2',0],['hips',0],['flag2',2],['listen',0],['call',3],['talk2',0],['flag',1],['cheer',0],['film',3],['wave',0]];
const HOT=[['angry',0],['fist',0],['flag2',1],['angry2',0],['cheer2',0],['fist',0],['angry',0]];
function stand(px,py,pz,yaw,seed,time){const heat=nowGame()?game.mood??.2:.3,pick=(seed*7919%97)/97,[clip,held]=pick<(heat-.24)*1.25?HOT[seed%HOT.length]:heat<.2&&pick>.86?['talk',0]:STANCE[(seed*13+5)%STANCE.length];const l=watchMe(px,py,seed,held);if(l){yaw+=Math.atan2(Math.sin(l[0]-yaw),Math.cos(l[0]-yaw))*l[1];if(l[1]>.7){crowd.add(civil(seed),px,py,pz,yaw,'film',time+seed*1.37,seed,3);return}}crowd.add(civil(seed),px,py,pz,yaw,clip,time+seed*1.37,seed,held)}
// at the bus stops and on the corners of the outer streets somebody always waits, mostly over a phone
const WAITS=[['text',3],['idle',0],['call',3],['idle2',0],['listen',0],['text',3],['talk',0],['hips',0]];
function castWaiting(visible){waitAt.forEach(([a,b,h],i)=>{const d=Math.hypot(a-x,b-y);if(d>150||d<.5||!visible(a,b,h+1,1.3))return;const s=i*31+11,w=WAITS[(i*5+3)%8];crowd.add(civil(s),a,b,h,s*1.7+.25*Math.sin(clock*.23+i),w[0],clock+s*1.3,s,w[1])})}
function unit11(id,px,py,pz,yaw,phase,move){
 if(id<10){const s=id*5+Math.round(Math.abs(px*3+py*7))%9;crowd.add(squadBody(id+Math.round(Math.abs(px+py))),px,py,pz,yaw,move>.05?'walk':['idle','hips','listen','idle2'][(s+id)%4],move>.05?phase/4.3:clock+s*2.3,s+40)}
 else{const s=id*17+Math.round(Math.abs(px*5+py*3))%3;if(move>.05)crowd.add(civil(id*17),px,py,pz,yaw,'walk',phase/4.3,id*17,0);else stand(px,py,pz,yaw,s,clock)}
}
function streetCast(visible,tf,pv,ps,axl){

 const g=game;if(castMode!==1){gl.uniform4f(tf,1,0,0,0);gl.uniform4f(ps,0,0,0,0);gl.uniform2f(pv,0,0);
 if(visible(-49,5,3,20))renderBatch(dyn[120][0],castMode?postOnly:dyn[120][1])}if(mode==='tour'&&!proof)return;
 const squad=(id,px,py,zref,ang,phase,move)=>{
  if(castMode){if(castMode===1&&Math.hypot(x-px,y-py)>.6){const f=floorAt(px,py,zref);unit11(id,px,py,Number.isFinite(f)?f:zref,ang,phase,move)}return}
  if(!visible(px,py,zref+1,2)||Math.hypot(x-px,y-py)>(opt.quality?98:60)||Math.hypot(x-px,y-py)<.65)return;
  let [_,ax,ay,bx,by,u,off,dir,cx,cy,base,h]=id>9?walkers[id-10]:troops[id],a=Math.atan2((by-ay)*dir,(bx-ax)*dir);
  if(tf!==uTf&&footIndex<12&&Math.hypot(px-x,py-y)<9){nearbyFeet[footIndex++]=px;nearbyFeet[footIndex++]=py}
  let fv=floorAt(px,py,zref),delta=ang-a;
  if(!Number.isFinite(fv))fv=zref;
  gl.uniform4f(tf,Math.cos(delta),Math.sin(delta),px-cx,py-cy);
  gl.uniform2f(pv,cx,cy);gl.uniform2f(axl,Math.cos(a),Math.sin(a));
  gl.uniform4f(ps,move<.05?(id===10?-102:id===1?-107:id===3?-106:-100):phase,h,base,fv+.012);renderBatch(...dyn[Math.hypot(x-px,y-py)<(opt.quality?26:12)?(id>9?190+id:230+id):(id>9?walkers[id-10][0]:100+id)])
 };
 extraStreet(visible,tf,pv,ps,axl,squad);if(proof)return;extraPublic(visible,squad);if(castMode===1){pushers.length=0;if(ride?.live&&ride.a!==undefined)for(const d of [0,3,6,9,12]){const q=along(ride.road,Math.min(ride.L,ride.s+d));pushers.push([q[0],q[1],1.9])}castEscorts();castHunt();castFlare();castSuspects();castTakes();castCarers();castFallen();castHalt();castRails();castCheck();castSitters();castWaiting(visible)}else if(!castMode&&nowGame()&&idx!==4)escorts.forEach((m,i)=>squad(i,m.x,m.y,z-1.675,m.t,m.phase,m.walk));
 // A small office staff, two aides, and six pairs of mobile responders
 if(visible(-56,5,3,12)){
  for(let [id,a,b,ang] of [[1,-53.86,5.98,3.3],[0,-59.42,4.11,.5],[3,-57.91,6.03,1.72],[0,-51.3,7.53,-1.25]]){
    squad(id,a,b,grade(a,b),ang+.11*Math.sin(clock*.71+a),0,0)
  }
  if(nowGame()){
    let angle=Math.atan2(y-6.47,x+47.51);
    if(castMode===1&&!(g.t>=52)){const near=Math.hypot(x+47.51,y-6.47),wait=g.brief&&g.prep===undefined&&g.t<10;crowd.add(crowd.ids.indexOf('f2'),-47.51,6.47,grade(-47.51,6.47),near<9?angle:3.44+.16*Math.sin(clock),near<4.6?(wait?'talk':'listen'):near<22&&wait?'wave':'text',clock,97,near>=4.6&&!(near<22&&wait)?3:0)}
    else if(!castMode)squad(10,-47.51,6.47,grade(-47.51,6.47),angle,0,0)
  }
 }
 // the teams. Old phones without the night renderer see two officers for each
 if(castMode===1){castForces();castTable();castDeputy()}else if(!castMode&&nowGame())units.forEach((u,i)=>{if(!KIND(i).foot)return;const [a,b,c,ang,d,moving]=unitPose(i);for(let k=0;k<2;k++){const r=k?.48:-.48;squad([2,3,4,1][(i+k)%4],a-r*Math.sin(ang)+(i%3-1)*1.2,b+r*Math.cos(ang),c,ang,d*4.22+k*3,moving)}});
 const group=(id,a,b,h,angle,r=8,pct=100,walk=0)=>{
  if(!visible(a,b,h+1,r)||Math.hypot(x-a,y-b)>173&&idx!==4)return;
  let range=Math.hypot(x-a,y-b);
  if(castMode===(casting[id]?2:1))return;
  if(!castMode&&(range>(opt.quality?30:17)||idx===4||id===115)||!casting[id]){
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
   if(castMode){const s=i*23+id;[px,py]=aside(px,py);pace>.09?crowd.add(civil(s),px,py,zref,head,'walk',phase/4.3,s,s%4===0?1:0):stand(px,py,zref,head,s,clock);continue}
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
 if(nowGame()){if(castMode===1)castScenes();
  if(castMode===1){for(const e of g.open)castLot(e,cases[e.id].crowd?giveOf(e):null);for(const l of leaving)castLot(l,l.give,l)}
 }
 if(castMode!==1){gl.uniform4f(ps,0,0,0,0);gl.uniform4f(tf,1,0,0,0);gl.uniform2f(pv,0,0)}
}
function stopped(road){
 if(!nowGame())return false;if(road<2&&(mobHere(road+1)||game.early))return true;return game.open.some(e=>road===0&&(e.id==='block_s'||e.id==='reopen')||road===1&&e.id==='block_n')||road===0&&!!game.shut||road===1&&!!game.shutN
}
