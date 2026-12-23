function createNet(env){
 const queue=[],log=env.log||[];let active=null,until=0,gap=0;
 function send(who,line,at,tag='',priority=0){
  const msg={who,line,at,tag};
  if(tag.startsWith('close')){
   const id=tag.slice(5);
   for(let i=queue.length-1;i>=0;i--)if(['open','cmd','ok','on'].some(s=>queue[i].tag.startsWith(s+id)))queue.splice(i,1)
  }
  if(tag.startsWith('on')){
   const id=tag.slice(2);
   for(let i=queue.length-1;i>=0;i--)if(queue[i].tag==='cmd'+id||queue[i].tag==='ok'+id)queue.splice(i,1)
  }
  if(tag&&log.some(e=>e.tag===tag))return;
  log.push(msg);if(log.length>70)log.shift();
  if(priority)queue.splice(queue.findIndex(m=>!m.priority)<0?queue.length:queue.findIndex(m=>!m.priority),0,{...msg,priority});else queue.push(msg);
  while(queue.length>7){let k=queue.findIndex(m=>!m.priority);queue.splice(k<0?queue.length-1:k,1)}
 }
 function step(t){
  if(active){
   if(t<until||env.speaking()&&t<until+4600)return;
   env.click(false);env.show(null);active=null;gap=t+390;
  }
  if(!active&&queue.length&&t>=gap){
   active=queue.shift();until=t+Math.max(2150,active.line.split(' ').length*398+880);
   env.show(active);env.click(true);env.talk(active)
  }
 }
 return {send,step,log,get current(){return active},reset(){queue.length=0;active=null;env.show(null);env.stop?.()}}
}
function rxClick(ctx,out,on){
 if(!ctx||!out)return;
 let t=ctx.currentTime,source=ctx.createBufferSource(),b=ctx.createBuffer(1,Math.round(ctx.sampleRate*(on?.123:.19)),ctx.sampleRate),v=b.getChannelData(0);
 for(let i=0;i<v.length;i++)v[i]=(Math.random()-.5)*.22*Math.pow(1-i/v.length,1.65);
 source.buffer=b;let filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=on?1750:2250;source.connect(filter).connect(out);source.start(t);
 let tone=ctx.createOscillator(),vol=ctx.createGain();tone.frequency.value=on?1140:798;
 vol.gain.setValueAtTime(.001,t);vol.gain.exponentialRampToValueAtTime(.04,t+.006);vol.gain.exponentialRampToValueAtTime(.001,t+.065);tone.connect(vol).connect(out);tone.start(t);tone.stop(t+.08)
}
function hoofBeat(ctx,out,strength,side,index){
 if(!ctx||strength<.025)return;
 let t=ctx.currentTime;const pan=ctx.createStereoPanner();pan.pan.value=Math.max(-1,Math.min(1,side));pan.connect(out);
 for(let j=0;j<2;j++){
  let kick=ctx.createOscillator(),amp=ctx.createGain(),start=t+j*.032;
  kick.frequency.setValueAtTime((j?660:267)+index*12,start);kick.frequency.exponentialRampToValueAtTime(j?302:88,start+.042);
  amp.gain.setValueAtTime(.0001,start);amp.gain.exponentialRampToValueAtTime((j?.036:.11)*strength,start+.004);amp.gain.exponentialRampToValueAtTime(.0001,start+.096);
  kick.connect(amp).connect(pan);kick.start(start);kick.stop(start+.109)
 }
}
function webVoice(m){
 try{
  let engine=window.speechSynthesis,voices=engine.getVoices().filter(v=>/^(he|iw)(-|$)/i.test(v.lang)&&v.localService);
  if(!voices.length)return false;
  let id=m.who.includes('יעל')?0:m.who.includes('מפקד')?1:2;
  let q=new SpeechSynthesisUtterance(m.line);q.lang='he-IL';q.voice=voices[id%voices.length];q.rate=[1.05,.97,1.07][id];q.pitch=[1.02,.86,.93][id];engine.speak(q);return true
 }catch{return false}
}
