function createNet(env){
 const now=()=>performance.now(),queue=[],log=env.log||[];let active=null,until=0,gap=0;
 function send(who,line,at,tag='',priority=0,quiet=false){
  const msg={who,line,at,tag,quiet};msg.own=who==='קודקוד';
  if(tag.startsWith('close')){
   const id=tag.slice(5);
   for(let i=queue.length-1;i>=0;i--)if(['open','cmd','ok','on'].some(s=>queue[i].tag.startsWith(s+id)))queue.splice(i,1)
  }
  if(tag.startsWith('on')){
   const id=tag.slice(2);
   for(let i=queue.length-1;i>=0;i--)if(queue[i].tag==='cmd'+id||queue[i].tag==='ok'+id)queue.splice(i,1)
  }
  if(tag&&log.some(e=>e.tag===tag))return;
  log.push({who,line,at,tag});if(log.length>90)log.shift();if(quiet)return;msg.in=now();
  if(priority)queue.splice(queue.findIndex(m=>!m.priority)<0?queue.length:queue.findIndex(m=>!m.priority),0,{...msg,priority});else queue.push(msg);
  while(queue.length>5){let k=queue.findIndex(m=>!m.priority);queue.splice(k<0?queue.length-1:k,1)}
 }
 function step(t){
  if(active){
   if(t<until||env.speaking()&&t<until+4600)return;
   env.click(false);env.show(null);active=null;gap=t+390;
  }
  if(!active&&queue.length&&t>=gap){
   // what waited too long is only read in the log
   while(queue.length>1&&!queue[0].priority&&t-queue[0].in>15000)queue.shift();
   active=queue.shift();until=t+(active.own?700+active.line.length*24:Math.max(1500,active.line.split(' ').length*330+620));
   env.show(active);env.click(true);if(!active.own)env.talk(active)
  }
 }
 return {send,step,log,busy(){return !!active||queue.length>0},clear(){queue.length=0;until=0},get current(){return active},reset(){queue.length=0;active=null;env.show(null);env.stop?.()}}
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
const HER=/יעל|אישה|כתבת|מיכל|אמא|דיירת|שוטרת|מפקדת|רחפן|איילון צפון|דוברות|מתנדבים 1/;
// how a line is said aloud: acronyms are words, call signs have numbers, and names the engines get wrong are spelled with vowels
const SAID=[[/חפ״ק/g,'חַפָּק'],[/יס״מ/g,'יָסָם'],[/מג״ב/g,'מָגָב'],[/מד״א/g,'מָדָא'],[/מכת״זית/g,'מַכְתָּזִית'],[/ת״א/g,'תל אביב'],[/קודקוד/g,'קוֹדְקוֹד'],[/קפלן/g,'קַפְּלַן'],[/בגין/g,'בֶּגִין'],[/איילון/g,'אַיָּלוֹן'],[/איכילוב/g,'אִיכִילוֹב'],[/ויצמן/g,'וַיְצְמַן'],[/נמיר/g,'נָמִיר'],[/יגאל אלון/g,'יִגְאָל אַלּוֹן'],[/אבן גבירול/g,'אִבְּן גַּבִּירוֹל'],[/דובנוב/g,'דּוּבְּנוֹב'],[/סלע/g,'סֶלַע'],[/ברק(?= \d)/g,'בָּרָק'],[/דוברות/g,'דּוֹבְרוּת'],[/פרשים/g,'פָּרָשִׁים'],[/בילוש/g,'בִּילּוּשׁ'],[/בלשים/g,'בַּלָּשִׁים'],[/רות,/g,'רוּת,'],[/כרוז/g,'כָּרוֹז'],[/כריזה/g,'כְּרִיזָה'],[/זרקור/g,'זַרְקוֹר'],[/פנצ׳ר/g,'פַּנְצֶ׳ר'],[/(\s)1(?!\d)/g,'$1אחת'],[/(\s)2(?!\d)/g,'$1שתיים'],[/(\s)3(?!\d)/g,'$1שלוש'],[/(\s)4(?!\d)/g,'$1ארבע'],[/ · /g,', ']];
const aloud=t=>SAID.reduce((s,[a,b])=>s.replace(a,b),t);
// the voices of the browser, the most natural first; kept apart as women and men where the name tells
const NATURAL=/natural|neural|online|premium|enhanced|siri/i,WOMAN=/hila|carmit|female|heb|hec/i,MAN=/avri|asaf|male|hed|hee/i;
const webVoices=()=>{const l=(window.speechSynthesis?.getVoices?.()||[]).filter(v=>/^(he|iw)([-_]|$)/i.test(v.lang)&&(v.localService||opt.netVoice!==false));return l.sort((a,b)=>NATURAL.test(b.name)-NATURAL.test(a.name))};
function webVoice(m){
 try{
  const line=aloud(m.line),she=HER.test(m.who);if(window.KaplanAudio?.ready?.()){window.KaplanAudio.tell(line,she?1.06:.92);return true}
  const engine=window.speechSynthesis,all=webVoices();if(!all.length)return false;const best=NATURAL.test(all[0].name)?all.filter(v=>NATURAL.test(v.name)):all,own=best.filter(v=>(she?WOMAN:MAN).test(v.name)),v=(own.length?own:best)[([...m.who].reduce((n,c)=>n*31+c.charCodeAt(0)|0,7)>>>0)%(own.length||best.length)];
  const q=new SpeechSynthesisUtterance(line),h=[...m.who].reduce((n,c)=>n*31+c.charCodeAt(0)|0,3)>>>0;q.lang=v.lang.replace('_','-');q.voice=v;q.rate=m.street?1.02:1.10+.07*(h%5)/4;q.pitch=(own.length?1:she?1.12:.86)*(.94+.12*((h>>4)%7)/6);if(engine.paused)engine.resume();engine.speak(q);return true
 }catch{return false}
}
