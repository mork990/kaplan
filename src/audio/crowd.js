// The street as you hear it: talk all around, a speech on the stage, chants that rise and die, anger near the ramps and a helicopter above.
// Until the recordings are unpacked (or if the browser cannot decode them) a quiet murmur made of noise stands in.
let murmur=[],spread,beds={},chantAt=0,chantNow=null,moodSound=0;
function bed(name){
 const at=voiceIndex.beds[name],b=beds[name];if(b!==undefined)return b;if(!at||!voiceBank)return null;beds[name]=null;
 clip(name).then(buffer=>{if(!buffer)return;const r=room(),g=r.node('Gain',{gain:0}),f=r.node('BiquadFilter',{type:'lowpass',frequency:9000}),p=r.node('StereoPanner',{}),s=soundCtx.createBufferSource();s.buffer=buffer;s.loop=true;s.loopStart=.1;s.loopEnd=.1+at[2];s.connect(f).connect(g).connect(p).connect(master);s.start(0,.1+Math.random()*(name[0]==='c'?0:at[2]-.2));beds[name]={gain:g.gain,tone:f.frequency,pan:p.pan,rate:s.playbackRate,source:s}});return null
}
const level=(b,v,near,side,t)=>{b.gain.setTargetAtTime(v,t,.35);b.tone.setTargetAtTime(900+8600*near,t,.3);b.pan.setTargetAtTime(side,t,.2)};
function shout(name,loud,px,py){if(!heardStreet()||!voiceIndex.beds[name])return;playClip(name,placed(px,py,loud),.95+Math.random()*.1)}
// wood and tyres burning: a low breath and dry cracks
let fireNode=null;
function fireAudio(t,quiet){
 const f=bonfires().map(q=>[q,Math.hypot(q[0]-x,q[1]-y)]).sort((a,b)=>a[1]-b[1])[0];if(!f&&!fireNode)return;const r=room();
 if(!fireNode){const R=soundCtx.sampleRate,b=soundCtx.createBuffer(1,R*5,R),d=b.getChannelData(0);let l=0,e=0;for(let i=0;i<d.length;i++){l+=(Math.random()*2-1-l)*.035;if(Math.random()<9/R)e=.5+Math.random()*.5;e*=.9965;d[i]=l*1.5+(Math.random()*2-1)*e*e*.6}
  for(let i=0;i<2000;i++){const k=i/2000;d[i]=d[i]*k+d[d.length-2000+i]*(1-k)}const s=soundCtx.createBufferSource(),g=r.node('Gain',{gain:0}),p=r.node('StereoPanner',{});s.buffer=b;s.loop=true;s.connect(g).connect(p).connect(master);s.start();fireNode={g,p}}
 fireNode.g.gain.setTargetAtTime(f?.85*f[0][3]*quiet/(1+.16*f[1]*f[1]*.35):0,t,.3);if(f)fireNode.p.pan.setTargetAtTime(.8*Math.sin(Math.atan2(f[0][0]-x,f[0][1]-y)-yaw)*clamp(f[1]/4),t,.2)
}
// a siren that pulls out and is lost between the buildings
function siren(px,py,secs=8){
 if(!heardStreet())return;const c=soundCtx,t=c.currentTime,to=placed(px,py,.55),o=c.createOscillator(),w=c.createOscillator(),k=c.createGain(),g=c.createGain(),f=c.createBiquadFilter();
 o.type='sawtooth';o.frequency.setValueAtTime(960,t);o.frequency.linearRampToValueAtTime(905,t+secs);w.type='triangle';w.frequency.setValueAtTime(.27,t);w.frequency.setValueAtTime(3.1,t+secs*.62);k.gain.value=430;w.connect(k).connect(o.frequency);
 f.type='bandpass';f.frequency.value=1500;f.Q.value=.8;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.30,t+.5);g.gain.setValueAtTime(.30,t+secs*.3);g.gain.exponentialRampToValueAtTime(.004,t+secs);o.connect(f).connect(g).connect(to);o.start(t);w.start(t);o.stop(t+secs+.1);w.stop(t+secs+.1)
}
const heardStreet=()=>opt.sound&&soundCtx&&voiceBank;
function crowdAudio(){
 if(!soundCtx||!opt.sound||!murmur.length)return;
 const t=soundCtx.currentTime,on=nowGame()&&opt.gather,at=on?game.t:-30,mood=on?game.mood??.2:.2;
 // the crowd you hear is the one that matters most from here: the junction, the highway or a ramp
 const crowds=[[-5,-5,on?clamp((at+14)/70)*clamp((236-at)/45):0]];if(on)for(const k of [1,2,3,4])if(mobHere(k)){const p=points[MASS_AREAS[k].point];crowds.push([p.u+7*Math.sin(p.d),p.v+7*Math.cos(p.d),k<3?.8:.5])}
 const [px,py,people]=crowds.map(q=>[q,q[2]*Math.exp(-.015*Math.hypot(x-q[0],y-q[1]))]).sort((p,q)=>q[1]-p[1])[0][0],far=Math.hypot(x-px,y-py),near=Math.exp(-far*.015),side=.6*Math.sin(Math.atan2(px-x,py-y)-yaw)*clamp(far/30);
 const amount=near*(.08+.92*people)*(on?1:0),quiet=paused()?.35:talking11()?.42:talking()?.62:1;
 const talkBed=bed('talk');
 murmur.forEach((gain,i)=>gain.setTargetAtTime(talkBed?.0001:(.3+.7*Math.pow(.5+.5*Math.sin(t*1.84+i*.54),2))*amount*[.43,.35,.13][i],t,.12));
 if(talkBed)level(talkBed,(.05+.42*people)*near*(on?1:.15)*quiet,near,side*.5,t);
 // the programme on the stage, until the march
 const stage=bed('speech'),sf=Math.hypot(x-MASS_STAGE[0],y-MASS_STAGE[1]),sn_=Math.exp(-sf*.012);if(stage)level(stage,(on&&at>4&&at<84&&!chantNow?.34:0)*sn_*quiet,.75*sn_,.8*Math.sin(Math.atan2(MASS_STAGE[0]-x,MASS_STAGE[1]-y)-yaw)*clamp(sf/16),t);fireAudio(t,quiet);waterAudio(t,quiet);droneAudio(t,quiet);flareAudio(t,quiet);
 // chants: a few rounds, then talk again; they come more often when people are angry
 if(on&&!paused()&&people>.35){
  if(!chantNow&&t>chantAt){const names=['chant_decided','chant_justice','chant_majority'],n=names[Math.floor(Math.random()*3)];if(bed(n)!==null&&beds[n])chantNow={n,until:t+9.23*(2+Math.floor(Math.random()*2))};else if(!voiceBank)chantAt=t+2}
  if(chantNow&&t>chantNow.until){const again=Math.max(9,30-24*mood);chantAt=t+again*(.7+Math.random()*.8);chantNow=null;if(Math.random()<.7)shout('cheer',1.7*people,px,py)}
  if(mood>.52&&t>moodSound){moodSound=t+15+Math.random()*22;const hot=[px-6,py-8];shout('anger',1.1+.9*mood,...hot)}
 }else chantNow=null;
 for(const n of ['chant_decided','chant_justice','chant_majority'])if(beds[n])level(beds[n],chantNow?.n===n?.62*people*near*quiet:0,near,side*.6,t);
 const heli=copter();if(heli){const b=bed('heli'),d=Math.hypot(heli[0]-x,heli[1]-y,heli[2]-z);if(b){level(b,1.05*quiet*Math.exp(-d*.0075),clamp(1.15-d/260),.7*Math.sin(Math.atan2(heli[0]-x,heli[1]-y)-yaw),t);b.rate.setTargetAtTime(heli[3],t,.3)}}else if(beds.heli)beds.heli.gain.setTargetAtTime(0,t,.8)
}
