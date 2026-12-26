// The command net: who speaks, in what order, and what is only written in the log.
let askedPhone=0,phoneTalks=false;
function initRadio(){
 if(air)air.reset();
 air=createNet({
  log:game.netLog||(game.netLog=[]),
  show(m){m&&m.quiet?0:m?subtitle(m.who.split(' · ')[0],m.line):subtitle('')},
  click(on){if(opt.sound)rxClick(soundCtx,master,on)},
  talk(m){
   if(!opt.sound||!read('voice',true))return;
   radioVoice(m)
  },
  speaking(){if(talking())return true;const now=performance.now();if(now-askedPhone>120){askedPhone=now;phoneTalks=!!(window.KaplanAudio?.busy?.()||window.speechSynthesis?.speaking)}return phoneTalks},
  stop(){window.KaplanAudio?.hush?.();window.speechSynthesis?.cancel?.()}
 })
}
function tx10(who,line,tag='',urgent=0,quiet=false){
 if(!nowGame())return;if(!air)initRadio();
 const own=who==='קודקוד';if(!own&&!quiet)prime(who,line);air.send(who,line,minutes(game.t),tag,urgent,quiet)
}
function listen10(){
 if(!nowGame()||document.hidden)return;
 if(air)air.step(performance.now());
 if(!opt.sound||!soundCtx)return;
 let n=Math.floor(clock*4);
 if(n===beatId)return;beatId=n;
 let [a,b]=pathHorse(n%3,clock),dist=Math.hypot(a-x,b-y);
 hoofBeat(soundCtx,master,Math.exp(-dist*.18),Math.sin(Math.atan2(a-x,b-y)-yaw),n%4)
}
