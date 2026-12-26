// Far calls are reached on the back of a police motorcycle: down the street as it is at that hour, past everybody who walks there, with a
// second one ahead that opens the way. You look where you like. Whoever is in a hurry skips it, and then only the minutes go by.
let ride=null;const rideEl=$('ride'),[rideName,rideText,rideBar]=rideEl.children,RIDE_FROM=70,BIKE=1.02;
const rideLong=p=>{const i=nearNav(),j=postOf(points.indexOf(p)),l=j>=7&&(carRoad(i,j)||routeBank[i+','+j]);return l?lengthOf(l):Math.hypot(p.u-x,p.v-y)*1.25},rideCost=p=>Math.max(4,rideLong(p)/12.5+3)*pace;
// where you get off: a few steps behind those who stand there
const getOff=p=>{for(const back of [8.2,7.1,5.5,3.5]){const a=p.u-Math.sin(p.d)*back,b=p.v-Math.cos(p.d)*back,h=floorAt(a,b,p.w);if(Number.isFinite(h)&&!fixtures(a,b))return [a,b,h]}return [p.u,p.v,p.w]};
function rideTo(p,id){
 if(ride||!nowGame())return;reset();stopWalk();hideSay();nearEl.classList.remove('on');nearEl.dataset.ask='';stagedAt=null;chat11=null;tablet.lower();horn11.hide();scope(false);const i=nearNav(),j=postOf(points.indexOf(p)),road=j>=7?carRoad(i,j)||routeBank[i+','+j]:null;
 ride={p,id,t:0,s:0,v:0,k:0,live:!!road&&lengthOf(road)>30};rideName.textContent=p.name;rideEl.classList.toggle('live',ride.live);rideEl.hidden=false;requestAnimationFrame(()=>rideEl.classList.add('on'));engine(true);tx10('קודקוד','חפ״ק מקודקוד. יוצא לשטח על אופנוע.','ride'+Math.floor(game.t));
 if(!ride.live){rideText.textContent='';skipRide();return}
 // from the point of the road next to you
 let at=0,best=1e9;const L=lengthOf(road);for(let d=0;d<L*.5;d+=2){const q=along(road,d),e=Math.hypot(q[0]-x,q[1]-y);if(e<best){best=e;at=d}}
 Object.assign(ride,{road,L,s:at,from:[x,y,yaw],off:getOff(p),turn:null});escorts=[];game.exited=true;siren(x,y,6);if(!game.rode){game.rode=1;note(computer?'העכבר מסתכל מסביב. רווח מדלג':'אפשר להסתכל מסביב. נגיעה בשלט למטה מדלגת',4200)}
}
// the minutes without the street: what is left of the way goes by behind a dark curtain
function skipRide(){const r=ride;if(!r||r.dark)return;r.dark=performance.now();r.cost=r.live?Math.max(1,(r.L-r.s)/12.5*pace):rideCost(r.p);rideEl.classList.remove('live');rideText.textContent='מגיעים בעוד רגע'}
rideEl.addEventListener('pointerdown',e=>{e.stopPropagation();skipRide()});
window.addEventListener('keydown',e=>{if(e.code==='Space'&&ride){e.preventDefault();skipRide()}});
// round whatever is parked on the way: metres to the right of the lane at a point of the road
function roundOf(r,s){
 const q=along(r.road,s),h=along(r.road,Math.min(r.L,s+3)),g=along(r.road,Math.max(0,s-3)),t=Math.atan2(h[0]-g[0],h[1]-g[1]),S=Math.sin(t),C=Math.cos(t);let to=0,near=99;
 for(const v of fleetNow()){if(v.go||v.i>=90)continue;const u=v.a-q[0],w=v.b-q[1],f=u*S+w*C,l=u*C-w*S,D=v.name==='moto'?[1.1,.45]:v.name==='patrol'?[2.5,1.05]:v.name==='cannon'?[4.4,1.35]:[3.6,1.2],e_=v.turn-Math.PI/2+t,ce=Math.abs(Math.cos(e_)),se=Math.abs(Math.sin(e_)),long=D[0]*ce+D[1]*se,wide=D[0]*se+D[1]*ce+.95;if(f<-long-1.2||f>long+9||Math.abs(l)>wide||Math.abs(v.h-q[2])>3||Math.abs(f)>=near)continue;
  const ways=[l-wide,l+wide].sort((a,b)=>Math.abs(a)-Math.abs(b)).filter(d=>{const e=floorAt(q[0]+C*d+S*f,q[1]-S*d+C*f,q[2]);return Number.isFinite(e)&&Math.abs(e-q[2])<.8});if(ways.length){near=Math.abs(f);to=ways[0]}}
 return to
}
function rideStep(dt){
 if(!ride)return;const r=ride,now=performance.now();
 if(r.dark){const long=1500,k=clamp((now-r.dark)/long);rideBar.style.setProperty('--k',k);advance(r.cost*(k-(r.was||0)));r.was=k;if(k>=1)endRide();return}
 dt=Math.min(dt,.085);const left=r.L-2.5-r.s,q=along(r.road,r.s),thick=Math.hypot(q[0]-2,q[1]+8)<46&&game.t>10&&game.t<170,most=thick?7.5:15,want=Math.min(most,Math.sqrt(2*3.4*Math.max(0,left))+.4);r.v+=clamp(want-r.v,-6*dt,3.4*dt);r.s+=r.v*dt;r.t+=dt;
 const k=clamp(r.t/.9),p=along(r.road,r.s),h=along(r.road,Math.min(r.L,r.s+4.5)),g=along(r.road,Math.max(0,r.s-3)),to=Math.atan2(h[0]-g[0],h[1]-g[1]);if(r.turn===null)r.turn=yaw;const d=Math.atan2(Math.sin(to-r.turn),Math.cos(to-r.turn))*(1-Math.exp(-dt*(r.t<1.2?5:2.6)));r.turn+=d;yaw+=d;
 r.side=(r.side||0)+(roundOf(r,r.s)-(r.side||0))*(1-Math.exp(-dt*2.1));r.side2=(r.side2||0)+(roundOf(r,Math.min(r.L,r.s+11))-(r.side2||0))*(1-Math.exp(-dt*2.1));{const t=Math.atan2(h[0]-g[0],h[1]-g[1]);p[0]+=Math.cos(t)*r.side;p[1]-=Math.sin(t)*r.side}r.a=p[0];r.b=p[1];r.h=p[2];if(r.t<.9){x=r.from[0]+(p[0]-r.from[0])*k*k*(3-2*k);y=r.from[1]+(p[1]-r.from[1])*k*k*(3-2*k)}else{x=p[0];y=p[1]}{const s=.44*clamp((r.t-.3)/.9);x+=Math.cos(r.turn)*s;y-=Math.sin(r.turn)*s}z=p[2]+1.80+.012*Math.sin(clock*31)*clamp(r.v/9);dirty=true;rideEl.classList.toggle('aside',!sayEl.hidden);
 rideText.textContent=Math.max(0,Math.round(left))+' מ׳ · לדלג';rideBar.style.setProperty('--k',clamp(r.s/r.L));engineTone(r.v);
 if(r.out!==undefined||left<=.25||r.v<.45&&r.t>3&&left<2.5){if(r.out===undefined){r.out=0;$('blink').classList.add('on')}r.out+=dt;if(r.out>=.22)endRide()}
}
function endRide(){
 const r=ride,[a,b,h]=r.off||getOff(r.p);ride=null;$('blink').classList.remove('on');rideEl.classList.remove('on');engine(false);setTimeout(()=>{if(!ride)rideEl.hidden=true},380);if(!nowGame())return;x=a;y=b;z=h+1.675;yaw=r.p.d;pitch=-.03;escorts=[];game.exited=true;dirty=true;
 note('הגעת · '+r.p.name);cache();refresh();if(r.id&&game.open.some(e=>e.id===r.id&&!e.talked))toSite(r.id)
}
// the two motorcycles of the ride, for the pass that draws vehicles, and those who sit on them
function rideBikes(){
 const r=ride;if(!r||r.dark||!r.live||r.a===undefined)return [];const o=[],t=Math.PI/2-r.turn,put=(a,b,h,turn,k)=>o.push({name:'moto',i:90+k,k,a,b,h,turn,pic:8,power:.62,busy:true,go:1});put(r.a+BIKE*Math.cos(t),r.b+BIKE*Math.sin(t),r.h,t,0);
 const s=Math.min(r.L,r.s+11);if(s<r.L-6){const q=along(r.road,s),e=r.side2||0;put(q[0]+Math.sin(q[3])*e,q[1]-Math.cos(q[3])*e,q[2],q[3],1)}return o
}
let motor=null;const engineTone=v=>{if(motor&&soundCtx){const t=soundCtx.currentTime,f=46+v*5.2;motor.o.frequency.setTargetAtTime(f,t,.12);motor.o2.frequency.setTargetAtTime(f*1.5,t,.12)}};
function engine(on){
 if(!soundCtx||!opt.sound)return;const c=soundCtx,t=c.currentTime;
 if(on){const o=c.createOscillator(),o2=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o2.type='triangle';o.frequency.setValueAtTime(42,t);o.frequency.linearRampToValueAtTime(96,t+1.2);o.frequency.linearRampToValueAtTime(58,t+2.5);o2.frequency.setValueAtTime(63,t);o2.frequency.linearRampToValueAtTime(144,t+1.2);o2.frequency.linearRampToValueAtTime(87,t+2.5);f.type='lowpass';f.frequency.value=210;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.20,t+.35);o.connect(f);o2.connect(f);f.connect(g).connect(master);o.start();o2.start();motor={o,o2,g}}
 else if(motor){const m=motor;motor=null;m.g.gain.setTargetAtTime(.0001,t,.12);m.o.stop(t+.7);m.o2.stop(t+.7)}
}
