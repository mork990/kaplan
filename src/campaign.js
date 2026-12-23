// Local campaign state. A report's coordinates are virtual locations within the level.
const sites=[
 ['קפלן',-48,-12,1.30,2.4,0],['קפלן מערב',-76,-10,1.30,4.4,1],['רחבת הקריה',5,94,-1.2,1.2,7],['צומת בגין',-6,-2,1.0,1.8,2],['הירידה דרומה',210,-75,-3.02,.4,11],['הירידה צפונה',343,-69,-3.04,1.3,14],['איילון דרום',239,-169,.05,-9.17,12],['איילון צפון',295,-131,.06,-9.17,13],['גשר השלום',263,-51,1.,1.3,10],['בגין צפון',10,82,-.5,1.2,3],['דרך השלום',41,-10,1.5,1.0,17]];
const points=sites.map(([name,a,b,d,h,view])=>{
 let u=a+Math.sin(d)*7.1,v=b+Math.cos(d)*7.1,w=floorAt(u,v,h-1.675);
 return {name,a,b,d,h,view,u,v,w:Number.isFinite(w)?w:h-1.675}
});
const units=[['רפואה','med'],['קשרי קהילה','people'],['סיור','shield'],['סיוע בדרכים','road'],['ליווי אזרחים','public'],['קישור תחבורה','transit']];
const cases={
 family:[0,1,'ילד מחפש את אביו','אחד הסדרנים נשאר עם ילד ליד מעבר החצייה. אביו מנסה למצוא אותו בין הדגלים.','חבר בין המשפחה לסדרן','המשפחה התאחדה. הסדרן נשאר לעזור.','המשפחה נאלצה להמשיך בחיפושים.',[3,8,0]],
 access:[2,1,'המעבר ברחבה נחסם','משתתפת בכיסא גלגלים לא יכולה לצאת מהרחבה בגלל הצפיפות. המארגנים מחכים לתיאום.','תאם מעבר נגיש','נפתח מעבר נגיש והעצרת נמשכת.','כמה משתתפים נשארו בלי מעבר נגיש.',[5,7,0]],
 faint:[1,0,'משתתף מרגיש רע','משתתף התיישב על המדרכה ומבקש סיוע. החברים שלו ממתינים לידו.','לווה את הפנייה למוקד רפואי','האיש קיבל מענה רפואי.','הסיוע הרפואי התעכב.',[11,3,0]],
 water:[9,0,'התייבשות ברחבה','שתי משתתפות מרגישות חולשה. מתנדבים ממתינים למענה רפואי.','קשר בין המתנדבים למוקד','המשתתפות קיבלו סיוע.','ממתינים זמן רב לסיוע.',[9,3,0]],
 press:[3,2,'עימות עם צוות צילום','צלמת מדווחת על דחיפות ועל נזק למצלמה. היא רוצה להמשיך לסקר בבטחה.','שוחח עם הצלמת והסדרנים','העימות הסתיים והצוות ממשיך לסקר.','הצלמת נאלצה לעזוב והציוד ניזוק.',[8,8,6]],
 rumor:[9,1,'שמועה על ביטול העצרת','הודעה לא מאומתת עוברת בקהל. אנשים נעים בשני כיוונים ומבקשים הבהרה.','אמת את ההודעה מול המארגנים','המארגנים פרסמו הבהרה. הצפיפות ירדה.','השמועה הגבירה את הלחץ ברחבה.',[3,9,0]],
 queue:[10,1,'עומס בתחנה','נהגים ונוסעים לא מצליחים לקבל מידע על הנסיעות. התור גולש למעבר.','תאם עדכון לנוסעים','הנוסעים קיבלו מידע והתור התקצר.','ההמתנה הארוכה יצרה מתח.',[3,6,0]],
 driver:[2,2,'תקרית ליד רכב','נהג מרגיש מאוים בעקבות ויכוח. דווח על פגיעה בשמשה. עוברי אורח מבקשים עזרה.','קבל דיווח מהנהג ומהעדים','הנהג קיבל סיוע ונמנע נזק נוסף.','העימות נמשך ונגרם נזק נוסף לרכב.',[11,5,12]],
 march:[3,1,'העצרת הופכת לצעדה','המארגנים מבקשים איש קשר. משפחות רוצות להמשיך בהפגנה ואחרות מבקשות לצאת.','תאם הודעה משותפת','המשפחות קיבלו עדכון. הלחץ בהמשך יפחת.','הצעדה יצאה ללא תיאום. הלחץ בהמשך יעלה.',[5,9,0]],
 ramp:[4,2,'ניסיון לחסום את הכביש','חלק מהצועדים מתקרבים לכביש. הנהגים דואגים, והמארגנים מציעים לסייע.','פתח שיחה עם נציגי הצעדה','נציגים הצטרפו לשיחה. הסיכון לנהגים ירד.','הדיווח התפתח לחסימה ממושכת.',[9,4,6]],
 north:[5,1,'לחץ בירידה צפונה','קבוצה נעצרה ויש חילופי צעקות עם נהגים. משפחות מנסות לצאת מהצפיפות.','העבר עדכון מרגיע למשפחות','המשפחות יצאו מהצפיפות בשלום.','הנוסעים נשארו ללא מענה.',[8,5,4]],
 road:[6,2,'חסימה באיילון דרום','התנועה עומדת. נהגים ומפגינים מתווכחים ומתקבלים דיווחים על דחיפות. צריך לסיים את האירוע ללא נפגעים.','קבל הסכמה לסיום העימות','הוויכוח הסתיים והתנועה חוזרת בהדרגה.','העימות החמיר והחסימה התארכה.',[15,7,10]],
 traffic:[7,1,'חסימה באיילון צפון','נהגים תקועים ומבקשים עדכון. נציגי המוחים מוכנים לדבר על סיום החסימה.','תאם סיום מוסכם','הושגה הסכמה והתנועה שבה בהדרגה.','ההידברות נקטעה. נגרמו נזקים לכלי רכב.',[10,9,11]],
 injured:[7,0,'בקשת עזרה מהכביש','אדם שנפל בהתקהלות מבקש סיוע רפואי. אזרחים נשארו איתו.','קשר את העדים למוקד הרפואי','התקבל אישור שהפצוע מטופל.','הפצוע המתין זמן ממושך לטיפול.',[16,4,0]],
 smoke:[8,2,'עשן על הגשר','התקבל דיווח על עשן ופגיעה ברכוש. צוותי הכיבוי במשחק עודכנו. דרוש קשר עם האזרחים במקום.','אסוף דיווחים מהאזרחים','העשן התפזר. שירותי החירום סיימו את הטיפול.','הנזק לרכוש התרחב.',[7,2,17]],
 last:[0,1,'האחרונים בקפלן','הקהל מתפזר. אנשים שאיבדו קשר עם חברים מבקשים עזרה לפני סיום המשמרת.','חבר בין הקבוצות','המארגנים אישרו שהקבוצות התאחדו.','חלק מהפניות נותרו פתוחות.',[2,7,0]]
};
const stages=['התכנסות','העצרת','הצעדה','לילה באיילון','פיזור'];
const stageAt=t=>t<0?0:t<46?0:t<96?1:t<144?2:t<213?3:4;
const maxTime=252,clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
const book='kaplan09.',read=(k,def)=>{try{return JSON.parse(localStorage.getItem(book+k))??def}catch{return def}},write=(k,v)=>{try{localStorage.setItem(book+k,JSON.stringify(v))}catch{}};
let career=read('career',{plays:0,best:0,merit:0}),save=read('shift',null),game=null,mode='home',focus=null,holding=0,holdKey=null,uiTime=0,lastSave=0,autoClock=0,toastSeq=0,escorts=[],scramble=false;
const scenarios=(seed,hard)=>{
 let v=seed%2,w=(seed>>1)%2;
 return [[0,'family'],[16,v?'water':'faint'],[30,'access'],[52,'press'],[61,w?'queue':'rumor'],[78,'driver'],[96,'march'],[110,'ramp'],[119,'north'],[145,'road'],[154,'traffic'],[164,'injured'],[191,'smoke'],[214,'last']].map(([t,id],i)=>[Math.max(0,t+(i&&i<13?((seed*13+i*3)%7)-3:0)),id])
};
const nowGame=()=>game&&mode==='play';
const minutes=t=>{const a=Math.floor(20*60+30+(t<0?5*t/3:380*t/maxTime));return String(Math.floor(a/60)%24).padStart(2,'0')+':'+String(a%60).padStart(2,'0')};
const eventPos=e=>points[cases[e.id][0]],dist=e=>{let p=eventPos(e);return Math.hypot(x-p.u,y-p.v,z-p.w-1.675)};
const active=()=>game?.open.find(i=>i.id===focus)||game?.open[0];
const chosen=e=>e?.crew?.length>0;
const goalList=['סיוע אישי בשתי זירות','רצף של 8 קריאות שטופלו','סיום עם 95 נקודות בטיחות ומעלה','סיום ללא נזק לרכוש'];
const goalWon=g=>[g.help>=2,g.highest>=8,g.score[0]>=95,g.score[2]===100][g.goal];
function newShift(hard){
 const seed=career.plays*5+2;
 game={t:-18,brief:false,officers:dispatchBase.map(p=>p.slice()),seed,goal:career.plays%4,hard,queue:scenarios(seed,hard),open:[],log:[],score:[100,100,100],busy:units.map(()=>-18),help:0,combo:0,highest:0,bonus:0,busyGuard:-18,bridge:0,decisions:[],focus:null};
 focus=null;launch(false)
}
function launch(resume){
 lastRoster='';mode='play';$('home').hidden=true;document.body.classList.add('shift');$('hud').hidden=false;night=.86;escorts=[];reset();
 if(resume){game=save;focus=game.focus;choose(game.loc[5]);[x,y,z,yaw,pitch]=game.loc}
 else {choose(0);x=hq[0];y=hq[1];z=hq[2]+1.675;yaw=1.241;pitch=-.071}
 travel=null;night=game.t<0?.58+.23*clamp(1+game.t/18):.81+.19*clamp(game.t/105);
 if(!opt.sound&&read('audio',true))try{toggleSound()}catch{}
 if(!game.brief)speak("ערב טוב מפקד, כאן יעל בחפ״ק. ממתינה לבדיקת קשר");autoClock=performance.now();follow(0);advance(0);if(resume){let waiting=game.open.find(e=>decisions[e.id]&&e.path===undefined);if(waiting)choice(waiting)}refresh();cache();dirty=true
}
function cache(){
 if(!nowGame())return;game.focus=focus;if(idx!==4)game.loc=[x,y,z,yaw,pitch,idx];
 if(game.loc){write('shift',game);save=game}
}
function signal(type){
 if(!soundCtx||!opt.sound)return;
 let ctx=soundCtx,tm=ctx.currentTime;for(let [i,n] of (type===1?[612,920]:type===2?[415,280]:[880,680]).entries()){
 let note=ctx.createOscillator(),g=ctx.createGain();note.frequency.value=n;let st=tm+i*.105;
 g.gain.setValueAtTime(.001,st);g.gain.exponentialRampToValueAtTime(.065,st+.016);g.gain.exponentialRampToValueAtTime(.001,st+.093);
 note.connect(g).connect(master);note.start(st);note.stop(st+.111)}
}
function say(t,type=0){
 $('notice').textContent=t;$('notice').hidden=false;const serial=++toastSeq;signal(type);
 setTimeout(()=>{if(toastSeq===serial)$('notice').hidden=true},3700)
}
function openCase(id){
 const c=cases[id],large=['press','driver','ramp','road','traffic','smoke'].includes(id);
 let relief=['ramp','road','traffic','north'].includes(id)?game.bonus+game.bridge:0;
 const span=(game.hard?34:48)+relief+(id==='family'?8:0);
 let e={id,start:game.t,end:game.t+span,span,work:0,need:(large?23:15)+(game.hard?4:0),crew:[],assisted:false};
 const plan=openingPlan[game.prep];
 if(plan&&(plan[2]===id||plan[2]==='medical'&&(id==='water'||id==='faint'))){
   e.prepared=true;e.work=6;e.span+=4;e.end+=4;speak(plan[3]);
 }
 game.open.push(e);
 if(!active()||!focus||!game.open.some(a=>a.id===focus)||chosen(active())||active()?.assisted)focus=id;
 say(e.prepared?('תיאום מוקדם · '+plan[3]):(id==='family'?'לחץ על הדיווח לפתיחת הקשר':eventPos(e).name+'  ·  '+c[2]));dirty=true;
 speak(eventPos(e).name+". "+c[2]);if(decisions[id]){cache();choice(e)}
}
function dispatch(id,i){
 let e=game.open.find(a=>a.id===id);if(!e||game.busy[i]>game.t||e.crew.some(c=>c.n===i))return;
 let s=game.t;const a=journey(e,i);if(!a.path)return;
 e.crew.push({n:i,start:s,at:s+a.delay,path:a.path});game.busy[i]=9999;
 focus=id;closeRadio();say(units[i][0]+' בדרך אל '+eventPos(e).name+' · '+timeLeft(a.delay)+' שנ׳');cache();refresh()
}
function complete(e,ok){
 const c=cases[e.id],g=game;
 const ratio=clamp((e.end-g.t)/e.span),late=ok&&ratio<.15;
 let loss=ok?(late?.22:0):1;
 let penalty=c[7].map((v,i)=>Math.round(v*loss));g.score=g.score.map((v,i)=>Math.max(0,v-penalty[i]));
 if(ok&&e.goodwill)g.score[1]=Math.min(100,g.score[1]+5);if(e.id==='march')g.bonus=ok?5:-4;
 if(e.id==='ramp')g.bonus+=ok?3:-3;
 for(let q of e.crew){
   const reached=q.at<=g.t;
   g.officers[q.n]=reached?jobPoint(e):unitPose(q.n).slice(0,3);
   g.busy[q.n]=g.t+(g.hard?6:3);
  }
 if(ok){g.combo++;g.highest=Math.max(g.highest,g.combo)}else g.combo=0;
 g.log.push({id:e.id,path:e.path,ok,penalty,late,assist:e.assisted,at:minutes(g.t),crew:e.crew.map(q=>q.n)});
 g.open.splice(g.open.indexOf(e),1);if(focus===e.id)focus=g.open.find(a=>!chosen(a))?.id||g.open[0]?.id||null;
 if(holdKey===e.id)cancelHold();
 say((late?'מענה מאוחר · ':'')+c[ok?5:6],ok?1:2);cache();dirty=true
}
function advance(dt){
 if(!nowGame())return;const g=game;
 if(!g.brief)return;
 g.t+=dt;updateTeams();
 if(g.t<0){night=.58+.23*clamp(1+g.t/18);
  if(g.t>=-14&&!g.lead){g.lead=true;say('קצינת הקשר · משפחות מתחילות להגיע לקפלן');speak('מפקד, הסדרנים מדווחים על התכנסות שקטה בקפלן')}
  if(g.t>=-6&&!g.watch){g.watch=true;say('החפ״ק מחובר · אפשר לנהל קריאות גם מרחוק')}
  if(g.t-lastSave>1.5||g.t<lastSave){cache();lastSave=g.t}return
 }
 while(g.queue.length&&g.t>=g.queue[0][0]){openCase(g.queue.shift()[1]);if(panel.open){refresh();return}}
 if(g.busyGuard>g.t)cancelHold();if(holdKey){let a=active();if(!a||a.id!==holdKey||dist(a)>4.65||a.assisted)cancelHold();
 else {holding+=dt/pace;if(holding>=1.45){a.assisted=true;g.help++;a.work+=10;a.end+=5;a.span+=5;cancelHold();say('הפמליה מסייעת בשטח · ניתן זמן נוסף',1);cache()}}}
 for(let e of [...g.open]){
  let c=cases[e.id];let speed=e.assisted?.49:0;
  for(let q of e.crew)if(q.at<=g.t)speed+=1.54*matchTeam(q.n,e.id);
  e.work+=dt*speed;
  if(e.work>=e.need)complete(e,true);else if(e.end<=g.t)complete(e,false)
 }
 if(!g.queue.length&&!g.open.length&&g.t>=217){finish();return}
 night=.81+.19*clamp(g.t/105);if(g.t-lastSave>2||lastSave>g.t){cache();lastSave=g.t}
}
function waitStatus(i){return game.busy[i]>game.t?(game.busy[i]>9000?'במשימה':timeLeft(game.busy[i]-game.t)+' שנ׳'):'פנוי'}
function toSite(id){
 let e=game.open.find(q=>q.id===id);if(!e)return;focus=id;
 walkTo(jobPoint(e),eventPos(e).name,id)
}
function finish(){
 const g=game;travel=null;mode='result';cancelHold();reset();save=null;write('shift',null);
 const cleared=g.log.filter(q=>q.ok).length,total=g.log.length;
 const result=Math.round(.54*g.score[0]+.20*g.score[1]+.16*g.score[2]+10*cleared/total);
 let prev=career.best;career.best=Math.max(prev,result);career.plays++;career.merit+=cleared*10+g.help*5+g.highest*2+(goalWon(g)?40:0);write('career',career);
 $('hud').hidden=true;document.body.classList.remove('shift');$('notice').hidden=true;
 $('result').innerHTML='<div class="cap">סיום משמרת &nbsp; / &nbsp; '+minutes(g.t)+'</div><h2>'+ (result>89?'הרחובות נרגעו':result>=65?'המשמרת הסתיימה':'לילה קשה בעיר')+'</h2><div class="finalgrid"><strong>'+result+'<small> / 100</small></strong><div>טופלו '+cleared+' מתוך '+total+' קריאות<br>סיוע אישי ב־'+g.help+' זירות · רצף שיא '+g.highest+'<br>שיא אישי '+career.best+(prev&&result>prev?' · שיא חדש':'')+'</div></div>'+
 '<p>בטיחות '+g.score[0]+' · אמון '+g.score[1]+' · שמירה על רכוש '+g.score[2]+'</p><div class="results">'+g.log.map(q=>'<div><span dir=ltr>'+q.at+'</span> '+cases[q.id][2]+(q.path!==undefined?' · '+decisions[q.id][q.path+2][0]:'')+' · '+(q.crew.map(i=>units[i][0]).concat(q.assist?['פמליה']:[]).join(' + ')||'ללא מענה')+'<br><b class="'+(q.ok&&!q.late?'good':'bad')+'">'+(q.late?'מענה מאוחר · ':'')+cases[q.id][q.ok?5:6]+'</b></div>').join('')+'</div><p>'+(goalWon(g)?'יעד בונוס הושג · 40+ נקודות ניסיון':'יעד בונוס שלא הושג · '+goalList[g.goal])+'<br>ניסיון מצטבר '+career.merit+' · רמת אתגר זמינה בתפריט</p><button class="main" id="replay">למשמרת הבאה</button>';
 $('replay').onclick=()=>{$('result').close();home()};$('result').showModal();signal(1)
}
