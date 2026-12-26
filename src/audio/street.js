 let soundCtx,hum,noise,rumble,master,hiss,footDistance=0,stepAt=0,walkSpeed=0,listenX=0,listenY=0;
 function toggleSound(){
  if(!soundCtx) {
   const ctx=soundCtx=new AudioContext();master=ctx.createGain();master.gain.value=0;{const guard=ctx.createDynamicsCompressor();guard.threshold.value=-13;guard.knee.value=9;guard.ratio.value=9;guard.attack.value=.004;guard.release.value=.22;master.connect(guard);guard.connect(ctx.destination)}
   noise=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);
   let b=noise.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1;
   function band(freq,Q,stereo){
    const node=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
    node.buffer=noise;node.loop=true;node.playbackRate.value=.85+Math.random()*.32;
    filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=Q;pan.pan.value=stereo;
    gain.gain.value=.02;node.connect(filter).connect(gain).connect(pan).connect(master);node.start();
    return gain.gain
   }
   hum=band(176,.8,-.55);rumble=band(84,.7,.4);hiss=band(1100,.51,.62)
   spread=ctx.createStereoPanner();spread.connect(master);
   murmur=[band(347,3.8,-.3),band(596,4,.25),band(1270,6,.06)];listenX=x;listenY=y
  }
  soundCtx.resume();opt.sound=!opt.sound;
  master.gain.setTargetAtTime(opt.sound?1.05:0,soundCtx.currentTime,.085);options()
 }
 // a step: the heel, then the sole; asphalt is dull, paving is sharper, the highway between its walls answers, grass swallows it
 const grain=(t,k,type,f,q,len,pan,to=master)=>{const c=soundCtx,s=c.createBufferSource(),g=c.createGain(),b=c.createBiquadFilter(),p=c.createStereoPanner();s.buffer=noise;b.type=type;b.frequency.value=f;b.Q.value=q;p.pan.value=pan;s.connect(b).connect(g).connect(p).connect(to);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(k,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.start(t,Math.random()*4,len+.03)};
 let stepSide=1,winded=0,breathAt=0;
 function footstep(speed=2.9){
  const t=soundCtx.currentTime,run=clamp((speed-3.2)/1.2),low=z<-5,grass=x>352&&z>-4,k=.30+.22*run;stepSide=-stepSide;
  grain(t,k*(grass?.55:1),'lowpass',(grass?260:low?520:400)+Math.random()*260,.7,.13,stepSide*.12);if(!grass)grain(t+.055-.02*run,k*.34,'bandpass',(low?1500:1150)+Math.random()*500,.9,.07,stepSide*.12);
  if(low&&typeof room==='function'&&room())grain(t+.12,k*.16,'bandpass',900,.8,.10,-stepSide*.5);
  // what hangs on the vest moves with you, and the two aides keep step
  if(run>.2||Math.random()<.3)grain(t+.03,.035+.075*run,'bandpass',2600+Math.random()*1500,3.2,.06,-.2);
  if(nowGame()&&!ride)for(const [i,d] of [[0,.16],[1,.29]])if(escorts[i]?.walk>.5)grain(t+d+.03*Math.random(),k*.26,'lowpass',620+Math.random()*240,.7,.11,i?-.55:.55)
 }
 // you hear your own breath after a run
 function breathe(t,dt,speed){winded=clamp(winded+(speed>3.9?dt*.16:-dt*.10));if(winded<.22||t<breathAt||!nowGame()||tablet.up)return;const out=stepSide>0,k=.030+.060*winded;breathAt=t+1.15-.45*winded;grain(t,k*(out?1:.7),'bandpass',out?620:980,1.1,out?.42:.30,0)}
 function listen(){crowdAudio();
  if(!opt.sound||!soundCtx)return;
  let dt=Math.hypot(x-listenX,y-listenY);listenX=x;listenY=y;
  let t=soundCtx.currentTime;const gone=Math.min(.2,Math.max(.001,t-stepAt));stepAt=t;walkSpeed+=(dt/gone-walkSpeed)*Math.min(1,gone*5);if(dt>0&&dt<1.1&&idx!==4){footDistance+=dt;if(footDistance>paceLength(walkSpeed)){footDistance=0;footstep(walkSpeed)}}breathe(t,gone,walkSpeed);
  let road=Math.min(1,Math.max(0,(x-165)/71)),pass=Math.pow((Math.sin(t*.82)+1)*.5,5);
  hum.setTargetAtTime(.17+.15*road+.06*pass,t,.2);
  hiss.setTargetAtTime(.026+.046*pass+.036*road,t,.12);
  rumble.setTargetAtTime(.17+.21*pass+road*.17,t,.25)
 }
 // a browser may put the sound to sleep, when the screen turns or a call comes in: the next touch wakes it
 for(const e of ['pointerup','touchend','keydown'])window.addEventListener(e,()=>{if(opt.sound&&soundCtx&&soundCtx.state!=='running'&&!document.hidden)soundCtx.resume().catch(()=>{})},{capture:true,passive:true});
 document.addEventListener('visibilitychange',()=>{if(soundCtx){if(document.hidden)soundCtx.suspend();else if(opt.sound)soundCtx.resume()}});

 // Local campaign state. A report's coordinates are virtual locations within the level.
