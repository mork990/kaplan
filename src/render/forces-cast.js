// The forces in the street: ranks at their posts, files on the run, lines in front of a crowd, and the cars that bring them.
// clothes: colour of the top, whether the trousers follow, and what is written on it (the words are in propArt)
const OLIVE=[63,68,47,1],TEALVEST=[62,120,196,0,2],MEDIC=[222,226,226,0,4],FIREMAN=[146,44,32,0,5],ROADMAN=[214,120,30,0,6],PLAIN=[34,38,48],YELLOW=[205,214,38,0,3],FILMER=[34,44,72,0,7],POLICEVEST=[26,31,44,0,8];
const forceMan=(kind,k,s,job)=>{const P=crowd.police;switch(kind){
 case 'moto':return [P[4],POLICEVEST];case 'medbike':return [k%2?crowd.women[(s+k*5)%crowd.women.length]:crowd.men[(s*7+k)%crowd.men.length],MEDIC];case 'volunteer':{const l=k%3===1?crowd.women:crowd.men;return [l[(s*3+k*5)%l.length],YELLOW]}case 'docu':return [P[k%2],FILMER];case 'transport':return [P[[0,3][k%2]]];
 case 'yasam':return [P[k===0?0:4]];case 'magav':return [P[k===0?0:4],OLIVE];case 'patrol':return [P[[0,1,3,2][(k+s)%4]]];case 'traffic':return [P[k?1:3]];case 'sapper':return [P[4]];case 'talk':return [P[k%2],TEALVEST];
 case 'detect':return [crowd.men[(s+k*3)%crowd.men.length],job?POLICEVEST:PLAIN];case 'medic':return [k%2?crowd.women[(s+k)%crowd.women.length]:crowd.men[(s*3+k)%crowd.men.length],MEDIC];case 'fire':return [crowd.men[(s*5+k*2)%crowd.men.length],FIREMAN];default:return [crowd.men[(s+k*7)%crowd.men.length],ROADMAN]}};
