// What people do that you can see with your own eyes: flares that burn in somebody's hand, fireworks, stones in the air, an arrest walked to
// the van, somebody hurt and those who treat him, a line that stops the march. What is told on the radio happens here in the street.
const cycle=(on,off,seed)=>{const t=(clock+seed*3.7)%(on+off);return clamp(t/.9)*clamp((on-t)/1.6)};
// ---- those with a flare in the crowds of the ramps and the highway: area, right, ahead, how long after the crowd they come
const TORCH=[[3,-2.6,5.4,1.5],[3,3.1,8.6,5],[3,-.4,15,8],[4,2.4,5.6,1.5],[4,-3.2,9.4,5],[4,.8,17,8],[1,-3.4,6.6,4],[1,5.2,11.5,12],[1,.4,18.5,22],[2,3.2,6.8,4],[2,-4.6,12,12],[2,1,19,22]];
let suspectAt=-1,suspectX=0,suspectY=0,suspectList=[];
// everybody who can be pointed out: who he is, where he stands, what he holds
function suspects(){
 if(suspectAt===clock&&suspectX===x&&suspectY===y)return suspectList;suspectAt=clock;suspectX=x;suspectY=y;const o=[];if(!nowGame())return suspectList=o;const g=game,gone=g.picked||[];
 TORCH.forEach(([k,r,f,late],i)=>{const w=mobWindow(k),v=w?.[2],seed=1300+i*7;if(!w||w[1]<1e8||g.t<w[0]+late||v&&(v.run||v.out>.30+.16*(i%3))||gone.includes(seed)||g.search===0&&i%3===1)return;const p=points[MASS_AREAS[k].point],[a,b]=mobSpot(p,r,f+(v?.back||0)),h=floorAt(a,b,p.w);if(!Number.isFinite(h)||Math.hypot(a-x,b-y)>150)return;
  o.push({kind:'flare',seed,a,b,h,yaw:Math.atan2(-Math.cos(p.d),-Math.sin(p.d))+.4*Math.sin(clock*.3+i),v:crowd.men[(i*5+2)%crowd.men.length],k:cycle(17,6,i+1),area:k,top:null})});
 const e=g.open.find(e=>e.id==='fireworks');if(e&&e.work/e.need<.72){const p=eventPos(e);[[7.6,9.4],[5.9,9.9],[8.9,8.2]].forEach(([r,f],i)=>{const seed=1400+i*7,[a,b]=spotOf(p,r,f),h=floorAt(a,b,p.w);if(!gone.includes(seed)&&Number.isFinite(h))o.push({kind:'rocket',seed,a,b,h,yaw:i?Math.atan2(BOX_(p)[1]-b,BOX_(p)[0]-a):Math.atan2(-Math.cos(p.d),-Math.sin(p.d)),v:crowd.men[(i*7+5)%crowd.men.length],k:0,id:'fireworks',clip:['cheer2','hips','film'][i],held:i===2?3:0})})}
 return suspectList=o
}
const BOX_=p=>spotOf(p,6.8,8.7);
// all the flares that burn now: place of the tip, how strong, the nearest first
function flaresNow(){
 const o=[];if(blaze.who)o.push([...flareTip(),burnPower()]);const H=nowGame()&&game.hunt;if(H&&(H.got===undefined||clock-H.got<2.5))o.push([H.a+.42*Math.cos(H.yaw),H.b+.42*Math.sin(H.yaw),H.z+1.63,huntBurn(H)]);
 for(const s of suspects())if(s.kind==='flare'&&s.k>.02)o.push([s.a+.42*Math.cos(s.yaw),s.b+.42*Math.sin(s.yaw),s.h+1.63,s.k*(.85+.1*Math.sin(clock*23+s.seed))]);
 if(nowGame())for(const e of game.open){const l=GROUND_FLARES[e.id];if(l){const p=eventPos(e);if(Math.hypot(p.u-x,p.v-y)<120)for(const [r,f] of l){const [a,b]=spotOf(p,r,f),h=floorAt(a,b,p.w);if(Number.isFinite(h))o.push([a,b,h+.10,.55+.2*Math.sin(clock*19+r)])}}}
 {const e=nowGame()&&game.open.find(e=>e.id==='fireworks'),k=clamp(1-(clock-salvoAt_)/.9);if(e&&k>.03){const p=eventPos(e),q=BOX_(p);o.push([q[0],q[1],p.w+.42,.8*k])}}
 return o.filter(q=>q[3]>.03).map(q=>[Math.hypot(q[0]-x,q[1]-y),q]).sort((a,b)=>a[0]-b[0]).slice(0,6).map(q=>q[1])
}
const GROUND_FLARES={arrest:[[2.6,5.2]],stones:[[-3.6,6.8]],van_mob:[[3.4,7.6]]},huntBurn=H=>H.got!==undefined?clamp(1-(clock-H.got)/2):cycle(11,3.5,H.seed%5)*(.86+.1*Math.sin(clock*21));
function castSuspects(){for(const s of suspects()){if(Math.hypot(s.a-x,s.b-y)<.8)continue;crowd.add(s.v,s.a,s.b,s.h,s.yaw,s.kind==='flare'?(s.k>.05?'flag':'idle2'):s.clip,clock+s.seed,s.seed,s.kind==='flare'?(s.k>.05?6:5):s.held||0,0,s.top)}}
// ---- somebody is taken: two come up to him, and walk him away behind the line
const takes=[];
function take(a,b,h,v,seed,yaw_,to,late=0,top=null){takes.push({a,b,h,v,seed,yaw:yaw_,to,at:clock-late,top});if(takes.length>5)takes.shift()}
// from the air: the operator frames every heat source he sees, and a touch on one sends detectives to it. l is the lens, places in parts of the picture
function framed(l,wide=16/9){
 if(!nowGame()||!l.eye)return [];const keep=[x,y];[x,y]=l.v;const list=suspects();[x,y]=keep;const [X,Y,Z,Q,P]=l.v,k=l.wide||.60,sn=Math.sin(Q),cs=Math.cos(Q),sp=Math.sin(P),cp=Math.cos(P);
 return list.filter(s=>s.kind==='rocket'||s.k>.25).map(s=>{const a=s.a-X,b=s.b-Y,c=s.h+1.2-Z,w=(a*sn+b*cs)*cp+c*sp;return {s,u:.5+.5*(a*cs-b*sn)/(w*k*wide),v:.5-.5*(-(a*sn+b*cs)*sp+c*cp)/(w*k),w}}).filter(q=>q.w>2&&q.u>.03&&q.u<.97&&q.v>.05&&q.v<.92)
}
function markFromAir(l,u,v){const q=framed(l).map(q=>[Math.hypot((q.u-u)*16/9,q.v-v),q.s]).sort((a,b)=>a[0]-b[0])[0];if(!q||q[0]>.11)return false;const keep=[x,y];[x,y]=l.v;suspectAt=-1;const done=pickOut({x:q[1].a,y:q[1].b,seed:q[1].seed},l.eye);[x,y]=keep;suspectAt=-1;return done}
function pickOut(p,eye){
 const s=nowGame()&&suspects().find(s=>s.seed===p.seed&&Math.hypot(s.a-p.x,s.b-p.y)<1.3);if(!s)return false;const g=game;(g.picked||(g.picked=[])).push(s.seed);suspectAt=-1;
 const q=s.area?points[MASS_AREAS[s.area].point]:eventPos({id:s.id}),to=spotOf(q,s.area?1.5:6,-26),e=g.open.find(e=>s.area?MASS_AREAS[s.area].cases.includes(e.id):e.id===s.id);take(s.a,s.b,s.h,s.v,s.seed,s.yaw,to);signal(1);try{navigator.vibrate?.([18,40,18])}catch{}
 g.spotted=(g.spotted||0)+1;g.help++;tx10(eye?eye==='heli'?'מסוק':'רחפן':'קודקוד',(eye?'בילוש, מהאוויר. ':'בילוש מקודקוד. ')+(s.kind==='flare'?'אבוקה ביד, ':'מפעיל הזיקוקים, ')+whereIs(s.a,s.b)+'. לקחת אותו.','pick'+s.seed);tx10('בילוש',['רואים. ניגשים אליו מאחור.','קיבלתי, עליו.','יש קשר עין. הוא יוצא איתנו.'][s.seed%3],'pickb'+s.seed,1);
 setTimeout(()=>{if(!nowGame()||game!==g)return;g.toll.held++;const hot=(g.mood??.2)>.6;calm(hot?.012:-.02);if(e){e.work+=s.kind==='rocket'?4:2.4}note(hot?'הוא אצלנו. הקהל סביבו מתעצבן':s.kind==='rocket'?'הוא אצלנו, והארגז נשאר בלי מפעיל':'הוא אצלנו. אבוקה אחת פחות',3800);cache();if(scope11)scope(false)},7600);
 cache();return true
}
function castTakes(){
 for(let i=takes.length-1;i>=0;i--){const T=takes[i],t=clock-T.at,d=Math.hypot(T.to[0]-T.a,T.to[1]-T.b),dx=(T.to[0]-T.a)/d,dy=(T.to[1]-T.b)/d,go=t>9,w=go?Math.min(d,(t-9)*1.35):0;if(t>9+d/1.35+.5){takes.splice(i,1);continue}if(Math.hypot(T.a-x,T.b-y)>150)continue;
  const a=T.a+dx*w,b=T.b+dy*w,f=floorAt(a,b,T.h);if(Number.isFinite(f)&&go)T.hh=f;const h=T.hh??T.h,along_=Math.atan2(dy,dx);pushers.push([a,b]);crowd.add(T.v,a,b,h,go?along_:T.yaw,go?'walk':t>5?'hips':'idle2',go?w:clock,T.seed,0,0,T.top);
  for(const s of [0,1]){const r=(s?1:-1)*.66,u=Math.max(0,1-t/5.6)*9,A=a-dy*r+dx*u,B=b+dx*r+dy*u,q=floorAt(A,B,h);pushers.push([A,B]);crowd.add(s?crowd.police[4]:crowd.men[(T.seed+3)%crowd.men.length],A,B,Number.isFinite(q)?q:h,go?along_:Math.atan2(b-B,a-A),u>.02||go?'walk':s?'talk':'listen',u>.02?-u:go?w+s:clock+s*3,T.seed+31+s,0,0,s?null:POLICEVEST)}}
}
// arrests at a line are seen as well: one after the other they are led to the back
function leadAway(e,n){const p=eventPos(e);if(Math.hypot(p.u-x,p.v-y)>120)return;for(let i=0;i<Math.min(3,n);i++){const [a,b]=spotOf(p,-2.2+i*2.2,2.6),h=floorAt(a,b,p.w);if(!Number.isFinite(h))continue;const id=e.id.length*13+i*7;take(a,b,h,crowd.men[id%crowd.men.length],id,p.d,spotOf(p,-3+i*2.4,-30),9-i*3.5)}}
// ---- somebody is hurt: he sits down, medics come running, and after a while he is wheeled to the ambulance
const carers=[];
function careFor(e,cop){const p=eventPos(e);if(Math.hypot(p.u-x,p.v-y)>120||carers.length>2)return;let a,b,h=NaN;for(const f of [-2.6,-4.2,-6,-8]){for(const r of [3.6,-3.4,2.2,-2.2]){[a,b]=spotOf(p,r,f);h=floorAt(a,b,p.w);if(Number.isFinite(h)&&!fixtures(a,b)&&!carAt(a,b)&&carers.every(c=>Math.hypot(c.a-a,c.b-b)>1.8))break;h=NaN}if(Number.isFinite(h))break}if(!Number.isFinite(h))return;const c={a,b,h,d:p.d,at:clock,cop,seed:60+(game.toll.cop*3+game.toll.civ*5)%40};carers.push(c);return c}
const careAt=c=>{const t=clock-c.at,w=Math.max(0,t-24)*1.25;return [c.a-Math.sin(c.d)*w,c.b-Math.cos(c.d)*w,w,t]};
function castCarers(){
 for(let i=carers.length-1;i>=0;i--){const c=carers[i],[a,b,w,t]=careAt(c);if(w>26){carers.splice(i,1);continue}const f=floorAt(a,b,c.h);if(Number.isFinite(f))c.h=f;else if(w){carers.splice(i,1);continue}const back=Math.atan2(-Math.cos(c.d),-Math.sin(c.d));pushers.push([a,b]);
  // whoever went down before the line walks out on her own feet, with an officer at her elbow
  const L=c.from?Math.hypot(c.a-c.from[0],c.b-c.from[1]):0,s_=c.from?Math.max(0,t-.9)*c.slow:0;if(c.from&&s_<L){const k=s_/L,A=c.from[0]+(c.a-c.from[0])*k,B=c.from[1]+(c.b-c.from[1])*k,q=floorAt(A,B,c.from[2]),to=Math.atan2(c.b-c.from[1],c.a-c.from[0]);pushers.push([A,B,.95]);if(Number.isFinite(q)){crowd.add(c.v,A,B,q,to,s_>0?'walk':'floor',s_>0?s_:clock+3,c.seed,0);crowd.add(crowd.police[2],A-Math.sin(to)*.46,B+Math.cos(to)*.46,q,to,s_>0?'walk':'hips',s_>0?s_+.4:clock,c.seed+30,0)}}
  else crowd.add(c.cop?crowd.police[4]:c.v??civil(c.seed),a,b,c.h+(w?.03:-.02),back,'slump',clock+2,c.seed,0,0,null);
  for(const s of [0,1]){const u=Math.max(0,1-(t-1.4)/4.2)*13,r=s?.75:-.75,A=a+Math.cos(c.d)*r-Math.sin(c.d)*(u+(w?.55:-.35)),B=b-Math.sin(c.d)*r-Math.cos(c.d)*(u+(w?.55:-.35)),q=floorAt(A,B,c.h);if(!Number.isFinite(q))continue;crowd.add(s?crowd.women[(c.seed+2)%crowd.women.length]:crowd.men[(c.seed*3+1)%crowd.men.length],A,B,q,w||u<.02&&0?back:u>.02?Math.PI/2-c.d:Math.atan2(b-B,a-A),w?'walk':u>.02?'run':s?'talk':'listen',w?w+s:u>.02?-u:clock+s*2,c.seed+41+s,0,0,MEDIC)}}
}
function careThings(put){for(const c of carers){const [a,b,w]=careAt(c);put(w?'wheel':'seat',a,b,c.h,Math.atan2(-Math.cos(c.d),-Math.sin(c.d)))}const e=nowGame()&&game.open.find(e=>e.id==='fireworks');if(e){const p=eventPos(e),q=BOX_(p);put('bag',q[0],q[1],p.w,.4)}}
// ---- those who sit across the road with their arms linked. They get up when they are talked to, or are carried away one by one
const gone11=e=>Object.keys(e.sat||{}).length,sitRows=new Map;
function sitPlan(id){
 let l=sitRows.get(id);if(l)return l;const p=eventPos({id}),n=cases[id].sit,w=Math.ceil(n/2),busy=(scenes[id]?.people||[]).map(q=>[q[1],q[2]]);l=[];
 for(let i=0;i<n;i++){const row=i<w?0:1,j=row?i-w:i,r=(j-(w-1)/2)*.70+row*.35+.05*Math.sin(i*2.3),f=1.95+row*.86+.06*Math.sin(i*5.1),[a,b]=spotOf(p,r,f),h=floorAt(a,b,p.w);if(Number.isFinite(h)&&!busy.some(q=>Math.hypot(q[0]-r,q[1]-f)<.52))l.push({i,r,f,a,b,h,seed:500+i*11+id.length*3})}
 l.sort((a,b)=>Math.abs(b.r)-Math.abs(a.r)+.8*Math.sin(b.i*7)-.8*Math.sin(a.i*7));sitRows.set(id,l);return l
}
function sitStep(){for(const e of game.open){if(!cases[e.id].sit)continue;const l=sitPlan(e.id),n=Math.min(l.length,Math.floor(e.work/e.need*l.length/.84)),sat=e.sat||(e.sat={});for(let j=0;j<n;j++)if(!sat[l[j].i]){sat[l[j].i]=[+game.t.toFixed(2),acting(e)===6?1:0];break}}}
function castSitters(){
 if(!nowGame())return;const all=[...game.open.filter(e=>cases[e.id].sit).map(e=>[e.id,e.sat||{},null]),...leaving.filter(l=>cases[l.id].sit&&l.ok).map(l=>[l.id,l.sat||{},l.t])];
 for(const [id,sat,end] of all){const p=eventPos({id});if(Math.hypot(p.u-x,p.v-y)>120)continue;const face=Math.atan2(-Math.cos(p.d),-Math.sin(p.d)),to_=Math.atan2(Math.cos(p.d),Math.sin(p.d));
  sitPlan(id).forEach((q,j)=>{const v=civil(q.seed);let s=sat[q.i];if(!s&&end!==null)s=[end+(j%5)*.5,0];
   if(!s||game.t<s[0]){pushers.push([q.a,q.b]);crowd.add(v,q.a,q.b,q.h,face+.16*Math.sin(q.seed),'floor',clock+q.seed*1.3,q.seed);return}
   const t=(game.t-s[0])/pace,sd=q.r<0?-1:1;
   if(!s[1]){const w=Math.max(0,t-.6)*1.25;if(w>17)return;const d=Math.min(1,w/9),r=q.r+sd*(w<9?w*.92:8.3+(w-9)*.3),f=q.f+(w<9?w*.12:1.1+(w-9)*.95),[a,b]=spotOf(p,r,f),h=floorAt(a,b,q.h);if(!Number.isFinite(h))return;crowd.add(v,a,b,h,Math.atan2(Math.cos(p.d)*(w<9?.12:.95)-Math.sin(p.d)*sd*(w<9?.92:.3),Math.sin(p.d)*(w<9?.12:.95)+Math.cos(p.d)*sd*(w<9?.92:.3)),w?'walk':'listen',w||clock,q.seed);return}
   // two come, take him under the arms, turn him round and draw him backwards through the line
   const R=sd*(5.2+(j%4)*.95),F=-12.5-Math.floor(j/4)*1.15,L=Math.hypot(R-q.r,F-q.f),go=clamp((t-5)*.92,0,L),k=go/L,r=q.r+(R-q.r)*k,f=q.f+(F-q.f)*k,[a,b]=spotOf(p,r,f),h0=floorAt(a,b,q.h),h=Number.isFinite(h0)?h0:q.h,way=Math.PI/2-(p.d+Math.atan2(R-q.r,F-q.f)),turn_=clamp((t-3.6)/1.4),back=way+Math.PI,done=go>=L,since=t-5-L/.92;
   if(since>95)return;const yaw_=t<3.6?face:face+Math.atan2(Math.sin(back-face),Math.cos(back-face))*turn_*turn_*(3-2*turn_);pushers.push([a,b,1.0]);crowd.add(v,a,b,h,done?to_+.5*sd:yaw_,t<3.6||done?'floor':'hauled',clock+q.seed,q.seed);
   for(const s_ of [1,-1]){const c=Math.cos(yaw_),e=Math.sin(yaw_),ox=t<3.4?.0:-.84,oy=.56*s_,A0=a+c*ox-e*oy,B0=b+e*ox+c*oy;let A=A0,B=B0,Y=t<3.4?Math.atan2(b-B0,a-A0):yaw_+Math.PI,clip=s_>0?'walkhl':'walkhr',m=go;
    if(t<3){const u=(1-t/3)*3.1;A=A0-Math.sin(p.d)*u;B=B0-Math.cos(p.d)*u;Y=to_;clip='walk';m=-u}else if(t<5)m=0;
    if(done){const u=Math.max(0,since-1.2)*1.2;if(u>L-1)continue;A=A0-Math.cos(way)*u;B=B0-Math.sin(way)*u;Y=way+Math.PI;clip=u?'walk':'idle2';m=u||clock}
    const H=floorAt(A,B,h);if(Math.hypot(A-x,B-y)<.6)continue;pushers.push([A,B]);crowd.add(crowd.police[s_>0?4:3],A,B,Number.isFinite(H)?H:h,Y,clip,m,q.seed+3+s_,0)}
  })}
}
// ---- the line that stops the march across the road, or two motorcycles before it
const HALT=[167,-31.4,-.36];
const halted=()=>nowGame()&&game.march===0&&game.t>game.marchAt+5&&game.t<game.marchAt+82;
function castHalt(){if(!halted()||Math.hypot(HALT[0]-x,HALT[1]-y)>150)return;const [a0,b0,t]=HALT,c=Math.cos(t),s=Math.sin(t);for(let i=0;i<20;i++){const r=(i-9.5)*1.12,a=a0-s*r+.12*(i%2),b=b0+c*r,h=floorAt(a,b,-.9);if(!Number.isFinite(h)||Math.hypot(a-x,b-y)<.75||carAt(a,b))continue;pushers.push([a,b]);crowd.add(crowd.police[i%5===2?3:i%4===1?0:4],a,b,h,t+Math.PI+.1*Math.sin(clock*.4+i),['guard','idle','guard','hips','listen'][i%5],clock+i*2.7,940+i*3,0,0,i%3===0?OLIVE:null)}}
// passengers and demonstrators who walk on the rails under the station, and climb back to the platform as they are talked to
function castRails(){const e=nowGame()&&game.open.find(e=>e.id==='tracks');if(!e||Math.hypot(262-x,-95-y)>140)return;const k=e.work/e.need;for(let i=0;i<13;i++){const off=k>.18+i*.06,w=(clock*.8+i*4.7)%30,s=61+i*3,a=off?251.2-i*.55:259.4+(i%4)*1.55+.2*Math.sin(clock*.3+i),b=off?-91-i*1.9:-88-w-(i%3)*.8;crowd.add(civil(s),a,b,off?-10.85:-10.80,off?1.4+.5*Math.sin(i):Math.PI+.06*Math.sin(clock+i),off?['idle','idle2','text','listen'][i%4]:'walk',off?clock+i:w,s,i%3===1&&!off?3:i===4?1:0)}}
// the motorcycles that go before a march which got a way of its own
function leadBikes(){const g=nowGame()&&game;if(!g||g.march!==1||!flow||g.t>g.marchAt+70)return [];const W=flow.ways.east,s=(g.t-38)*1.55/pace+13,o=[];for(const k of [0,1]){const q=W[Math.min(W.length-4,Math.floor(s/2))],r=k?-1.7:1.7;o.push({name:'moto',i:94+k,k:4+k,a:q[0]-q[7]*r,b:q[1]+q[6]*r,h:q[2],turn:q[3],pic:8,power:.5,busy:true,go:1})}return o}
// bags are looked into on the way in: two lanes between fences, a queue that moves up, two officers at the end of each
const CHECK=[-66,-13.3],searching=()=>nowGame()&&game.search===0&&game.t>game.searchAt+3&&game.t<64;
function castCheck(){if(!searching()||Math.hypot(CHECK[0]-x,CHECK[1]-y)>120)return;for(const L of [0,1]){const q=(clock/8+L*.5)%1,n=Math.floor(clock/8+L*.5),up=clamp((q-.82)/.18),b=CHECK[1]+(L?1.15:-1.15);
  for(let j=0;j<7;j++){const s=300+((n+j)*7+L*31)%90,a=CHECK[0]-(j+1-up)*1.02,h=floorAt(a,b,3);if(!Number.isFinite(h)||Math.hypot(a-x,b-y)<.7)continue;pushers.push([a,b]);crowd.add(civil(s),a,b,h,.12*Math.sin(s),up>0&&up<1?'walk':j?['idle','text','listen','idle2','hips'][s%5]:'listen',up>0&&up<1?up*1.02:clock+s,s,(n+j)%6===2?1:0)}
  for(const k of [0,1]){const a=CHECK[0]+(k?1.15:.25),c=b+(k?.35:L?1.0:-1.0),h=floorAt(a,c,3);if(!Number.isFinite(h)||Math.hypot(a-x,c-y)<.7)continue;pushers.push([a,c]);crowd.add(crowd.police[k?0:4],a,c,h,k?Math.PI:L?-Math.PI/2-.5:Math.PI/2+.5,k?'talk':'listen',clock+k*3+L*5,960+k+L*2,0,0,k?null:OLIVE)}}}
