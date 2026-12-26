// Recorded voices and the sound of the street. Every line of the game may have a recording (assets/voice); a line without one falls back to the voice of the phone.
const voiceIndex=@@file:assets/voice/voice.json@@,voiceRaw="@@b64:assets/voice/voice.gz@@";
let voiceBank=null,soundRoom=null,talkEnd=0;const decoded=new Map;
gunzip(voiceRaw).then(b=>{voiceBank=new Uint8Array(b)}).catch(()=>{});
const clip=k=>{const at=voiceIndex.lines[k]||voiceIndex.beds[k];if(!at||!voiceBank||!soundCtx)return null;if(!decoded.has(k)){if(decoded.size>40){const f=[...decoded.keys()].find(q=>voiceIndex.lines[q]);if(f)decoded.delete(f)}decoded.set(k,soundCtx.decodeAudioData(voiceBank.slice(at[0],at[0]+at[1]).buffer).catch(()=>null))}return decoded.get(k)};
// four ways to hear somebody: over the radio, in the street, through a loudspeaker, and your own voice
function room(){
 if(soundRoom||!soundCtx)return soundRoom;const c=soundCtx,node=(t,o)=>{const n=c['create'+t]();for(const [k,v] of Object.entries(o))n[k]instanceof AudioParam?n[k].value=v:n[k]=v;return n},run=(...l)=>{l.reduce((a,b)=>(a.connect(b),b));return l[0]};
 const curve=k=>{const f=new Float32Array(1024);for(let i=0;i<1024;i++){const t=i/511.5-1;f[i]=Math.tanh(t*k)/Math.tanh(k)}return f};
 // a hard street: early slaps from the towers and a short tail
 const ir=c.createBuffer(2,c.sampleRate*1.5,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);for(let i=0;i<d.length;i++){const t=i/c.sampleRate;d[i]=(Math.random()*2-1)*(.35*Math.exp(-t*4.6))*(t>.018?1:0)}for(const [t,g] of [[.031,.5],[.058,.36],[.097,.34],[.163,.26],[.244,.17]])d[Math.floor((t+ch*.007)*c.sampleRate)]+=g}
 const echo=node('Convolver',{normalize:true}),wet=node('Gain',{gain:.55});echo.buffer=ir;run(echo,wet,master);
 const radio=run(node('BiquadFilter',{type:'highpass',frequency:330,Q:.7}),node('BiquadFilter',{type:'peaking',frequency:1700,Q:.8,gain:4.5}),node('BiquadFilter',{type:'lowpass',frequency:3500,Q:.8}),node('WaveShaper',{curve:curve(1.9)}),node('DynamicsCompressor',{threshold:-22,ratio:7,attack:.004,release:.12}),node('Gain',{gain:.62}),master);
 const hissGain=node('Gain',{gain:0}),hs=node('BufferSource',{loop:true});hs.buffer=noise;run(hs,node('BiquadFilter',{type:'bandpass',frequency:1900,Q:.7}),hissGain,master);hs.start();
 const pa=node('StereoPanner',{}),paGain=node('Gain',{gain:.8});
 const self=run(node('BiquadFilter',{type:'lowshelf',frequency:240,gain:4}),node('Gain',{gain:.62}),master);
 const hornIn=c.createGain(),h1=node('BiquadFilter',{type:'highpass',frequency:480}),h2=node('BiquadFilter',{type:'lowpass',frequency:3600}),h3=node('WaveShaper',{curve:curve(2.2)});run(hornIn,h1,h2,h3,paGain,pa,master);const slap=node('Delay',{delayTime:.21}),sg=node('Gain',{gain:.34});run(h3,slap,sg,pa);sg.connect(slap);paGain.connect(echo);
 return soundRoom={echo,radio,hiss:hissGain,horn:hornIn,pa,paGain,self,node,run}
}
function placed(px,py,loud=1){const r=room(),d=Math.max(1.5,Math.hypot(px-x,py-y)),pan=r.node('StereoPanner',{pan:clamp(.85*Math.sin(Math.atan2(px-x,py-y)-yaw),-1,1)}),g=r.node('Gain',{gain:loud*1.15/(1+.32*d)}),f=r.node('BiquadFilter',{type:'lowpass',frequency:Math.max(900,11000/(1+.09*d))}),s=r.node('Gain',{gain:.10+.02*Math.min(12,d)});f.connect(g).connect(pan).connect(master);g.connect(s).connect(r.echo);return f}
async function playClip(k,to,rate=1){const b=await clip(k);if(!b)return 0;const s=soundCtx.createBufferSource();s.buffer=b;s.playbackRate.value=rate;s.connect(to);s.start();return b.duration/rate}
const heard=()=>opt.sound&&soundCtx&&read('voice',true);
// In the app the phone reads the line into memory first, so its voice can go through the radio, the loudspeaker or the street like a recording.
const phone={n:0,wait:new Map,made:new Map,names:null,her:[],him:[]},app=()=>window.KaplanAudio?.make&&window.KaplanAudio.ready()?window.KaplanAudio:null;
window.kaplanVoice=(id,ok)=>{const w=phone.wait.get(id);phone.wait.delete(id);w?.(ok)};
const readTo=(line,voice,pitch,rate)=>new Promise(done=>{
 const a=app(),id=++phone.n;if(!a||!soundCtx)return done(null);const late=setTimeout(()=>{phone.wait.delete(id);done(null)},5000);
 phone.wait.set(id,async ok=>{clearTimeout(late);try{done(ok?await soundCtx.decodeAudioData(await(await fetch('voice/'+id+'.wav')).arrayBuffer()):null)}catch{done(null)}});
 if(!a.make(line,voice,pitch,rate,id)){clearTimeout(late);phone.wait.delete(id);done(null)}
});
// how high a voice is, to tell the men's voices from the women's
function pitchOf(b){
 const v=b.getChannelData(0),R=b.sampleRate,N=Math.floor(R*.04),got=[];for(let s=0;s+N*2<v.length;s+=N){let e=0;for(let i=0;i<N;i++)e+=v[s+i]*v[s+i];if(e/N<.0008)continue;let best=0,at=0;for(let l=Math.floor(R/320);l<R/75;l++){let c=0,f=0;for(let i=0;i<N;i+=2){c+=v[s+i]*v[s+i+l];f+=v[s+i+l]*v[s+i+l]}c/=Math.sqrt(e*f)+1e-9;if(c>best*1.04){best=c;at=l}}if(best>.8)got.push(R/at)}
 got.sort((a,b)=>a-b);return got[got.length>>1]||0
}
async function meetVoices(){
 if(phone.names||!app())return;
 // a voice of the network is the same person as the one on the phone, only far more natural. Without a connection the one on the phone takes over
 const all=app().voices().split('|').filter(Boolean),net=opt.netVoice===false?[]:all.filter(n=>/network/i.test(n)),base=n=>n.replace(/-(network|local|language)$/i,'');phone.local=n=>all.find(m=>m!==n&&base(m)===base(n)&&!/network/i.test(m))||all.find(m=>!/network/i.test(m));
 phone.names=[...net,...all.filter(n=>!/network/i.test(n)&&!net.some(m=>base(m)===base(n)))].slice(0,8);const kept=read('voices2',null);
 if(kept&&kept.all===phone.names.join())Object.assign(phone,{her:kept.her,him:kept.him});
 else{for(const n of phone.names){const b=await readTo('ערב טוב, מדברים מהחמ״ל בתל אביב',n,1,1);if(b)(pitchOf(b)>165?phone.her:phone.him).push(n)}if(phone.her.length+phone.him.length)write('voices2',{all:phone.names.join(),her:phone.her,him:phone.him})}
}
// everybody keeps one voice for the whole night
function castVoice(who){
 const h=[...who].reduce((n,c)=>n*31+c.charCodeAt(0)|0,7)>>>0,she=HER.test(who),own=she?phone.her:phone.him,list=own.length?own:phone.names||[],yael=who.includes('יעל');
 return [list[yael?0:list.length>1?1+h%(list.length-1):0]||'',yael?1:(own.length?1:she?1.18:.84)*(.93+.14*((h>>4)%16)/15),yael?1.12:1.06+.12*((h>>9)%8)/7]
}
function spoken(who,line){
 const key=who+'|'+line;if(voiceIndex.lines[line]&&voiceBank)return clip(line);if(!app()||!phone.names)return null;
 if(!phone.made.has(key)){if(phone.made.size>30)phone.made.delete(phone.made.keys().next().value);const [v,p,r]=castVoice(who),t=aloud(line);phone.made.set(key,readTo(t,v,p,r).then(b=>b||(/network/i.test(v)?readTo(t,phone.local(v)||'',p,r):null)).then(b=>{if(!b)phone.made.delete(key);return b}))}return phone.made.get(key)
}
const prime=(who,line)=>{if(heard())spoken(who,line)};
function play(b,to){const s=soundCtx.createBufferSource();s.buffer=b;s.connect(to);s.start();return b.duration}
// what you hear behind whoever holds the button down: rotors, a crowd, a quiet van
const BEHIND=[[/מסוק/,'heli',.55,1.12],[/ברק|סלע|בילוש|פרשים|מכת״זית|איילון|בגין|הצומת|קפלן|השלום/,'hot',.42,1],[/סיור|תנועה|מד״א|כיבוי|חבלה|הידברות|סדרנים/,'talk',.30,1],[/חפ״ק|דוברות|מודיעין|מחוז|בקרת/,'talk',.045,.9]];
let behind=null;
async function backdrop(who){
 const q=BEHIND.find(b=>b[0].test(who));if(!q)return;const name=q[1]==='hot'?(game?.mood??.2)>.4?'anger':'talk':q[1],b=await clip(name);if(!b||performance.now()>talkEnd+200)return;hushBehind();
 const s=soundCtx.createBufferSource(),g=soundCtx.createGain(),t=soundCtx.currentTime;s.buffer=b;s.loop=true;s.playbackRate.value=q[3];g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(q[2],t+.06);s.connect(g).connect(room().radio);s.start(t,Math.random()*Math.max(.1,b.duration-1));behind={s,g}
}
function hushBehind(){if(!behind)return;const {s,g}=behind,t=soundCtx.currentTime;behind=null;g.gain.setTargetAtTime(.0001,t,.03);s.stop(t+.25)}
// over the radio; the net waits until the sentence is over
async function radioVoice(m){
 if(!heard())return;const r=room(),wait=spoken(m.who,m.line);talkEnd=performance.now()+(wait?5200:400);
 const b=wait&&await wait;let d=0;r.hiss.gain.setTargetAtTime(.016,soundCtx.currentTime,.02);if(b){d=play(b,r.radio);talkEnd=performance.now()+d*1000+120}else{const some=webVoice(m);talkEnd=performance.now()+(some?m.line.length*66:500)}
 backdrop(m.who);clearTimeout(radioVoice.t);radioVoice.t=setTimeout(()=>{r.hiss.gain.setTargetAtTime(0,soundCtx.currentTime,.05);hushBehind()},d?d*1000+90:Math.max(900,talkEnd-performance.now()))
}
const talking=()=>performance.now()<talkEnd;
// somebody standing in front of you
async function streetVoice(who,line,at){
 if(!heard()||who==='אתה')return;const wait=spoken(who,line),b=wait&&await wait;if(b)play(b,!at?room().self:placed(at[0],at[1],1.5));else webVoice({who,line,street:true})
}
// the loudspeaker: loud, narrow, and it comes back from the towers
async function loudspeaker(line,from){
 if(!heard())return;const r=room(),[a,b]=from||[-32.5,-3.8],d=Math.hypot(a-x,b-y),wait=spoken('כריזה',line),s=wait&&await wait;r.pa.pan.value=clamp(.8*Math.sin(Math.atan2(a-x,b-y)-yaw),-1,1);r.paGain.gain.value=1.5/(1+.012*d);
 if(s)play(s,r.horn);else webVoice({who:'כריזה',line})
}