// places to stand around a post: ranks of four, two deep, on ground that is free. Found once for each post
const ranks=new Map;
function rankAt(nav,n){
 let l=ranks.get(nav);if(!l){
  l=[];const [u,v,h]=levelsNav[nav],p=points[nav-7],d=p?p.d:nav===2||nav===1?-1.2:0,ok=(a,b)=>{const f=floorAt(a,b,h);return Number.isFinite(f)&&Math.abs(f-h)<1.4&&!fixtures(a,b)&&!(nav===2&&a<-52.4&&b>.4)&&[[.45,0],[-.45,0],[0,.45],[0,-.45]].every(([i,j])=>Number.isFinite(floorAt(a+i,b+j,h)))?f:NaN};
  const tries=[];for(const f of [-3.4,-6.2,-9,3.8,6.6,9.6,-12.5,12.5])for(const r of [-2.6,2.6,-7.2,7.2,-11.6,11.6,-16,16])tries.push([Math.hypot(f,r)+(f>0?1.5:0),f,r]);tries.sort((a,b)=>a[0]-b[0]);
  for(const [,f0,r0] of tries){const cells=[];for(let i=0;i<8;i++){const r=r0+(i%4-1.5)*.95,f=f0-(i>>2)*1.15,[a,b]=spotOf({u,v,d},r,f),z_=ok(a,b);if(Number.isFinite(z_))cells.push([a,b,z_])}if(cells.length>=6&&!l.some(q=>Math.hypot(q[0][0]-cells[0][0],q[0][1]-cells[0][1])<2.4))l.push(cells);if(l.length>=5)break}
  if(!l.length){const cells=[];for(let i=0;i<24&&cells.length<8;i++){const a=i*2.4,q=1.3+.28*i,X=u+q*Math.cos(a),Y=v+q*Math.sin(a),z_=ok(X,Y);if(Number.isFinite(z_)&&cells.every(c=>Math.hypot(c[0]-X,c[1]-Y)>.7))cells.push([X,Y,z_])}if(cells.length)l.push(cells)}
  l.face=Math.atan2(Math.cos(d),Math.sin(d));ranks.set(nav,l)}
 return l.length?{cells:l[n%l.length],deep:Math.floor(n/l.length),face:l.face}:null
}
// the line in front of a crowd: left and right of whoever speaks, and a second row where the road is narrow. Found once for each call
const lines=new Map;
function lineSpot(e,n,shut){
 let l=lines.get(e.id+(shut?'!':''));if(!l){
  l=[];const area=areaOf(e.id),open_=LANES[area]||[],p=eventPos(e),far=area>0?2.35:Math.max(2.4,(scenes[e.id].crowd||6)-2.9),t=Math.atan2(Math.cos(p.d),Math.sin(p.d)),fits=(a,b)=>{const f=floorAt(a,b,p.w);return Number.isFinite(f)&&Math.abs(f-p.w)<1.6&&Number.isFinite(floorAt(a+.3,b,p.w))&&Number.isFinite(floorAt(a-.3,b,p.w))?f:NaN};
  for(let row=0;row<3;row++){const open=[1,1];for(let i=0;i<14;i++)for(const k of [0,1]){if(!open[k])continue;const r=(k?1:-1)*(shut?.45+i*.88+(row?1.6+row*.44:0):2.75+i*.88+row*.44),[a,b]=spotOf(p,r,far-row*1.15-.012*r*r),f=fits(a,b);if(Number.isFinite(f)){if(!open_.some(q=>Math.abs(q-r)<.62))l.push([a,b,f,t])}else open[k]=0}}
  if(!shut&&!l.some(q=>(q[0]-p.u)*Math.cos(p.d)-(q[1]-p.v)*Math.sin(p.d)>0))for(const r of [1.85,.95]){const [a,b]=spotOf(p,r,far+.1),f=fits(a,b);if(Number.isFinite(f))l.splice(1,0,[a,b,f,t])}      // a ramp with a wall on the right: the line closes up to it
  lines.set(e.id+(shut?'!':''),l)}
 return l[n]||[0,0,NaN,0]
}
function ringSpot(e,n){const p=eventPos(e),a=.55+n*.62,q=n%2?1:-1,r=3.0+.35*(n%3),[u,v]=spotOf(p,q*r*Math.sin(a*.8+.5),1.4+r*.75*Math.cos(a*.55)),f=floorAt(u,v,p.w);return [u,v,Number.isFinite(f)&&Math.abs(f-p.w)<1.6?f:NaN,Math.atan2(p.v+Math.cos(p.d)*1.4-v,p.u+Math.sin(p.d)*1.4-u)]}
// which team the bodies of this picture belong to, for the finger that touches one
const bodyTeam=new Map;
const manAt=(i,k,a,b,h,yaw_,clip,time,o={})=>{
 const s=700+i*23+k*7,[v,top]=forceMan(poseKind(i,k,o.job),k,i,o.job),m=glide(i*32+k,a,b,h);if(m){a=m.a;b=m.b;if(m.v>.25){h=m.h;yaw_=m.t;clip=m.v>3.2?'run':'walk';time=m.s+k*.37;o={}}}
 const d=Math.hypot(a-x,b-y);if(d<.62&&d>.01){a+=(a-x)*(.62-d)/d;b+=(b-y)*(.62-d)/d}
 if(d<14&&pushers.length<60)pushers.push([a,b]);const at=crowd.stats.count();crowd.add(v,a,b,h,yaw_,clip,time,s,o.held||0,0,top||null,o.in?1:false);if(crowd.stats.count()>at)bodyTeam.set(at,i)};
