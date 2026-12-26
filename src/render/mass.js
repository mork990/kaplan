// The mass: some fifteen hundred people who fill the junction. Close to you they are whole bodies; further off each one is a picture
// of a body, taken from eight sides when the game loads, so the whole far crowd is a single call.
const MASS_STAGE=[9.2,-29],MASS_POSES=['idle','fist','flag','walk'];
let mass=null;
// far through the glasses those you look at are whole people too; the cameras on the tablet have eyes of their own
const shotNow11=()=>castMode===1&&feeding11;let feeding11=false;
// the other places that fill up while a call is open: the highway, both ways, and the two ramps. blocks: right from, to, ahead from, to, how close they stand, how many
const MASS_AREAS=[null,
 {cases:['block_s'],point:6,blocks:[[-9.2,10.6,3.4,10.5,.74,130,0],[-9.2,10.6,10.5,22,.95,130,1],[-6,11,22,40,1.35,110,2]],fires:[[-4.4,9.4],[6.6,14.5],[1.5,27]]},
 {cases:['block_n'],point:7,blocks:[[-9.2,10.6,3.4,10.5,.78,120,0],[-9.2,10.6,10.5,22,1.0,115,1],[-7,11,22,38,1.4,90,2]],fires:[[-4.4,9.4],[6.2,17]]},
 {run:1,cases:['breach_s','cannon'],point:4,blocks:[[-4.6,4.8,3.3,12,.74,80,0],[-10,6,12,32,.98,90,1]],fires:[]},
 {run:1,cases:['breach_n'],point:5,blocks:[[-4.8,4.8,3.3,12,.76,72,0],[-9,9,12,34,1.02,90,1]],fires:[]}];
const mobSpot=(p,r,f)=>[p.u+Math.sin(p.d)*f+Math.cos(p.d)*r,p.v+Math.cos(p.d)*f-Math.sin(p.d)*r];
// from when and until when each of them is there; they come when the call opens and drift away when it is closed
function mobWindow(k){
 if(!nowGame())return null;const g=game,m=g.mob||(g.mob={}),A=MASS_AREAS[k],open=g.open.some(e=>A.cases.includes(e.id)),p=points[A.point];
 if(open&&(!m[k]||m[k][1]<1e8))m[k]=[g.t-(Math.hypot(p.u-x,p.v-y)>60?16:1),1e9,freshGive()];if(!open&&m[k]&&m[k][1]>1e8)m[k][1]=g.t+.5;
 if(m[k]?.[2]?.stay&&g.t>212){m[k][2].stay=0;m[k][1]=g.t}return m[k]&&(m[k][2]?.stay||g.t<m[k][1]+22)?m[k]:null
}
const mobHere=k=>{const w=nowGame()&&game.mob?.[k];return !!w&&(!!w[2]?.stay||game.t<w[1]+11)};
// bonfires on the asphalt: where, and how high they burn
const burning={fire_car:[[-3.4,8.4,.86],[-3.0,10.0,.98]],spread:[[2.6,8.2,-.15]],generator:[[2.9,7.4,-.05]]};
function bonfires(){const o=[];if(!nowGame())return o;for(const k of [1,2]){const w=mobWindow(k);if(!w)continue;const A=MASS_AREAS[k],p=points[A.point];for(const [r,f] of A.fires){const [a,b]=mobSpot(p,r,f);if(Math.hypot(a-x,b-y)<190)o.push([a,b,p.w,clamp((game.t-w[0]-4)/8)*clamp((w[1]+14-game.t)/8)])}}
 for(const e of game.open){for(const [i,q] of (burning[e.id]||[]).entries()){const p=eventPos(e),[a,b]=mobSpot(p,q[0],q[1]);if(Math.hypot(a-x,b-y)>230)continue;const f=floorAt(a,b,p.w);o.push([a,b,(Number.isFinite(f)?f:p.w)+q[2],(.55+.45*clamp((game.t-e.start)/8))*(1-.75*clamp(e.work/e.need)),e.id,i])}}return o}
