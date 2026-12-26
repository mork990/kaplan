// What the commander sees in the street itself: a person to talk to, a scene where hands are needed.
function refresh(){
 if(!nowGame())return;meetScene()
}
function updateGame(dt,now){
 const stepTime=clamp((now-autoClock)/1000,0,.45);autoClock=now;
 if(paused()||!nowGame())return;
 // eyes on the tablet: the shift goes on, slower
 tableStep(stepTime);const slow=tablet.up?.35:1;if(!ride||ride.live&&!ride.dark)advance(stepTime*pace*slow);
 if(nowGame()&&!paused()){keepWalking(dt*(tablet.up?.5:1));follow(dt);followStep(dt);huntStep();flareStep();deedStep();rainStep(dt);giveStep(dt*(tablet.up?.5:1));if(now-uiTime>85){refresh();uiTime=now}}
}
window.addEventListener('pagehide',cache);
document.addEventListener('visibilitychange',()=>{autoClock=performance.now();if(document.hidden){cache();reset()}});
window.addEventListener('keydown',e=>{if(!nowGame()||paused()||tablet.up||e.repeat)return;const n=['Digit1','Digit2','Digit3','Digit4'].indexOf(e.code);if(n>=0&&!sayEl.hidden)sayEl.children[n]?.click()});
// Android back: close the page, then lower the tablet, then bring up the settings
window.androidBack=()=>{const d=document.querySelector('.dlg[open]');if(mode==='result'){$('result').close();home();return true}if(d){d.close();return true}if(handset.open){handset.hide();return true}if(horn11.open){horn11.hide();return true}if(scope11){scope(false);return true}if(mode==='home')return false;if(tablet.up)tablet.lower();else tablet.raise('pSet');return true};
$('sound').onclick=()=>{toggleSound();write('audio',opt.sound)};

// Michal speaks for the organisers. What you agree with her before the rally changes how the run to the highway starts.
const liaison={who:'מיכל',open:'מיכל, מהמארגנים. יש קבוצה של צעירים שמדברת על לרדת לאיילון, והם לא איתנו. מה אתה צריך ממני?',say:[
 ['שהבמה תבקש להישאר בצומת, וסדרנים יעמדו בירידה','סגור. שלושים סדרנים שלי בירידה, והנואמים יגידו את זה.',g=>{lift(g,'breach_s',5,5);lift(g,'crush',2,3);calm(-.03)},'הסדרנים של המארגנים יקנו לך זמן בירידה'],
 ['לסיים בזמן, ולפזר מייד','הרישיון עד אחת עשרה וחצי. אני לא מבטיחה.',g=>{lift(g,'breach_s',0,-4);calm(.03)},'בלי עזרה מהבמה, הלחץ בירידה יתחיל חזק יותר']]};
const atLiaison=()=>nowGame()&&game.brief&&(game.t<10||stagedAt?.id==='meet')&&game.prep===undefined&&Math.hypot(x+47.51,y-6.47)<4.55;
function agree(i){const [line,back,fx,lesson]=liaison.say[i];game.prep=i;stagedAt=null;fx(game);(game.lessons||(game.lessons=[])).push([minutes(game.t),liaison.who,line,lesson,i]);cache();refresh();speakUp('אתה',line,1700);setTimeout(()=>{if(nowGame())speakUp(liaison.who,back,4200)},1500);setTimeout(()=>{if(nowGame())note(lesson,3400)},4300)}