function haltFences(){if(searching()){const o=[];for(const r of [-2.3,0,2.3])for(const f of [-1.4,-3.9]){const a=CHECK[0]+f,b=CHECK[1]+r,h=floorAt(a,b,3);if(Number.isFinite(h))o.push([a,b,h,0])}return o}
 if(!halted())return [];const [a0,b0,t]=HALT,c=Math.cos(t),s=Math.sin(t),o=[];for(let i=0;i<9;i++){const r=(i-4)*2.45,a=a0-1.1*c-s*r,b=b0-1.1*s+c*r,h=floorAt(a,b,-.9);if(Number.isFinite(h))o.push([a,b,h,t+Math.PI/2+.03*(i%2)])}return o}
// ---- things in the air: stones and bottles that fly at a line, and fireworks
const pebbles=[],shells=[];let pebbleAt=0,salvo=0,salvoAt=0,salvoAt_=-9,from_=null;
const FIRE_INK=[[1,.32,.16],[.35,.62,1],[1,.78,.34],[.36,1,.48],[1,.42,.86],[.95,.95,1]];
function launch11(a,b,h,o={}){const up=o.up??26+Math.random()*16,at=clock+(o.wait||0);shells.push({from:[a,b,h+.3],to:o.to||[a+(Math.random()-.5)*12,b+(Math.random()-.5)*12,h+up],at,fuse:o.fuse||1.25+up/60,ink:FIRE_INK[Math.floor(Math.random()*6)],seed:Math.random()*99,big:o.big||1});if(shells.length>14)shells.shift();hiss11(a,b,o.wait||0)}
function deedStep(){
 if(!nowGame()||paused()){pebbles.length=0;return}const g=game,t=g.t;
 // stones: where they are thrown, and at a line that is pushed hard
 if(clock>pebbleAt){pebbleAt=clock+.35+Math.random()*1.1;const e=g.open.find(e=>(e.id==='stones'||e.id==='bridge'||e.id==='car_mob'||(g.mood??.2)>.56&&cases[e.id].crowd&&e.mode>=2&&e.mode<5)&&dist(e)<110&&e.work/e.need<.85);
  if(e){const p=eventPos(e),r=(Math.random()-.5)*9,[a,b]=spotOf(p,r,9+Math.random()*7),[u,v]=spotOf(p,r*.7+(Math.random()-.5)*4,.4+Math.random()*2.2);pebbles.push({a,b,h:p.w+1.9,u,v,w:p.w+Math.random()*.9,at:clock,T:1.05+Math.random()*.5,up:2.6+Math.random()*2.2,glass:Math.random()<.3});if(pebbles.length>12)pebbles.shift()}}
 for(let i=pebbles.length-1;i>=0;i--){const q=pebbles[i];if(clock>q.at+q.T&&!q.hit){q.hit=1;knock(q.u,q.v,q.glass)}if(clock>q.at+q.T+2.5)pebbles.splice(i,1)}
 sitStep();
 // fireworks: from the box at a call, and now and then out of the crowd
 const e=g.open.find(e=>e.id==='fireworks');
 if(e){if((clock>salvoAt||salvoAt>clock+3)&&suspects().some(s=>s.kind==='rocket')){salvoAt=clock+1.1+Math.random()*1.5;salvoAt_=clock;const p=eventPos(e),q=BOX_(p),low=Math.random()<.34;low?launch11(q[0],q[1],p.w,{to:[...spotOf(p,(Math.random()-.5)*9,-1-Math.random()*4),p.w+2.4+Math.random()*4],fuse:.75,big:.5}):launch11(q[0],q[1],p.w)}
  if(heliOn()&&g.heli.said&&g.high===undefined&&t>e.start+11){g.heli.t=t+20;g.heli.said=false;tx10('מסוק','קודקוד ממסוק. הזיקוקים מתפוצצים לידי, אני מתרחק. אחזור כשיהיה בטוח.','helioff',1)}}
 else if(clock>salvoAt){if(salvo>0){salvo--;salvoAt=clock+.5+Math.random()*1.2;launch11(...from_)}else{const hot=t>52&&t<216&&(g.mood??.2)>.2&&opt.gather&&!(g.nofire&&t<g.nofire+34);salvoAt=clock+(hot?13+Math.random()*(46-34*(g.mood??.2)):8);if(hot&&!stagedAt){const k=[1,2,3,4].filter(mobHere),j=k.length&&Math.random()<.65?k[Math.floor(Math.random()*k.length)]:0,p=j&&points[MASS_AREAS[j].point],[a,b]=j?mobSpot(p,(Math.random()-.5)*8,10+Math.random()*10):[4+Math.random()*30,-4+Math.random()*30],h=floorAt(a,b,j?p.w:grade(a,b));if(Number.isFinite(h)&&(j||t<150)){from_=[a,b,h];salvo=2+Math.floor(Math.random()*4);salvoAt=clock+.1}}}}
 for(let i=shells.length-1;i>=0;i--){const s=shells[i],k=clock-s.at-s.fuse;if(k>=0&&!s.gone){s.gone=1;blaze.p=[...s.to];blaze.flash=clock;boom11(s)}if(k>3)shells.splice(i,1)}
}
// their sounds: a rocket that leaves, a burst that comes a little after its light, a stone on the asphalt
function hiss11(a,b,wait){if(!heardStreet())return;const c=soundCtx,t=c.currentTime+wait+Math.hypot(a-x,b-y)/340,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=noise;f.type='bandpass';f.Q.value=3;f.frequency.setValueAtTime(1300,t);f.frequency.exponentialRampToValueAtTime(3900,t+.8);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.5,t+.05);g.gain.exponentialRampToValueAtTime(.0001,t+.95);s.connect(f).connect(g).connect(placed(a,b,1.2));s.start(t,Math.random()*3,1)}
function boom11(s){const d=Math.hypot(s.to[0]-x,s.to[1]-y,s.to[2]-z);if(s.big<1)jolt(clamp(.8-d/34,0,.6));if(!heardStreet())return;const c=soundCtx,t=c.currentTime+d/340,to=placed(s.to[0],s.to[1],1.5+1.2*s.big);for(const [e,k,q,f0,f1] of [[0,1.3,.35,2600,90],[.05,.35,1.3,5200,900]]){const n=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();n.buffer=noise;f.type=e?'highpass':'lowpass';f.frequency.setValueAtTime(f0,t+e);f.frequency.exponentialRampToValueAtTime(f1,t+e+q);g.gain.setValueAtTime(.0001,t+e);g.gain.exponentialRampToValueAtTime(k*(e?.35:1),t+e+.006);g.gain.exponentialRampToValueAtTime(.0001,t+e+q);n.connect(f).connect(g).connect(to);n.start(t+e,Math.random()*2,q+.1)}}
function knock(a,b,glass){if(!heardStreet()||Math.hypot(a-x,b-y)>50)return;const c=soundCtx,t=c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=noise;f.type='bandpass';f.frequency.value=glass?5200:620;f.Q.value=glass?1.2:2.2;g.gain.setValueAtTime(glass?1:1.5,t);g.gain.exponentialRampToValueAtTime(.0001,t+(glass?.4:.09));s.connect(f).connect(g).connect(placed(a,b,1.4));s.start(t,Math.random()*3,.5)}
// ---- all of it as points of light or grit, over the finished picture
let deedGl=null;
function drawDeeds(h_,asp,sn,cs,sp,cp){
 if(!shells.length&&!pebbles.length)return;
 if(!deedGl){const p=shader(uniforms+`uniform vec4 a_,b_;uniform vec3 ink;uniform float kind,age,tall,seed;out vec4 col;float h1(float n){return fract(sin(n*12.9898+seed)*43758.5453);}
void main(){float i=float(gl_VertexID);vec3 p;float s=.05,k=1.;col=vec4(0.);
 if(kind<.5){float j=floor(i/30.),m=mod(i,30.),q=mod(m,6.),g=floor(m/6.)+(q==1.||q==4.||q==5.?1.:0.),e_=q==0.||q==1.||q==4.?-1.:1.;float u=h1(j)*2.-1.,w=h1(j+7.)*6.2832,r=sqrt(1.-u*u);vec3 d=vec3(cos(w)*r,sin(w)*r,u)*(.55+.55*h1(j+3.));
  float len=(.08+.07*age)*(.6+.8*h1(j+5.)),t=max(0.,age-g*len*.2),t2=t+.02;vec3 P=a_.xyz+d*b_.x*(1.-exp(-t*2.7))-vec3(0.,0.,1.7*t*t),Q=a_.xyz+d*b_.x*(1.-exp(-t2*2.7))-vec3(0.,0.,1.7*t2*t2);
  float life=1.5+.9*h1(j+11.);k=pow(max(0.,1.-age/life),1.4)*pow(1.-g/5.,1.3)*(age>1.?.35+.65*step(.45,h1(j+floor(age*15.))):1.);col=vec4(mix(ink,vec3(1.,.95,.85),exp(-age*4.-g*.5))*k*9.,1.);
  vec3 e=P-eye,f=Q-eye;float W=dot(e,front),V=dot(f,front);vec2 A=vec2(dot(e,side)/coeff.x,dot(e,up)/coeff.y),B=vec2(dot(f,side)/coeff.x,dot(f,up)/coeff.y);if(W<.3||V<.3){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 D=(B/V-A/W)*screen;D=length(D)>1e-4?normalize(D):vec2(0.,1.);float z_=max((.0045+.0009*b_.x)*screen.y/(W*coeff.y),.75)*(1.-g*.13);A+=vec2(-D.y,D.x)*e_*z_*2./screen*W;gl_Position=vec4(A,W*1.00025-.24,W);return;}
 else if(kind<1.5){float t=max(0.,age-i*.012);p=mix(a_.xyz,b_.xyz,1.-pow(1.-min(t,1.),1.7))+vec3(h1(i)-.5,h1(i+4.)-.5,-.3*h1(i+9.))*.016*i;k=exp(-i*.10);s=.05;col=vec4(vec3(1.,.62,.28)*k*7.,1.);}
 else{float t=age;p=mix(a_.xyz,b_.xyz,min(t,1.)+max(0.,t-1.)*.10)+vec3(0.,0.,tall*4.*t*(1.-t)*step(t,1.));s=.055;col=vec4(ink,1.);}
 vec3 e=p-eye;float w=dot(e,front);gl_Position=vec4(dot(e,side)/coeff.x,dot(e,up)/coeff.y,w*1.00025-.24,w);gl_PointSize=clamp(s*screen.y/(max(w,.1)*coeff.y),kind>1.5?2.:1.3,kind>1.5?30.:9.);}`,`in vec4 col;uniform float expo,kind;out vec4 color;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(kind<.5){color=vec4(col.rgb*expo,0.);return;}if(r>1.)discard;color=kind>1.5?vec4(col.rgb*expo,1.):vec4(col.rgb*expo*(exp(-r*4.5)-.011),0.);}`);
  deedGl={p,L:Object.fromEntries(['eye','front','up','side','coeff','screen','expo','a_','b_','ink','kind','age','tall','seed'].map(k=>[k,gl.getUniformLocation(p,k)])),vao:gl.createVertexArray()}}
 const L=deedGl.L;gl.useProgram(deedGl.p);gl.uniform3f(L.eye,x,y,z);gl.uniform3f(L.front,sn*cp,cs*cp,sp);gl.uniform3f(L.up,-sn*sp,-cs*sp,cp);gl.uniform3f(L.side,cs,-sn,0);gl.uniform2f(L.coeff,h_*asp,h_);const vp=gl.getParameter(gl.VIEWPORT);gl.uniform2f(L.screen,vp[2],vp[3]);gl.uniform1f(L.expo,EXPOSURE);gl.bindVertexArray(deedGl.vao);gl.depthMask(false);
 if(pebbles.length){gl.uniform1f(L.kind,2);for(const q of pebbles){gl.uniform4f(L.a_,q.a,q.b,q.h,0);gl.uniform4f(L.b_,q.u,q.v,q.w,0);gl.uniform1f(L.tall,q.up);gl.uniform1f(L.age,(clock-q.at)/q.T);q.glass?gl.uniform3f(L.ink,.09,.13,.08):gl.uniform3f(L.ink,.055,.05,.045);gl.drawArrays(gl.POINTS,0,1)}}
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(const s of shells){const t=clock-s.at;if(t<0)continue;gl.uniform1f(L.seed,s.seed);gl.uniform3fv(L.ink,s.ink);gl.uniform4f(L.a_,...(t<s.fuse?s.from:s.to),0);if(t<s.fuse){gl.uniform1f(L.kind,1);gl.uniform4f(L.b_,...s.to,0);gl.uniform1f(L.age,t/s.fuse);gl.drawArrays(gl.POINTS,0,30)}else if(t<s.fuse+2.3){gl.uniform1f(L.kind,0);gl.uniform4f(L.b_,s.big<1?4.2:9.5,0,0,0);gl.uniform1f(L.age,t-s.fuse);gl.drawArrays(gl.TRIANGLES,0,30*(s.big<1?110:130))}}
 gl.disable(gl.BLEND);gl.depthMask(true)
}
