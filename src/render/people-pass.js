 function walkersPass(visible,tf=uTf,pv=uPivot,ps=poseLoc,axl=axisLoc){
 streetCast(visible,tf,pv,ps,axl);if(castMode===2||!visible(2,30,0,128))return;
 for(let [id,ax,ay,bx,by,u,off,dir,px,py,z0,h,speed] of walkers){
  let dx=bx-ax,dy=by-ay,length=Math.hypot(dx,dy);
  dx/=length;dy/=length;
  let travel=clock*speed,dist=(travel+length*(dir>0?u:2-u))%(2*length);
  let course=dist<length?1:-1,rt=course>0?dist:length*2-dist;
  let wx=ax+dx*rt-dy*off,wy=ay+dy*rt+dx*off;
  [wx,wy]=skirt(wx,wy,dx,dy);
  if(tf!==uTf&&footIndex<12&&Math.hypot(x-wx,y-wy)<19){nearbyFeet[footIndex++]=wx;nearbyFeet[footIndex++]=wy}
  if(!visible(wx,wy,1,3)||Math.hypot(x-wx,y-wy)>135&&idx!==4)continue;
  let curb=floorAt(wx,wy,grade(wx,wy)),height=Number.isFinite(curb)?curb:grade(wx,wy);
  const turn=smoothStep(length-.56,length+.56,dist)+smoothStep(2*length-.56,2*length+.56,dist)+smoothStep(-.56,.56,dist)-1;
  const angle=Math.PI*(turn+(dir<0?1:0)),phase=(travel/(1.46*h))*6.283185+id*2.39;
  if(castMode){crowd.add(civil(id*7+3),wx,wy,height,course>0?Math.atan2(dy,dx):Math.atan2(-dy,-dx),'walk',phase/6.283185*1.46*h,id*7+3,id%5===0?1:0);continue}
  gl.uniform4f(tf,Math.cos(angle),Math.sin(angle),wx-px,wy-py);
  gl.uniform2f(pv,px,py);
  gl.uniform2f(axl,dx*dir,dy*dir);
  gl.uniform4f(ps,phase,h,z0,height+.012);
  renderBatch(...dyn[Math.hypot(x-wx,y-wy)<(opt.quality?23:11)?id+130:id])
 }
 if(!castMode)gl.uniform4f(ps,0,0,0,0);
 }
 function smoothStep(a,b,d){let v=Math.max(0,Math.min(1,(d-a)/(b-a)));return v*v*(3-2*v)}
 function drawScene(sn,cs,sp,cp,h,w){
 gl.uniform4f(uTf,1,0,0,0);gl.uniform2f(uPivot,0,0);gl.uniform1f(uClock,clock);
 const hw=Math.hypot(1,w),hh=Math.hypot(1,h);
 function visible(px,py,pz,r){
  if(idx===4)return true;
  const X=px-x,Y=py-y,Z=pz-z,D=X*sn+Y*cs,F=D*cp+Z*sp;
  return F>=-r&&Math.abs(X*cs-Y*sn)<=F*w+r*hw&&Math.abs(Z*cp-D*sp)<=F*h+r*hh
 }
 if(idx===4)renderBatch(0,stat);else{
 // pieces that follow each other in the list are drawn together; whatever is nearer goes first, so that it hides the rest
 let begin=0,length=0,near=1e9;const runs=[],close=()=>{if(length)runs.push([near,begin,length]);length=0;near=1e9};
 for(let [offset,n,X,Y,Z,r,reach,old] of cells){
  if(old&&castMode)break;                       // the old trees come last; the night draws its own
  if(visible(X,Y,Z,r)&&(!castMode||Math.hypot(X-x,Y-y)-r<(mirrorNow?Math.min(reach*.35,r>55?1e4:110):reach*(opt.quality?1:.7)))){const d=Math.max(0,Math.hypot(X-x,Y-y,Z-z)-r);if(length>9000&&Math.abs(d-near)>30)close();if(!length)begin=offset;length+=n;near=Math.min(near,d)}
  else if(length&&castMode&&n<1500)length+=n;   // cheaper to draw a small hidden piece than to start a new call
  else close();
 }
 close();runs.sort((a,b)=>a[0]-b[0]);for(const q of runs)renderBatch(q[1],q[2])
 }
 if(!castMode)renderBatch(...paneRun);
 if(!castMode&&opt.gather&&visible(0,114,1,47))renderBatch(dyn[27][0],portion(27,nowGame()?Math.min((game.t+3)/80,(224-game.t)/31):1));
 walkersPass(visible);for(let [id,road,x0,y0,z0,initial,speed,lane] of mot){
  let tab=routes[road],train=road===2;if(!train&&castMode===2)continue;      // at night the highway's cars are drawn with the other vehicles
  gl.uniform2f(uPivot,x0,y0);
  for(let k=0;k<(train?1:9)&&!mirrorNow;k++){
   let sy=((y0+speed*clock+4320+360+80*k+Math.sin(k*17+id)*14)%720+720)%720-360;
   if(train){sy=((y0+speed*railClock()+410)%820)-410;if(railHeld!==null&&Math.abs(sy+100)<75&&nowGame()&&game.open.some(e=>e.id==='tracks'))sy=-178}      // stopped when the line is searched
   if(!train&&stopped(road)){
    let dir=road===0?1:-1;sy=(road===0?-254:134)+dir*(k*10+(id%3)*1.45);
   }
   let sx=interp(tab,sy)+lane;
   if(!visible(sx,sy,-9,train?44:4))continue;
   if(!train&&Math.hypot(sx-x,sy-y)<3.15&&z<-6)continue;
   let a=Math.atan2(2*Math.sign(speed),(interp(tab,sy+1)-interp(tab,sy-1))*Math.sign(speed))-initial;
   gl.uniform4f(uTf,Math.cos(a),Math.sin(a),sx-x0,sy-y0);
   renderBatch(...dyn[id])
  }
 }
 }
 let spotName='';
 function refreshSpot(){
 if(idx===4)return;
 let n=idx;
 if(Math.hypot(x-views[idx][0],y-views[idx][1])>29){
 if(x>198){
 let off=(Math.floor((345-y)*3)*2200+Math.floor((x+260)*3))*4,g=pixels[off+1],b=pixels[off+2];
 n=b&&z< -8?b+11:g==1?11:g==2?14:g>2?16:10;
 }else n=z< -3&&x<100?15:(x<5&&y>78&&y<145)?7:y>62&&x<90?3:y< -45?8:x< -82?5:x< -48?1:x>52?17:0;
 }
 spotName=names[n]
 }
 let mw=0,mh=0,rw=0,rh=0,rendered=0,meterTime=performance.now();