// helmets on or off: what you told all sectors shows on the officers who stand and wait
const poseKind=(i,k,job)=>{const q=kindOf(i),p=game.posture||0;return p<0&&!job&&q==='yasam'?'patrol':p>0&&q==='patrol'&&k%2===0?'yasam':q};
function castForces(){
 if(!nowGame()||castMode!==1)return;const g=game,heap=new Map,line=new Map,NEAR=idx===4?999:135;bodyTeam.clear();const tail=tailTeams();
 g.force.forEach((T,i)=>{
  const K=KIND(i),kind=kindOf(i),e=T.job&&g.open.find(e=>e.id===T.job),q=e?.crew.find(q=>q.n===i),foot=K.foot;if(!foot||T.away)return;
  if(T.follow&&!T.go){const n0=tail.slice(0,tail.indexOf(i)).reduce((n,j)=>n+KIND(j).foot,0);for(let k=0;k<foot;k++){const [a,b,h,t]=tailSpot(n0+k),lag=walked11-tailAt,s=tailAt-((n0+k)>>1)*1.25;manAt(i,k,a,b,h,lag>.12?t:t+(k%2?.9:-.9)*(k>1?1:.35)+.2*Math.sin(clock*.3+k*2),lag>1.25?'run':lag>.12?'walk':['idle','guard','listen','idle2'][k%4],lag>.12?s+k*.37:clock+k*2.3)}return}
  if(T.spot&&!T.go&&!e){const c=T.spot.c;if(!c.length||Math.hypot(c[0][0]-x,c[0][1]-y)>NEAR)return;for(let k=0;k<Math.min(foot,c.length);k++)manAt(i,k,...c[k],T.spot.t+.14*Math.sin(clock*.23+k*2.1+i),['guard','idle','guard','listen','hips','idle','guard','idle2'][k%8],clock+k*2.3+i*5);return}
  if(T.go){
   if(K.car)return;const d=goneBy(T),P=along(T.go.path,d);if(Math.hypot(P[0]-x,P[1]-y)>NEAR)return;const run=!!T.job&&!['talk','detect'].includes(kind);
   for(let k=0;k<foot;k++){const back=d-(k>>1)*1.25,at=along(T.go.path,Math.max(0,back)),r=foot>1?(k%2?.46:-.46):0,c=Math.cos(at[3]),s=Math.sin(at[3]),wait=back<=0;const a=at[0]+s*r-(wait?c*-back*.0:0),b=at[1]-c*r,f=floorAt(a,b,at[2]);manAt(i,k,wait?a-c*(k>>1)*1.1:a,wait?b-s*(k>>1)*1.1:b,Number.isFinite(f)?f:at[2],at[3],wait?'idle':run?'run':'walk',wait?clock+k:Math.max(0,back)+k*.37)}
   return}
  if(e&&q?.landed){
   const p=eventPos(e);if(Math.hypot(p.u-x,p.v-y)>NEAR)return;const crowdy=cases[e.id].crowd&&K.holds,m=crowdy?acting(e):0,v=crowdy?giveOf(e):null;
   for(let k=0;k<foot;k++){const key=e.id+(crowdy?'l':'r'),n=line.get(key)||0;line.set(key,n+1);let [a,b,h,t]=crowdy?lineSpot(e,n,v.shut>.02&&m===2):ringSpot(e,n);if(!Number.isFinite(h))continue;if(kind==='sapper'&&k===0&&e.ring>.55&&scenes[e.id].cordon){const o=scenes[e.id].cordon,[A,B]=spotOf(p,o[0]-.15,o[1]-.95),f=floorAt(A,B,p.w);if(Number.isFinite(f)){manAt(i,k,A,B,f,Math.atan2(Math.cos(p.d),Math.sin(p.d))+.12*Math.sin(clock*.4),'text',clock,{job:1,in:1});continue}}const side_=crowdy?(a-p.u)*Math.cos(p.d)-(b-p.v)*Math.sin(p.d):0,lean=crowdy?leans(v,side_):0,wave=lean>.01?lean*surge(side_,areaOf(e.id)):0;if(v?.line){const A=a+v.line*Math.cos(t),B=b+v.line*Math.sin(t),f=floorAt(A,B,h);if(Number.isFinite(f))[a,b,h]=[A,B,f]}if(Math.hypot(a-x,b-y)<.75)continue;const on=v?.walk&&n%7!==3;
    if(crowdy&&e.fell&&!e.fell.done&&e.fell.r!==undefined){const q=side_-e.fell.r,w=(q<0?-1:1)*clamp(1.25-Math.abs(q)*.72,0,1.25);if(Math.abs(q)<1.7){a+=Math.cos(p.d)*w*.8;b-=Math.sin(p.d)*w*.8}}
    const push=lean>.35&&(m===2||wave>.12||n%3===0),step=lean>.01?(m===2?.07*Math.sin(clock*2.1+n):0)-.17*wave:0;manAt(i,k,a+step*Math.cos(t),b+step*Math.sin(t),h,t+.10*Math.sin(clock*.5+n*1.9),on?'walk':crowdy?(push?'push':m>=2?'guard':(n*7%5<3?'guard':'idle')):kind==='medic'||kind==='tow'||kind==='sapper'?['talk','hips','call','listen'][k%4]:['idle','hips','listen','call','idle2'][(n+i)%5],on?v.line+n*.19:clock*(push?1.1:1)+n*.83+i,{job:1,held:crowdy&&['yasam','magav'].includes(kind)&&(m>=2&&m<6||(g.posture||0)>0||e.shield)&&((n>>1)%2===0||e.shield||(g.posture||0)>0)?7:!crowdy&&kind!=='sapper'&&(n+i)%5===3?3:0})}
   return}
  if(kind==='tow'||K.car&&T.at!==T.home)return;const nav=T.at,n=heap.get(nav)||0;heap.set(nav,n+1);const L=levelsNav[nav];if(Math.hypot(L[0]-x,L[1]-y)>NEAR)return;const R=rankAt(nav,n);if(!R)return;
  for(let k=0;k<Math.min(foot,R.cells.length);k++){const [a,b,h]=R.cells[k];if(Math.hypot(a-x,b-y)<.75||R.deep)continue;const hot=(g.heat?.[sectorOf(nav)]??0)>.6;manAt(i,k,a,b,h,R.face+.16*Math.sin(clock*.23+k*2.1+i)+(nav===2&&k%3===1?.8:0),kind==='docu'&&k===0&&(g.t%26>13||filming())?'film':hot&&k<4?'guard':['idle','hips','idle2','listen','idle','talk','idle2','call'][(k*3+i)%8],clock+k*2.3+i*5,{held:kind==='docu'&&k===0?4:hot&&k<4&&(g.posture||0)>0&&['yasam','magav'].includes(kind)?7:(k*3+i)%8===7?3:0})}
 })
 // whoever is on two wheels sits on them while they roll
 for(const q of [...rideBikes(),...leadBikes()])crowd.rider(crowd.police[4],q.a-.27*Math.cos(q.turn),q.b-.27*Math.sin(q.turn),q.h+.862,q.turn,clock+q.k*1.7,790+q.k*7,POLICEVEST);
 for(const q of fleetNow())if(q.name==='moto'&&q.i<90&&q.go&&Math.hypot(q.a-x,q.b-y)<150)crowd.rider(crowd.police[4],q.a-.27*Math.cos(q.turn),q.b-.27*Math.sin(q.turn),q.h+.862,q.turn,clock+q.i+q.k*1.7,820+q.i*3+q.k,q.pic===9?MEDIC:POLICEVEST)
}
// ---- cars. A car keeps to the road between two stops, and gets there when its team does
const TEAMCAR={11:'patrol',12:'patrol',16:'cannon',17:'patrol',18:'rescue',19:'rescue',20:'engine',21:'tow',24:'moto',25:'moto',26:'medbike',30:'transport'},CARPIC={patrol:[1,.75],moto:[8,.62],medbike:[9,.62],transport:[10,.5],rescue:[2,.45],cannon:[3,.55],engine:[6,.45],tow:[7,0]};
const carHome={16:[-32.5,-3.83,0,Math.PI],18:[-37.0,6.0,0,0]};
// the streets round the junction are closed to traffic, so the police do not go round the block: where the way by the lanes is much longer than
// the way on foot, they take the straight one
const shortWay=new Map;
function carRoad(a,b){if(a===b)return null;const key=Math.min(a,b)+','+Math.max(a,b);let l=shortWay.get(key);if(l===undefined){l=roadBank[key]||null;const w=l&&routeBank[key];if(w&&lengthOf(l)>1.5*lengthOf(w)+90)l=w;shortWay.set(key,l)}if(!l)return null;const p=l.map(q=>q.slice());return a>b?p.reverse():p}
let fleetAt=-1,fleetList=[];
// where cars wait at a post: beside the way you come, on level ground with nothing on it. Found once for each post
const bays=new Map;
function bayAt(nav,n){
 let l=bays.get(nav);if(!l){
  l=[];const s=carStops[nav],p=points[nav-7],L=levelsNav[nav],d=p?p.d:0,o={u:p?L[0]:s[0],v:p?L[1]:s[1],d},h=p?L[2]:s[2],along_=Math.atan2(Math.cos(d),Math.sin(d));
  const clear=(a,b,t)=>{const c=Math.cos(t),q=Math.sin(t),z0=floorAt(a,b,h);if(!Number.isFinite(z0)||Math.abs(z0-h)>1.6)return NaN;for(const u of [-3.4,-1.7,0,1.7,3.4])for(const v of [-1.35,0,1.35]){const X=a+u*c-v*q,Y=b+u*q+v*c,f=floorAt(X,Y,z0);if(!Number.isFinite(f)||Math.abs(f-z0)>.42||fixtures(X,Y))return NaN}
   if(thingsInfo.cars.some(q=>Math.hypot(q[0]-a,q[1]-b)<5)||thingsInfo.trees.some(q=>Math.hypot(q[0]-a,q[1]-b)<2.3)||thingsInfo.street.some(q=>Math.hypot(q[1]-a,q[2]-b)<2.4))return NaN;return z0};
  const tries=[];for(let f=-22;f<=3;f+=1)for(let r=f<-6?2:3.6;r<=11;r+=.8)for(const sd of [1,-1]){const [a,b]=spotOf(o,r*sd,f);tries.push([Math.abs(f+13)*.8+r+(f>-9?7+(8-Math.min(8,r))*1.5:0)+(r<3.5?6:0)+(sd<0?.4:0)+(lampHeads.some(q=>Math.hypot(q[0]-a,q[1]-b)<4.2)?7:0),r*sd,f])}tries.sort((a,b)=>a[0]-b[0]);
  for(const [,r,f] of tries){for(const w of [.12,-.12]){const [a,b]=spotOf(o,r,f),t=along_+w*Math.sign(r),z0=clear(a,b,t);if(Number.isFinite(z0)&&!l.some(q=>Math.hypot(q[0]-a,q[1]-b)<6.4)){l.push([a,b,z0,t]);break}}if(l.length>=4)break}
  if(!l.length){const [a,b]=p?spotOf(o,-1.6,-11):s,f=floorAt(a,b,h);l.push([a,b,Number.isFinite(f)?f:s[2],along_])}bays.set(nav,l)}
 return l[Math.min(n,l.length-1)]
}
// a car is something you walk around
function carAt(a,b){for(const q of fleetNow()){const u=a-q.a,v=b-q.b;if(u*u+v*v>36)continue;const c=Math.cos(q.turn),s=Math.sin(q.turn),l=q.name==='patrol'?2.55:q.name==='moto'?1.2:q.name==='transport'?3.1:q.name==='rescue'?3.2:q.name==='tow'?3.7:4.6;if(Math.abs(u*c+v*s)<l+.25&&Math.abs(v*c-u*s)<(q.name==='patrol'?1.0:q.name==='moto'?.42:1.3)+.25)return true}return false}
function fleetNow(){
 if(!nowGame())return [];if(fleetAt===clock)return fleetList;fleetAt=clock;const o=[],used=new Map;
 for(const [i_,name] of Object.entries(TEAMCAR)){const i=Number(i_),T=game.force[i],busy=!!T.job||!!T.go;let a,b,h,t,go=0;const stuck=name==='cannon'&&game.open.find(e=>e.id==='cannon');if(stuck){const p=eventPos(stuck),[r,f,w]=scenes.cannon.cannon;[a,b]=spotOf(p,r,f);const q=floorAt(a,b,p.w);o.push({name,i,a,b,h:Number.isFinite(q)?q:p.w,turn:Math.atan2(Math.cos(p.d),Math.sin(p.d))+w,pic:3,power:.55,busy:true,go:0});continue}
  if(T.go){const from=T.go.from??T.at,road=carRoad(from,T.go.to);if(!road)continue;const len=lengthOf(road),k=clamp(goneBy(T)/T.go.len),e=k<.08?k*k/.16:k>.9?1-(1-k)*(1-k)/.2:null,f=e===null?.04+(k-.08)/.82*(.95-.04):k<.08?k*k/.0064*.04:.95+(1-(1-k)*(1-k)/.01)*.05,d=len*clamp(f),q=along(road,d),w=along(road,Math.min(len,d+3));[a,b,h]=q;t=Math.hypot(w[0]-a,w[1]-b)>.3?Math.atan2(w[1]-b,w[0]-a):q[3];go=k>.01&&k<.99?1:0;
   // at the ends the car joins the place where it stands
   const join=(H,m)=>{a=H[0]+(a-H[0])*m;b=H[1]+(b-H[1])*m;t=H[3]+Math.atan2(Math.sin(t-H[3]),Math.cos(t-H[3]))*m};if(k<.10)join(from===T.home&&carHome[i]||bayAt(from,0),k/.10);else if(k>.90)join(bayAt(T.go.to,0),(1-k)/.10)}
  else{if(name==='tow'&&T.at===T.home&&!busy)continue;const H=T.at===T.home&&carHome[i];if(H){[a,b,h,t]=[H[0],H[1],grade(H[0],H[1]),H[3]]}else{const n=used.get(T.at)||0;used.set(T.at,n+1);[a,b,h,t]=bayAt(T.at,n)}
   // the water cannon comes up to the line, on one side of it, before it opens
   const e=name==='cannon'&&T.job&&game.open.find(e=>e.id===T.job);if(e&&cases[e.id].crowd){const v=giveOf(e),m=clamp(v.water/.55),p=eventPos(e);if(m>0){const k=m*m*(3-2*m),[u,w]=[-2.7,2.7,-1.2].map(r=>spotOf(p,r,-.9+v.line)).find(q=>[-3,3].every(d=>Number.isFinite(floorAt(q[0]+Math.sin(p.d)*d,q[1]+Math.cos(p.d)*d,p.w))))||spotOf(p,0,-.9),z=Math.atan2(Math.cos(p.d),Math.sin(p.d));a+=(u-a)*k;b+=(w-b)*k;h+=(p.w-h)*k;t+=Math.atan2(Math.sin(z-t),Math.cos(z-t))*k}}}
  const f=floorAt(a,b,h),g=Number.isFinite(f)?f:h,[pic,power]=CARPIC[name];
  if(name==='moto'||name==='medbike'){      // a pair rides one behind the other and stops side by side
   const c=Math.cos(t),s=Math.sin(t);for(let k=0;k<(name==='moto'?2:1);k++){const u=go?-5.2*k:1.0-.9*k,v=go?(k?-.55:.55):(k?-.95:.75),A=a+u*c-v*s,B=b+u*s+v*c,H=floorAt(A,B,g);o.push({name:'moto',i,k,a:A,b:B,h:Number.isFinite(H)?H:g,turn:go?t:t+.42+.1*k,pic,power:busy?power:power*.3,busy,go})}
   continue}
  o.push({name,i,a,b,h:g,turn:t,pic,power:busy?power:power*.35,busy,go})}
 for(const q of [...rideBikes(),...leadBikes()])o.push(q);return fleetList=o
}

// the two who are always with you: the radio operator at the edge of your eye on the left, a guard at your right shoulder
const AIDES=[['המאבטח',3],['אורי · קשר',0]];
function castEscorts(){
 if(!nowGame()||idx===4||ride)return;escorts.forEach((m,i)=>{const d=Math.hypot(m.x-x,m.y-y);if(d>14||d<.45)return;const f=floorAt(m.x,m.y,z-1.675),at=crowd.stats.count(),go=m.walk>.35,v=m.speed||0;pushers.push([m.x,m.y]);
  crowd.add(crowd.police[AIDES[i][1]],m.x,m.y,Number.isFinite(f)?f:z-1.675,m.t+(go?0:.22*Math.sin(clock*.27+i*2)),go?(v>3.3?'run':'walk'):i?Math.floor(clock/13)%3===1?'call':'idle2':['idle','guard'][Math.floor(clock/19)%2],go?m.phase/4.3:clock+i*3.1,640+i*9,0);if(crowd.stats.count()>at)bodyTeam.set(at,-1-i)})
}
