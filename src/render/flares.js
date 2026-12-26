// What a hot night looks and sounds like from inside the crowd: a red flare that somebody lights, a firecracker, and what it does to you.
// All of it is weather, not game: nothing here is saved.
const shock={k:0,a:0},blaze={who:null,at:0,until:0,next:0,skip:-9,crack:0,flash:0,p:[0,0,0]};
const jolt=k=>{shock.k=Math.min(1.3,Math.max(shock.k,k));shock.a=clock;dirty=true;if(k>.35)try{navigator.vibrate?.(Math.round(26*k))}catch{}};
// somebody who is there now, not too near and not too far, with free hands
function handy(near,far,front){
 if(!mass)return null;const t=game.t,ok=m=>{if(m.held||m.seed===skipSeed)return false;if(m.area){const w=mobWindow(m.area);if(!w||w[2]&&(w[2].out>.05||w[2].run)||t<w[0]+m.from+4)return false}else if(t<m.from+2||t>m.to-8)return false;const u=m.a-x,v=m.b-y,d=Math.hypot(u,v);return d>near&&d<far&&(!front||(u*Math.sin(yaw)+v*Math.cos(yaw))>d*.55)};
 const l=mass.list,s=Math.floor(Math.random()*l.length);for(let i=0;i<l.length;i++){const m=l[(s+i*7)%l.length];if(ok(m))return m}return null
}
function flareStep(){
 if(!nowGame()||paused()||idx===4||!opt.gather){blaze.who=null;blaze.skip=-9;return}const t=game.t,mood=game.mood??.2,B=blaze;
 if(B.who&&clock>B.until){B.who=null;B.skip=-9}
 if(!B.who&&clock>B.next){const hot=t>84&&t<214&&mood>.26||t>40&&mood>.42;B.next=clock+(hot?16+Math.random()*(52-46*mood):9);if(hot){const m=handy(11,44,Math.random()<.75);if(m){B.who=m;B.at=clock;B.until=clock+15+Math.random()*7;B.skip=m.seed}}}
 if(clock>B.crack){const first=!B.crack;B.crack=clock+(26+Math.random()*50)*(1.5-mood);if(!first&&t>60&&t<212&&mood>.34&&!stagedAt){const m=handy(13,55,false);if(m)firecracker(m.a,m.b,m.z)}}
}
const burnPower=()=>blaze.who?clamp((clock-blaze.at)/1.1)*clamp((blaze.until-clock)/2.4)*(.82+.12*Math.sin(clock*23)+.06*Math.sin(clock*37)):0;
// the tip of the burning flare
const flareTip=()=>{const m=blaze.who;return [m.a+.42*Math.cos(m.yaw)+.03*Math.sin(clock*1.3),m.b+.42*Math.sin(m.yaw),m.z+1.62+.03*Math.sin(clock*1.7)]};
function castFlare(){const m=blaze.who;if(!m||castMode!==1)return;const f=floorAt(m.a,m.b,m.z);crowd.add(m.v,m.a,m.b,Number.isFinite(f)?f:m.z,m.yaw,'flag',clock+m.seed,m.seed|0,burnPower()>.05?6:5,m.size)}
function firecracker(a,b,c){blaze.p=[a,b,c+.5];blaze.flash=clock;const d=Math.hypot(a-x,b-y);jolt(clamp(1.1-d/48,.12,.8));snap(a,b)}
// one hard crack, and the towers answer
function snap(a,b){if(!heardStreet())return;const c=soundCtx,t=c.currentTime+Math.hypot(a-x,b-y)/340,to=placed(a,b,2.4);for(const [d,k,q] of [[0,1.5,.10],[.012,.8,.35]]){const s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=noise;f.type='lowpass';f.frequency.setValueAtTime(d?1800:12000,t+d);f.frequency.exponentialRampToValueAtTime(d?120:900,t+d+q);g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(k,t+d+.002);g.gain.exponentialRampToValueAtTime(.0001,t+d+q+.05);s.connect(f).connect(g).connect(to);s.start(t+d,Math.random()*3,q+.1)}}
const flashNow=()=>{const d=clock-blaze.flash;return d>=0&&d<.35?Math.exp(-d*15):0};
// the hiss of a flare close by
let flareNode=null;
function flareAudio(t,quiet){const k=burnPower();if(!k&&!flareNode)return;const r=room();if(!flareNode){const s=r.node('BufferSource',{loop:true}),f=r.node('BiquadFilter',{type:'bandpass',frequency:3400,Q:.5}),g=r.node('Gain',{gain:0}),p=r.node('StereoPanner',{});s.buffer=noise;s.connect(f).connect(g).connect(p).connect(master);s.start();flareNode={g,p}}
 const m=blaze.who,d=m?Math.hypot(m.a-x,m.b-y):99;flareNode.g.gain.setTargetAtTime(.34*k*quiet/(1+.04*d*d),t,.15);if(m)flareNode.p.pan.setTargetAtTime(.8*Math.sin(Math.atan2(m.a-x,m.b-y)-yaw),t,.2)}
// what the blow does to the head, added for one picture and taken back
const shaken=()=>{const e=Math.max(0,clock-shock.a),k=shock.k*Math.exp(-e*5.2);if(k<.004)return null;return [k*(.020*Math.sin(e*43)+.026*Math.exp(-e*9)),k*.013*Math.sin(e*37+1),-k*.055*Math.exp(-e*3)*Math.min(1,e*14)]};
