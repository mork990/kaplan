// A crowd gives way, and you see it. The line goes forward one step at a time, the first rows fall back before it, people leave through
// the opening that was kept for them, riders move in ahead of the line, and water comes down at the feet of the first row.
const GIVE={block_s:7.2,block_n:7.2,breach_s:1.5,breach_n:1.5,cannon:.8,stones:2.9,arrest:1.5,bridge:1.5,car_mob:1.5,counter:1.1,van_mob:1.6},STRIDE=.72;
const steady=(v,to,by)=>v+clamp(to-v,-by,by),areaOf=id=>MASS_AREAS.findIndex(A=>A&&A.cases.includes(id)),freshGive=()=>({line:0,back:0,out:0,walk:0,horse:0,water:0,run:0,press:0,shut:0});
// how hard both sides lean on the line, and the waves that run along it: metres to the right, 0 to 1
const surge=(r,k=0)=>clamp(1.5*Math.sin(clock*1.15+r*.36+k)*Math.sin(clock*.43+k*1.7+.6)+.1);
const leans=(v,r)=>(v?.press||0)*Math.max(v.shut||0,clamp((Math.abs(r)-1.9)/.7));
// what is known about one call: metres the line went, metres the crowd fell back, how much of it has left
function giveOf(e){const k=areaOf(e.id);if(k>0){mobWindow(k);const m=game.mob[k];return m[2]||(m[2]=freshGive())}return e.give||(e.give=freshGive())}
let stepSaid=-99;
// ---- somebody goes down between the line and the crowd. Everything stops until you say something, and then she is brought back behind the line
function goDown(e,v){
 const p=eventPos(e),side=(game.seed+e.id.length)%2?1:-1,r=side*.95,f=2.35+v.line+.80,[a,b]=spotOf(p,r,f),h=floorAt(a,b,p.w);if(!Number.isFinite(h)){e.fell={done:1};return}
 e.fell={a,b,h,r,at:clock,t:game.t,d:p.d,seed:930+(game.seed*3+e.id.length)%20};e.fell.v=crowd.women[e.fell.seed%crowd.women.length];const T=talkOf(e);T.next=0;T.said=null;if((sayEl.dataset.for||'').startsWith('line'))drop('line');nearby('מהקהל','עצרו! נפלה פה אישה!',2600);streetVoice('מהקהל','עצרו! נפלה פה אישה!',[a,b])
}
const DOWN=[['עצור! הקו עוצר. שניים מרימים אותה, חובש אליי','הקו עצר, והאישה יצאה על הרגליים'],['להרים אותה תוך כדי תנועה','הרימו אותה, אבל מהר ובכוח'],['להמשיך. הקהל ירים אותה','קו שלא עוצר כשמישהו על הרצפה דורך עליו']];
function liftUp(e,i){
 const g=game,F=e.fell;if(!F||F.done)return;F.done=1;F.halt=g.t+(i===0?2.6:.8);g.lessons=(g.lessons||[]).concat([[minutes(g.t),'קצין הקו',DOWN[i][0],DOWN[i][1],i?1:0]]);
 if(i===0){calm(-.035);hurt(g,0,-3,0)}else if(i===1)e.harm+=.35;else{calm(.05);hurt(g,1.4,3.5,0);g.toll.civ++;(e.hits||(e.hits=[0,0]))[1]++;hurtSaid=clock}
 const c=careFor(e,false);if(c)Object.assign(c,{seed:F.seed,v:F.v,from:[F.a,F.b,F.h],slow:i===2?.62:1.1});tx10('מד״א',i===2?'קודקוד ממד״א. האישה שנפלה נדרכה. יד שבורה, מפנים אותה.':'קודקוד ממד״א. האישה שנפלה אצלנו. בהכרה, מטפלים בה.','fell'+e.id,i===2?1:0);setTimeout(()=>{if(nowGame()&&game===g)note(DOWN[i][1],3600)},2200);cache()
}
function castFallen(){
 if(!nowGame())return;
 for(const e of game.open){const F=e.fell;if(!F||F.done||F.a===undefined)continue;pushers.push([F.a,F.b,1.05]);const back=Math.atan2(-Math.cos(F.d),-Math.sin(F.d)),side=[Math.cos(F.d),-Math.sin(F.d)];
  crowd.add(F.v,F.a,F.b,F.h,back+.5,'floor',clock+3,F.seed,0);
  for(const s of [0,1]){const A=F.a+side[0]*(s?.74:-.70)+Math.sin(F.d)*(s?.12:-.30),B=F.b+side[1]*(s?.74:-.70)+Math.cos(F.d)*(s?.12:-.30),q=floorAt(A,B,F.h),to=Math.atan2(F.b-B,F.a-A);if(Number.isFinite(q))crowd.add(s?crowd.men[(F.seed*3+2)%crowd.men.length]:crowd.police[2],A,B,q,s?back+.4*Math.sin(clock*2):to,s?'wave':'text',clock+s,F.seed+30+s,0)}}
}
function giveStep(dt){
 const g=game;if(!g||!dt)return;
 for(const [id,q] of rings){if(!g.open.some(e=>e.id===id)){q.k-=dt*.28;if(q.k<=0)rings.delete(id)}}
 for(const e of g.open){
  const o=scenes[e.id]?.cordon;if(o){e.ring=steady(e.ring||0,e.crew.some(q=>q.landed)||e.reply===0?1:0,dt*.085);const [a,b]=spotOf(eventPos(e),o[0],o[1]);if(e.ring>.01)rings.set(e.id,{a,b,R:o[2]+.75,k:clamp(e.ring*1.7)})}
  if(!cases[e.id].crowd)continue;const v=giveOf(e),here=present(e)[0]>0,m=here?acting(e):0,k=clamp(e.work/e.need),most=GIVE[e.id]||1.4;
  const F=e.fell,wait_=F&&(!F.done||F.halt>g.t);if(F&&!F.done){if(clock<F.at)F.at=clock;if(clock-F.at>17)liftUp(e,1)}else if(!F&&m===2&&v.press>.9&&v.line>.7&&areaOf(e.id)>0&&!cases[e.id].sit&&dist(e)<34)goDown(e,v);
  const go_=!wait_&&(m>=2&&m<5||m===6&&k>.62),to=go_?Math.max(v.line,Math.min(most,Math.floor((most*(.22+k)+.02)/STRIDE)*STRIDE)):v.line,was=v.line;
  v.line=steady(v.line,to,dt*.52);v.walk=v.line>was+1e-5?1:0;
  v.horse=steady(v.horse,m===3?1:0,dt*.19);v.water=steady(v.water,m===4?1:0,dt*.17);
  v.back=steady(v.back,v.line+Math.max(m>=2&&m<5?.35:0,3.6*v.horse,5.4*v.water),dt*.95);v.out=steady(v.out,here?k:0,v.out>k?0:dt*.040);
  const hot=clamp(((g.mood??.2)-.40)/.28);v.press=steady(v.press||0,here&&v.horse<.05&&v.water<.05?(wait_?.12:m===2?1:m===6?.2:m===5?hot*.5:hot*.85):0,dt*.33);v.shut=steady(v.shut||0,m===2&&!cases[e.id].sit?1:0,dt*.5);
  if(v.walk&&clock-stepSaid>13&&dist(e)<34&&!talking()){stepSaid=clock;const p=eventPos(e);speakUp('קצין הקו',['קו, קדימה. צעד. צעד. עצור.','מתקדמים ביחד. אף אחד לא רץ.','צעד קדימה. מגינים למעלה.'][Math.floor(clock)%3],2600,[p.u+2.7*Math.cos(p.d),p.v-2.7*Math.sin(p.d)])}
 }
 keepOut.length=0;for(const q of rings.values())keepOut.push([q.a,q.b,q.R*q.k*(2-q.k)]);      // the street closes again slowly
 // a call that is over: whoever is still there goes home, or stays on the road if it was lost
 for(const k of [1,2,3,4]){const m=g.mob?.[k],v=m?.[2];if(!v||m[1]>1e8)continue;v.walk=0;v.press=steady(v.press||0,0,dt*.6);v.shut=steady(v.shut||0,0,dt*.5);v.horse=steady(v.horse,0,dt*.19);v.water=steady(v.water,0,dt*.5);if(!v.stay)v.out=steady(v.out,1,dt*(v.run?.085:.045))}
 for(const l of leaving)if(l.give){l.give.walk=0;if(l.ok)l.give.out=steady(l.give.out,1,dt*.045)}
}
// one of them: how far he is on his way out, 0 to 1
const outOf=(seed,v)=>{const t=seed*.7548;return clamp((v.out-.04-.35*(t-Math.floor(t)))/.61)};
// the two openings on the sides of the line, and how the ground falls ahead. The same numbers go to the shader of the far crowd
const LANES=[null,[-12.6],[-11.4],[],[]],SQUEEZE=[1,1,1,.3,.6];
let laneFall=null;
function ahead(k,to){const p=points[MASS_AREAS[k].point];let h=p.w;for(let f=0;Math.abs(f)<=Math.abs(to);f+=Math.sign(to)){const r=LANES[k][0]??0,q=floorAt(...mobSpot(p,r,f),h);if(Number.isFinite(q))h=q}return h}
const fallOf=k=>(laneFall||(laneFall=[0,1,2,3,4].map(k=>k?[50,-38].map(f=>ahead(k,f)-points[MASS_AREAS[k].point].w):[0,0])))[k];
// where somebody of an area stands now: place, heading, metres walked, and whether he walks
function crowdSpot(q,v){
 const A=q.area,p=points[MASS_AREAS[A].point],n=outOf(q.seed,v);let r=q.r,f=q.f,h=q.z,turn=null,go=0,shove=0;
 if(f>3.2){const s=v.back*(1+(SQUEEZE[A]-1)*clamp((f-3.3)/8));f+=s;if(v.back>v.was+1e-5&&q.on<.8)go=-s
  if(v.press>.01&&q.f<6.6&&n<=0){const c=leans(v,r)*clamp((6.6-q.f)/2.6),w=surge(r,A);f-=c*(.64+.4*(q.f-3.3)+.012*r*r+.17*w);shove=q.f<4.15?c*(.55+.45*w):0}}
 if(n>0){const w=50*n;go=w;
  if(v.run){f-=w*1.3;h+=fallOf(A)[1]*Math.max(0,-f/38);turn=Math.PI}
  else{const l=LANES[A][0],t=q.seed*.37,e=l===undefined?r:l+(t-Math.floor(t)-.5)*1.3,f0=f,dr=e-r,d=Math.hypot(dr,2);if(w<d){r+=dr*w/d;f+=2*w/d;turn=Math.atan2(dr,2)}else{r=e;f+=2+w-d;turn=0}h+=fallOf(A)[0]*clamp((f-f0)/50)}}
 const [a,b]=mobSpot(p,r,f);return [a,b,h,turn===null?null:Math.PI/2-(p.d+turn),go,n,shove]
}
// ---- a place that is closed: people are moved back to a circle, and then the tape goes round it, one post after another
const keepOut=[],rings=new Map,moved=(m,px,py,seed,wide=.6)=>{const a=px-m[0],b=py-m[1],r=Math.hypot(a,b);if(r>=m[2]*(1+wide))return null;const t=r>.3?Math.atan2(b,a):seed*2.4,k=m[2]+r*wide/(1+wide);return [m[0]+k*Math.cos(t),m[1]+k*Math.sin(t)]};
function tapeOf(e){const o=scenes[e.id]?.cordon;if(!o||!(e.ring>.5))return [];const p=eventPos(e),[a,b]=spotOf(p,o[0],o[1]),n=Math.round(2*Math.PI*o[2]/2.6),l=[];for(let i=0;i<Math.min(n,Math.ceil(n*(e.ring-.5)*2));i++){const t=i*2*Math.PI/n-p.d+.4,r=1.3/Math.sin(Math.PI/n);l.push([a+r*Math.cos(t),b+r*Math.sin(t),p.w,t+Math.PI/2+Math.PI/n])}return l}
// ---- the smaller crowds: a knot of people at a call, who fall back and go the other way
const LOTS={stones:110,bridge:110,arrest:111,car_mob:111,counter:110,van_mob:111};
function castLot(e,v,over){
 const s=scenes[e.id],p=points[cases[e.id].at],from=over?.ok===false;if(areaOf(e.id)>0||Math.hypot(p.u-x,p.v-y)>150)return;
 const put=(lot,r0,f0,share,face,shy)=>casting[lot].forEach(([u,w,,dir],i)=>{
  const seed=(i*17+lot*29+e.id.length*7)%137;if(seed%10>=share*10)return;const t=seed*.7548,n=shy?0:clamp(((v?.out||0)-.04-.6*(t-Math.floor(t)))/.36);if(n>=1)return;
  let r=r0+u,f=f0+w+(shy?0:v?.back||0),turn=face?Math.atan2(face[0]-r,face[1]-f):null,go=0;if(n>0){const a=(seed%2?1:-1)*(.35+.8*(seed%7)/7),l=30*n;r+=Math.sin(a)*l;f+=Math.cos(a)*l;turn=a;go=l}
  const [a,b]=spotOf(p,r,f),h=floorAt(a,b,p.w);if(!Number.isFinite(h)||Math.abs(h-p.w)>1.8||fixtures(a,b)||carAt(a,b)||Math.hypot(a-x,b-y)<.6)return;
  const yaw_=turn===null?-p.d+dir+.3*Math.cos(seed*.74)+.12*Math.sin(seed+clock*.7):Math.PI/2-(p.d+turn)+(n?0:.25*Math.sin(seed));
  if(n>0)crowd.add(civil(seed),a,b,h,yaw_,e.id==='stones'?'run':'walk',go+seed,seed,0);
  else if(v?.walk&&seed%5)crowd.add(civil(seed),a,b,h,yaw_,'walk',seed-(v.back||0),seed,0);
  else if(face)crowd.add(civil(seed),a,b,h,yaw_,['film','call','idle2','listen','film','hips','talk'][seed%7],clock+seed*1.37,seed,['film','call'].includes(['film','call','idle2','listen','film','hips','talk'][seed%7])?3:0);
  else stand(a,b,h,yaw_,seed,clock)});
 if(s.crowd&&!from)put(LOTS[e.id]||112,0,s.crowd,1,null,false);else if(s.crowd)put(LOTS[e.id]||112,0,s.crowd,.7,null,true);
 if(s.look)for(const [lot,r,f,share,to] of s.look)put(lot,r,f,share,to,true)
}
// ---- riders: behind the line until they are called, then side by side in front of it, forward and back
const rows=new Map;
function horseRow(e){
 let l=rows.get(e.id);if(l)return l;const p=eventPos(e),ok=r=>[-1.6,0,2.4,5].every(f=>{const [a,b]=spotOf(p,r,f),q=floorAt(a,b,p.w);return Number.isFinite(q)&&Math.abs(q-p.w)<1.6&&!fixtures(a,b)&&thingsInfo.trees.every(t=>Math.hypot(t[0]-a,t[1]-b)>2.6)}),c=[3.9,6.1,8.3,-3.9,-6.1,-8.3,1.7,-1.8].filter(ok),side=[1,-1].map(s=>c.filter(r=>r*s>0)).sort((a,b)=>b.length-a.length);
 l=[...side[0],...side[1]].slice(0,3).sort((a,b)=>a-b);while(l.length<3)l.push((l.at(-1)??-2.1)+2.1);rows.set(e.id,l);return l
}
function rideAt(e,i){
 const p=eventPos(e),v=cases[e.id].crowd?giveOf(e):null,k=v?.horse||0,surge=k*(1-Math.cos(clock*.55+i*1.9))*.55,m=k*(5.3+(v?.line||0))+surge-.3*(i%2),r=horseRow(e)[i],[a,b]=spotOf(p,r,-1.5+m),f=floorAt(a,b,p.w);
 return [a,b,Math.atan2(Math.cos(p.d),Math.sin(p.d))+.05*Math.sin(clock*.2+i*2),m,k>.02,Number.isFinite(f)?f:p.w]
}
// ---- water: from the monitor on the roof to the ground in front of the first row, in bursts that sweep from side to side
function waterNow(){
 if(!nowGame())return null;const e=game.open.find(e=>cases[e.id].crowd&&(e.mode===4||giveOf(e).water>0));if(!e)return null;const v=giveOf(e);if(v.water<.56)return null;
 const q=fleetNow().find(q=>q.name==='cannon'&&!q.go);if(!q)return null;const p=eventPos(e),beat=(clock%8.4)/8.4,k=clamp((v.water-.55)/.4)*clamp(beat/.06)*clamp((.74-beat)/.07);
 const side=areaOf(e.id)===3?-1.9:0,r=side+(side?2.2:4.3)*Math.sin(clock*.41)+.7*Math.sin(clock*1.13),f=3.3+v.back-.7+.5*Math.sin(clock*.7),[a,b]=spotOf(p,r,f),h=floorAt(a,b,p.w),c=Math.cos(q.turn),s=Math.sin(q.turn),n=[q.a+c*2.9-s*.58,q.b+s*2.9+c*.58,q.h+3.46],to=[a,b,Number.isFinite(h)?h:p.w],l=Math.hypot(to[0]-n[0],to[1]-n[1]);
 if(l>70)return null;return {from:[n[0]+(to[0]-n[0])*.9/l,n[1]+(to[1]-n[1])*.9/l,n[2]+.05],to,k,len:l}
}
// the hiss of it, and the slap on the asphalt
let hissNode=null;
function waterAudio(t,quiet){
 const w=waterNow();if(!w&&!hissNode)return;const r=room();
 if(!hissNode){const R=soundCtx.sampleRate,b=soundCtx.createBuffer(1,R*3,R),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l+=(Math.random()*2-1-l)*.32;d[i]=l*(1+.35*Math.sin(i*.0011)*Math.sin(i*.00047))}for(let i=0;i<2000;i++){const k=i/2000;d[i]=d[i]*k+d[d.length-2000+i]*(1-k)}
  const s=soundCtx.createBufferSource(),f=r.node('BiquadFilter',{type:'bandpass',frequency:1900,Q:.45}),g=r.node('Gain',{gain:0}),p=r.node('StereoPanner',{});s.buffer=b;s.loop=true;s.connect(f).connect(g).connect(p).connect(master);s.start();hissNode={g,p,f}}
 const d=w?Math.min(Math.hypot(w.from[0]-x,w.from[1]-y),Math.hypot(w.to[0]-x,w.to[1]-y)):99;hissNode.g.gain.setTargetAtTime(w?.55*w.k*quiet/(1+.02*d*d*.35):0,t,.14);if(w){hissNode.p.pan.setTargetAtTime(.7*Math.sin(Math.atan2(w.to[0]-x,w.to[1]-y)-yaw),t,.2);hissNode.f.frequency.setTargetAtTime(1500+700*w.k,t,.2)}
}