// where they stand: thick in front of the stage, thinner behind, with a lane kept open for ambulances
function massPlaces(){
 let s=20261219;const r=()=>{s=Math.imul(s,1664525)+1013904223>>>0;return s/4294967296},list=[],grid=new Map,near=new Map,body=(a,b,id)=>{const c=Math.floor(a/2.6),d=Math.floor(b/2.6),l=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)l.push(...near.get((c+i)*4096+d+j)||[]);let v=civil(id);for(let k=1;k<9&&l.includes(v);k++)v=civil(id+k*13);const q=c*4096+d;if(!near.has(q))near.set(q,[]);near.get(q).push(v);return v},key=(a,b)=>Math.floor(a/1.5)*4096+Math.floor(b/1.5),taken=(a,b,g)=>{const i=Math.floor(a/1.5),j=Math.floor(b/1.5);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const q of grid.get((i+u)*4096+j+v)||[])if(Math.hypot(q[0]-a,q[1]-b)<Math.max(g,q[2]))return true;return false},hold=(a,b,g)=>{const k=key(a,b);if(!grid.has(k))grid.set(k,[]);grid.get(k).push([a,b,g])};
 // those who already have a place of their own
 for(const [id,tx,ty,ang] of [[113,-28.1,-7.2,-.95],[113,-19,2,-1.1],[111,-21,-5,-1.26],[110,-30,4,-1.19],[111,-29,-15,-1.32],[110,-13,4,-1.46],[110,3,-10,-1.3],[111,-5,9,-.91],[111,12,3,.22],[112,9,-8,.82]]){const c=Math.cos(ang),n=Math.sin(ang);(casting[id]||[]).forEach(([u,v],i)=>{const e=(i*17+id*29)%137;hold(tx+c*u-n*v+.19*Math.sin(e*4.1),ty+n*u+c*v+.18*Math.cos(e*9.7),.62)})}
 for(let j=0;j<128;j++){const b=2.53*j,at=j%3===0;hold(at?2+Math.sin(b)*5.6:-12+Math.cos(b)*13.2,at?40+Math.sin(4.77*j)*44:13.6+Math.sin(b*.91)*3.6,.6)}
 const ramp=(a,b,v)=>clamp((v-a)/(b-a)),want=(a,b)=>{const d=Math.hypot(a-MASS_STAGE[0],b-MASS_STAGE[1]);return Math.exp(-Math.pow(d/50,3))*ramp(-29,-15,a)*(b>8?ramp(-17,-8,a)*ramp(24,14,a):1)*(a>28?.55:1)};
 const free=(a,b)=>Math.abs(b+10.6)>1.45&&Math.hypot(a,b-1.8)>4.4&&b>MASS_STAGE[1]+4.2&&!(b<-23.2&&a<1.5)&&towers.every(t=>Math.hypot(a-t[0],b-t[1])>3.3)&&thingsInfo.cars.every(q=>Math.hypot(a-q[0],b-q[1])>2.9)&&[[.4,0],[-.4,0],[0,.4],[0,-.4]].every(([u,v])=>Number.isFinite(floorAt(a+u,b+v,grade(a,b))));
 for(let k=0;k<150000&&list.length<2150;k++){
  const a=-29+r()*77,b=-26+r()*92,w=want(a,b);if(r()>w)continue;const gap=.56+.62*Math.pow(1-w,1.4)+.12*r();if(taken(a,b,gap)||!free(a,b))continue;hold(a,b,gap);
  const z0=floorAt(a,b,grade(a,b)),north=b>16||r()<.22,dir=(north?1.5708:0)+(r()-.5)*.3,far=30,z1=grade(a+far*Math.cos(dir),b+far*Math.sin(dir)),id=list.length*31+7;
  const roll=r(),[clip,held]=roll<.14?['flag',1]:roll<.19?['flag2',1]:roll<.26?['flag2',2]:roll<.39?['film',3]:roll<.47?['clap',0]:roll<.55?['fist',0]:roll<.61?['cheer2',0]:roll<.67?['cheer',0]:roll<.77?['listen',0]:roll<.86?['idle2',0]:roll<.92?['hips',0]:['talk',0];
  const early=1-Math.exp(-Math.pow(Math.hypot(a-MASS_STAGE[0],b-MASS_STAGE[1])/30,2)),long_=r()<.13;
  list.push({a,b,z:z0,yaw:Math.atan2(MASS_STAGE[1]-b,MASS_STAGE[0]-a)+(r()-.5)*(r()<.16?3.4:.55),dir,z1,from:-27+30*early+46*Math.pow(r(),1.6),to:long_?120+66*r():86+54*Math.pow(r(),.8),v:body(a,b,id),clip,held,pose:held===1||held===2?2:['fist','cheer','cheer2','clap'].includes(clip)?1:0,seed:id%977+r(),size:.955+.085*r(),on:r(),area:0})
 }
 for(let k=1;k<MASS_AREAS.length;k++){const A=MASS_AREAS[k],p=points[A.point],along=Math.atan2(Math.cos(p.d),Math.sin(p.d)),fires=A.fires.map(q=>mobSpot(p,...q)),back_=ahead(k,30),mouth=k<3?mobSpot(p,-11,k===1?34:48):null;
  for(const [r0,r1,f0,f1,gap,want_,wave] of A.blocks)for(let q=0,m=0;q<want_*60&&m<want_;q++){
   const u=r0+r()*(r1-r0),f=f0+r()*(f1-f0),[a,b]=mobSpot(p,u,f);if(taken(a,b,gap*(.85+.3*r()))||fires.some(e=>Math.hypot(e[0]-a,e[1]-b)<2.1))continue;const z0=floorAt(a,b,p.w);if(!Number.isFinite(z0)||[[.4,0],[-.4,0],[0,.4],[0,-.4]].some(([i,j])=>!Number.isFinite(floorAt(a+i,b+j,p.w))))continue;hold(a,b,gap);m++;
   const roll=r(),[clip,held]=roll<.22?['flag',1]:roll<.30?['flag2',1]:roll<.35?['flag2',2]:roll<.44?['film',3]:roll<.52?['clap',0]:roll<.62?['fist',0]:roll<.70?['angry',0]:roll<.76?['cheer2',0]:roll<.86?['idle2',0]:roll<.93?['hips',0]:['talk',0],near=fires.find(e=>Math.hypot(e[0]-a,e[1]-b)<5);
   const back=r()<(f>3?.62:.3),yaw=near&&r()<.6?Math.atan2(near[1]-b,near[0]-a):along+(back?Math.PI:0)+(r()-.5)*(r()<.25?2.6:.7),id=list.length*31+7;
   list.push({a,b,r:u,f,z:z0,yaw,dir:mouth?Math.atan2(mouth[1]-b,mouth[0]-a)+(r()-.5)*.12:along+(r()-.5)*.2,z1:back_,from:(k<3?[0,10,21]:[0,5,0])[wave]+(k<3?7:3.5)*r(),to:6*r(),v:body(a,b,id),clip,held,pose:held===1||held===2?2:['fist','cheer2','clap','angry'].includes(clip)?1:0,seed:id%977+r(),size:.955+.085*r(),on:r(),area:k})}}
 return list
}
function createMass(people,shared){
 const {bodies,bake}=people.atlas(MASS_POSES),list=massPlaces(),n=list.length,F=new Float32Array(n*14),B=new Uint8Array(F.buffer);
 list.sort((p,q)=>p.on-q.on);      // so that a weak phone can stop half way
 list.forEach((p,i)=>{const o=i*14;F.set([p.a,p.b,p.z,p.yaw,p.from,p.to,p.dir,p.z1,Math.max(0,bodies.indexOf(p.v)),p.pose,p.seed,p.size+p.area*10],o);const c=people.dress(p.v,p.seed);B.set([...c[0],c[1]?235:0,...c[2],c[3]?220:0],o*4+48)});
 const vs=uniforms+shared.light+`@@file:src/shaders/night/mass.vert@@`.replaceAll('BODIES',String(bodies.length)),prog=shader(vs.replace(shared.light,''),uniforms+shared.light+`@@file:src/shaders/night/mass.frag@@`),L=Object.fromEntries(['thin','tick','when','near_','roar','ground','me','means[0]','people_','cover','win3[0]','torch','give[0]','site[0]','lane[0]','skip','aim','shut_'].map(k=>[k,gl.getUniformLocation(prog,k)]));
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,F,gl.STATIC_DRAW);
 for(let i=0;i<3;i++)gl.vertexAttribPointer(i,4,gl.FLOAT,false,56,i*16);for(let i=0;i<2;i++)gl.vertexAttribPointer(3+i,4,gl.UNSIGNED_BYTE,true,56,48+i*4);for(let i=0;i<5;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null);
 bake(31);gl.useProgram(prog);gl.uniform1i(L.people_,31);gl.uniform2fv(L['means[0]'],people.means(bodies));
 const time=()=>nowGame()?game.t:mode==='home'?52:52,shown=()=>opt.gather&&!proof&&night>.3,part=()=>opt.quality&&tier<2?n:Math.floor(n*.55),reach=()=>opt.quality&&tier<2?12.5:8.5;let roar=0;
 // whoever is close enough becomes a whole person; the flags of the rest are real flags
 const win=new Float32Array(15).fill(9),NEVER=1e6,give=new Float32Array(20),aim=new Float32Array(4),site=new Float32Array(20),lane=new Float32Array(15);win[0]=win[1]=0;
 for(let k=1;k<5;k++){const p=points[MASS_AREAS[k].point];site.set([p.u,p.v,Math.sin(p.d),Math.cos(p.d)],k*4);lane.set([LANES[k][0]??99,...fallOf(k)],k*3)}
 const sight={id:'',k:0,at:0,v:null};
 function cast(){
  if(!shown())return;const t=time(),R=reach(),m=part(),gone_=thinned(),wet_=nowGame()?rainNow():0,fx=Math.sin(yaw),fy=Math.cos(yaw),far=opt.quality&&tier<2?72:46;{const s=shotNow11()?0:zoom11<.62?clamp(R/zoom11,R,42):0;aim.set([fx,fy,Math.cos(Math.atan(.581*zoom11*cv.width/cv.height)+.07),s])}for(let k=1;k<5;k++){const w=mobWindow(k);win[k*3]=w?w[0]:NEVER;win[k*3+1]=w?Math.min(w[1],NEVER):NEVER;win[k*3+2]=MASS_AREAS[k].run?3.6:9;const v=w?.[2];give.set(v?[v.back,v.out,v.run||(v.press||0)*.45,SQUEEZE[k]]:[0,0,0,1],k*4);if(v){v.was=v.seen??v.back;v.seen=v.back}}
  flow?.cast(R*.84,far);
  // nobody stays between the commander and what he came to see: those who wander about leave the middle open
  let see=null;if(nowGame()&&!ride){let best=15;for(const e of game.open){const p=eventPos(e),d=Math.hypot(p.u-x,p.v-y);if(d<best&&d>2.6&&Math.abs(p.w-z+1.675)<2.5){best=d;see=[(p.u-x)/d,(p.v-y)/d,d,e.id]}}}
  {const dt=clamp(clock-sight.at,0,.2);sight.at=clock;if(see&&sight.id!==see[3]&&sight.k<=0)sight.id=see[3];const same=see&&sight.id===see[3];sight.k=clamp(sight.k+(same?dt*.9:-dt*1.3));if(same)sight.v=see;see=sight.k>0?sight.v:null}
  for(let i=0;i<m;i++){
   const p=list[i];if(p.seed===skipSeed||p.seed===blaze.skip)continue;const A3=p.area*3,u=clamp((t-p.from-win[A3])/win[A3+2]),mob_=p.area&&u>=1?game?.mob?.[p.area]?.[2]:null,S=mob_&&(mob_.back>0||mob_.out>.04||mob_.press>.01)?crowdSpot(p,mob_):null,v=S?S[5]:p.area?0:clamp((t-p.to-win[A3+1])/9);if(u<=0||v>=1||p.area&&win[A3]>1e5)continue;const off=S?S[4]:30*(1-u+v),gait=u<1&&win[A3+2]<9||mob_?.run&&v>0?'run':'walk';let a=S?S[0]:p.a+off*Math.cos(p.dir),b=S?S[1]:p.b+off*Math.sin(p.dir);const d=Math.hypot(a-x,b-y);const N=aim[3]>0&&d<aim[3]&&(a-x)*aim[0]+(b-y)*aim[1]>d*aim[2]?aim[3]:R;const shut=wet_>.1&&d>=N&&d<36&&!p.held&&!p.area&&brolly(p.seed|0,wet_);if(d>far||d>=N&&(!(p.held===1||p.held===2||shut)||(a-x)*fx+(b-y)*fy<-2||!p.area&&(p.seed*.4142)%1<gone_))continue;const c=S?S[2]:p.area?p.z:p.z+(p.z1-p.z)*off/30,yaw=S&&S[3]!==null?S[3]:!S&&off>.01?p.dir+(v>0?0:Math.PI):p.yaw+.12*Math.sin(clock*.31+p.seed);
   if(d>=N){crowd.add(p.v,a,b,c,yaw,shut?off?'walkumb':'umb':off?gait:p.clip,off?off:clock+p.seed*1.37,p.seed|0,shut?8:p.held,p.size,null,true);continue}
   if(nowGame()&&carAt(a,b))continue;
   // people step aside for the commander
   const room_=ride?.live?.9:p.held===1?2.5:1.45;if(d<room_){const k=(room_-d)*.9/Math.max(d,.05);a+=(a-x)*k;b+=(b-y)*k}else if(pushers.length&&d<14)[a,b]=aside(a,b);
   if(see&&!p.area){const s=(a-x)*see[0]+(b-y)*see[1],q=(b-y)*see[0]-(a-x)*see[1],wide=.80+.07*s+.75*wet_*clamp((5-s)/2);if(s>.2&&s<see[2]+1&&Math.abs(q)<wide+1){const k=sight.k*sight.k*(3-2*sight.k)*clamp(s/.9)*clamp((see[2]+1-s)/1.5)*clamp((15-see[2])/3),side=q<0?-1:1,to=wide+Math.abs(q)*(1/(wide+1)),m=(to-Math.abs(q))*k*side;a-=see[1]*m;b+=see[0]*m}}
   if(!off&&!torches()){const l=watchMe(a,b,p.seed|0,p.held);if(l){const w=yaw+Math.atan2(Math.sin(l[0]-yaw),Math.cos(l[0]-yaw))*l[1],f=floorAt(a,b,c);crowd.add(p.v,a,b,Number.isFinite(f)?f:c,w,l[1]>.7?'film':p.clip,clock+p.seed*1.37,p.seed|0,l[1]>.7?3:0,p.size);continue}}
   const lamp=p.held===0&&(p.seed*13|0)%10<4&&torches()>.4,f=floorAt(a,b,c),fist=!lamp&&roar>.4&&p.held===0&&(p.seed*7|0)%10<6,push_=!off&&S&&S[6]>.30&&p.held!==1&&p.held!==2?['push','angry','push','push','fist'][p.seed%5|0]:null;crowd.add(p.v,a,b,Number.isFinite(f)?f:c,yaw,off?gait:push_||(lamp?'film':fist?'fist':p.clip),off?off:clock+p.seed*1.37,p.seed|0,push_?0:lamp?3:p.held,p.size)
  }
 }
 flow=createFlow(people,bodies);
 function draw(c,m,cover,shade=false){
  if(!shown())return;const want=typeof chantNow!=='undefined'&&chantNow?1:0;if(!m&&!shade)roar+=(want-roar)*.06;
  gl.useProgram(prog);gl.bindVertexArray(vao);gl.uniform1f(L.tick,clock);gl.uniform1f(L.when,time());gl.uniform1f(L.near_,reach());gl.uniform2f(L.skip,skipSeed,blaze.skip);gl.uniform4fv(L.aim,aim);gl.uniform3f(L.shut_,...(keepOut[0]||[0,0,0]));gl.uniform1f(L.roar,roar);gl.uniform1f(L.thin,thinned());gl.uniform2f(L.me,x,y);gl.uniform1f(L.cover,cover?1:0);gl.uniform3fv(L['win3[0]'],win);gl.uniform4fv(L['give[0]'],give);gl.uniform4fv(L['site[0]'],site);gl.uniform3fv(L['lane[0]'],lane);
  if(shade===true){gl.uniform1f(L.ground,1);gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.SRC_COLOR);gl.depthMask(false);gl.drawArraysInstanced(gl.TRIANGLES,0,6,part());flow?.draw();gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);return}
  gl.uniform1f(L.torch,torches());if(shade===2){gl.uniform1f(L.ground,2);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.drawArraysInstanced(gl.TRIANGLES,0,6,part());gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);return}
  gl.uniform1f(L.ground,0);if(cover)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.drawArraysInstanced(gl.TRIANGLES,0,6,part());flow?.draw();if(cover)gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.bindVertexArray(null);people.stats.calls+=m?1:2;people.stats.tris+=part()*4
 }
 return {prog,cast,draw,list,get size(){return n}}
}
