// Eyes in the air: the drone you steer, whose battery runs down, and the police helicopter with its warm-body camera and its lamp.
// Both send their picture down to the tablet; a sector that is watched gives an early sign of what is coming.
const eyes={drone:null,aim:null,heli:null,mid:null,look:null,rate:1,turn:0};
const airSpot=p=>{const q=points[p];return [q.u+Math.sin(q.d)*6,q.v+Math.cos(q.d)*6,q.w]};
const droneHome=p=>{const q=points[p];return [q.u-Math.sin(q.d+.35)*27,q.v-Math.cos(q.d+.35)*27,q.w+31]};
const heliOn=()=>nowGame()&&!!game.heli&&game.t>=game.heli.t&&game.t<241,droneUp=()=>nowGame()&&!!game.drone&&game.drone.swap===undefined&&rainNow()<.4;
const flat2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// which eye is over a sector now: the helicopter counts for more
function watched(s){
 if(!nowGame())return null;if(heliOn()&&game.heli.said&&eyes.look&&sectorOf(postOf(game.heli.p))===s&&flat2(eyes.look,airSpot(game.heli.p))<30)return 'heli';
 return droneUp()&&eyes.drone&&sectorOf(postOf(game.drone.p??3))===s&&flat2(eyes.drone,droneHome(game.drone.p??3))<14?'drone':null
}
function flyDrone(p){if(!droneUp()){note(rainNow()>=.4?'הרחפן לא טס בגשם כזה':game.drone?.swap!==undefined?'הרחפן מחליף סוללה':'');return false}game.drone.p=p;tx10('קודקוד','רחפן מקודקוד. תעבור '+toName(points[p].name)+'.');cache();return true}
function flyHeli(p){if(!heliOn())return false;game.heli.p=p;tx10('קודקוד','מסוק מקודקוד. תעבור '+toName(points[p].name)+'.');cache();return true}
function callHeli(early){if(game.heli)return;game.heli={t:game.t+(early?13:9),p:early?4:3,lamp:true};if(!early)tx10('קודקוד','מסוק מקודקוד. אני צריך אותך מעל הצומת.')}
function heliLoud(){if(!heliOn()||game.t<(game.heli.loud??-99)+12)return false;const s=sectorOf(postOf(game.heli.p));game.heli.loud=game.t;announce('air',{u:eyes.heli?.[0]??0,v:eyes.heli?.[1]??0});game.heat[s]=Math.max(.05,game.heat[s]-.10);for(const e of game.open)if(cases[e.id].crowd&&sectorOf(eventPost(e))===s){e.warned??=game.t;e.work+=2.5}return true}
function airStep(dt){
 const g=game,d=g.drone||(g.drone={p:3,bat:1});d.p??=3;
 if(d.swap!==undefined){if(g.t>=d.swap){delete d.swap;d.bat=1;tx10('רחפן','קודקוד מרחפן. סוללה חדשה, אני שוב באוויר.','bat'+Math.floor(g.t))}}
 else{d.bat-=dt/88;if(d.bat<.16&&!d.low){d.low=true;tx10('רחפן','קודקוד מרחפן. סוללה בחמישה עשר אחוז, עוד דקה אני יורדת.','low'+Math.floor(g.t))}if(d.bat<=.02){d.swap=g.t+9;d.low=false}}
 if(!g.heli&&g.t>86)callHeli();
 if(g.heli&&!g.heli.said&&g.t>=g.heli.t+4){g.heli.said=true;tx10('מסוק','קודקוד ממסוק. מעל הצומת, המצלמה חמה, התמונה אצלך.','heliup',1)}
 if(g.heli&&!g.heli.bye&&g.t>232){g.heli.bye=true;tx10('מסוק','קודקוד ממסוק. דלק לסיום, עוזבים את הגזרה. לילה טוב.','helibye')}
 // what the eyes see before it happens
 for(const [t,id] of g.queue){const c=cases[id];if(!c.sign||t-g.t>10||t-g.t<2||g.seen?.includes(id))continue;const eye=watched(sectorOf(postOf(c.at)))||(id.startsWith('breach')?watched(0)||watched(5):null);if(!eye)continue;(g.seen||(g.seen=[])).push(id);tx10(eye==='heli'?'מסוק':'רחפן','קודקוד '+(eye==='heli'?'ממסוק. ':'מרחפן. ')+c.sign,'sign'+id,1)}
}
// where they are at this moment, by the wall clock
const go3=(a,b,step)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(d<=step)return b.slice();return a.map((v,i)=>v+(b[i]-v)*step/d)},ease3=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
function airMove(dt){
 if(!nowGame()){eyes.drone=eyes.heli=eyes.mid=eyes.look=eyes.aim=null;return}
 const d=game.drone||{p:3},p=d.p??3,home=d.swap!==undefined?[-57,9,grade(-57,9)+(game.t>d.swap-1.6?30:.6)]:droneHome(p);
 if(!eyes.drone){eyes.drone=home.slice();eyes.aim=airSpot(p)}
 const w=clock*.09,far=flat2(eyes.drone,home),want=far>12?[home[0],home[1],home[2]+Math.min(16,far*.2)]:[home[0]+2.2*Math.sin(w*3),home[1]+1.8*Math.cos(w*2.3),home[2]+.6*Math.sin(w*5)];
 eyes.drone=go3(eyes.drone,want,dt*Math.min(15,1.2+flat2(eyes.drone,want)*.9+Math.abs(eyes.drone[2]-want[2])));eyes.aim=ease3(eyes.aim,airSpot(p),Math.min(1,dt*.8));
 if(!heliOn()){if(eyes.heli){eyes.mid=go3(eyes.mid,[60,-900,0],dt*42);if(eyes.mid[1]<-780){eyes.heli=eyes.mid=eyes.look=null;return}}else return}
 else{const c=airSpot(game.heli.p);if(!eyes.mid){const near=game.t-game.heli.t>9;eyes.mid=near?c.slice():[60,-700,0];eyes.look=c.slice()}eyes.mid=go3(eyes.mid,c,dt*Math.min(44,4+flat2(eyes.mid,c)*.55));eyes.look=ease3(eyes.look,c,Math.min(1,dt*.7))}
 const a=clock*.15,off=heliOn()?flat2(eyes.mid,airSpot(game.heli.p)):200,R=66,h=124+82*clamp((off-25)/90)+4*Math.sin(clock*.31),was=eyes.heli,at=[eyes.mid[0]+R*Math.cos(a),eyes.mid[1]+R*Math.sin(a),h];
 if(was&&dt>0){const v=(Math.hypot(at[0]-x,at[1]-y,at[2]-z)-Math.hypot(was[0]-x,was[1]-y,was[2]-z))/dt;eyes.rate+=(1-.05*clamp(v/24,-1,1)-eyes.rate)*Math.min(1,dt*2);const m=Math.atan2(at[1]-was[1],at[0]-was[0]);if(Math.hypot(at[0]-was[0],at[1]-was[1])>.02)eyes.turn=m}
 eyes.heli=at
}
// for the sound, the model in the sky and the lamp
function copter(){return eyes.heli&&nowGame()?[...eyes.heli,eyes.rate,eyes.turn]:null}
function searchlight(){
 if(!eyes.heli||!heliOn()||!game.heli.lamp||flat2(eyes.look,airSpot(game.heli.p))>60)return null;const s=clock*.5,t=[eyes.look[0]+5*Math.sin(s)+2*Math.sin(s*2.7),eyes.look[1]+4*Math.cos(s*.83)+1.6*Math.cos(s*2.1),eyes.look[2]];return {from:[eyes.heli[0],eyes.heli[1],eyes.heli[2]-1.2],to:t}
}
// drones in the sky: ours, and the stranger over Kaplan while that call is open
function skyThings(){
 const o=[];if(eyes.drone&&nowGame()&&eyes.drone[2]-grade(eyes.drone[0],eyes.drone[1])>1.4)o.push(['drone',...eyes.drone,Math.atan2(eyes.aim[1]-eyes.drone[1],eyes.aim[0]-eyes.drone[0])]);
 if(nowGame()&&game.open.some(e=>e.id==='rogue')){const p=points[1],w=clock*.42;o.push(['drone',p.u+9+12*Math.sin(w),p.v+4+7*Math.sin(w*1.7),p.w+15+2*Math.sin(w*2.3),w*1.3])}return o
}
// the camera of each eye: name, place, heading, tilt, lens, warm bodies or not
function airView(kind){
 const from=kind==='heli'?eyes.heli:eyes.drone,at=kind==='heli'?eyes.look:eyes.aim;if(!from||!at)return null;const dx=at[0]-from[0],dy=at[1]-from[1],dz=at[2]+1-from[2],f=Math.hypot(dx,dy),shake=kind==='heli'?.0009:.0022;
 return {v:[...from.slice(0,2),from[2]-.4,Math.atan2(dx,dy)+shake*Math.sin(clock*7.1),Math.atan2(dz,f)+shake*Math.cos(clock*6.3)],wide:kind==='heli'?21/Math.hypot(f,dz):.50,warm:kind==='heli',far:Math.hypot(f,dz)}
}
// how many people the picture holds, the way an officer in the van would put it
function headCount(p){
 if(!mass)return 0;const q=points[p],t=game.t;let n=0;for(const m of mass.list){if(m.area){const w=mobWindow(m.area);if(!w||t<w[0]+m.from||w[2]&&outOf(m.seed,w[2])>=1)continue}else if(t<m.from||t>m.to)continue;if(Math.hypot(m.a-q.u,m.b-q.v)<46)n+=m.area?3:9}
 if(flow)flow.each((f,m,s)=>{if(Math.hypot(s[0]-q.u,s[1]-q.v)<46)n+=4});for(const e of game.open)if(scenes[e.id].crowd&&cases[e.id].at===p)n+=140;return n<90?Math.max(20,Math.round(n/10)*10):Math.round(n/50)*50
}
// the whine of a small drone overhead
let whine=null;
function droneAudio(t,quiet){
 const near=skyThings().map(q=>Math.hypot(q[1]-x,q[2]-y,q[3]-z)).sort((a,b)=>a-b)[0];if(near===undefined&&!whine)return;const r=room();
 if(!whine){const f=r.node('BiquadFilter',{type:'bandpass',frequency:900,Q:.6}),g=r.node('Gain',{gain:0}),o=[176,183,352,367].map((q,i)=>{const s=soundCtx.createOscillator();s.type='sawtooth';s.frequency.value=q;const k=r.node('Gain',{gain:i<2?.5:.22});s.connect(k).connect(f);s.start();return s});f.connect(g).connect(master);whine={g,o}}
 whine.o.forEach((o,i)=>o.frequency.setTargetAtTime([176,183,352,367][i]*(1+.02*Math.sin(t*1.3+i)),t,.2));whine.g.gain.setTargetAtTime(near===undefined?0:.075*quiet*clamp(1.25-near/70)/(1+near*.05),t,.3)
}
// a stun grenade somewhere ahead
function bang(p){jolt(clamp(1.35-Math.hypot(p.u-x,p.v-y)/60,.1,1));if(!heardStreet())return;const c=soundCtx,t=c.currentTime,to=placed(p.u,p.v,2.2);for(const d of [0,.55]){const s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=noise;f.type='lowpass';f.frequency.setValueAtTime(7000,t+d);f.frequency.exponentialRampToValueAtTime(160,t+d+.5);g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(1.6,t+d+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d+.9);s.connect(f).connect(g).connect(to);s.start(t+d,Math.random()*3,1)}}
