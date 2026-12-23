const panel=$('panel'), homeEl=$('home');
let paused=()=>!!document.querySelector('dialog[open]')||document.hidden;
function sheet(name,html,back=''){
 reset();cancelHold();panel.dataset.page=back;panel.innerHTML='<div class="top"><div class="cap">'+name+'</div><button id="closeSheet" aria-label="סגירה">×</button></div>'+html;
 if(!panel.open)panel.showModal();panel.scrollTop=0;$('closeSheet').onclick=closeRadio
}
function closeRadio(){panel.close();autoClock=performance.now();dirty=true}
panel.onclose=()=>{reset();autoClock=performance.now();dirty=true}
function home(){
 game=null;mode='home';$('hud').hidden=true;$('tourBack').hidden=true;document.body.classList.remove('shift');
 $('notice').hidden=true;homeEl.hidden=false;travel=null;night=.71;choose(0);x=-61.74;y=-.42;z=grade(x,y)+1.675;yaw=1.096;pitch=.089;
 $('badges').textContent=save?'משמרת שמורה · '+minutes(save.t)+' · '+save.log.length+' קריאות הסתיימו':career.plays?'שיא אישי '+career.best+'  /  100   ·   '+career.merit+' ניסיון':'כ־10 דקות  ·  14 קריאות  ·  שמירה אוטומטית';
 if(!save&&career.plays)$('brief').textContent='יעד בונוס למשמרת הבאה · '+goalList[career.plays%4]+'. השגת היעד תוסיף 40 נקודות ניסיון. גם במשמרת הזו בטיחות הציבור קודמת לכל.';
 else if(save)$('brief').textContent='ממשיכים מאותה נקודה עם הצוותים והקריאות שנשמרו. יעד הבונוס שלך · '+goalList[save.goal]+'.';
 else $('brief').textContent='המשמרת מתחילה בחפ״ק. שישה צוותים ממתינים בקשר. צא עם המלווים שלך לרחוב ושמור על הציבור כשההפגנה מתרחבת.';
 $('start').textContent=save?'המשך משמרת':career.plays?'משמרת חדשה':'כניסה לחפ״ק';
 $('hard').hidden=!career.plays||!!save;dirty=true;
 if(soundCtx)soundCtx.suspend()
}
$('start').onclick=()=>{if(opt.sound&&soundCtx)soundCtx.resume();if(save)launch(true);else newShift(false)};
$('hard').onclick=()=>{if(opt.sound&&soundCtx)soundCtx.resume();newShift(true)};
$('tour').onclick=()=>{homeEl.hidden=true;mode='tour';night=0;if(soundCtx&&opt.sound)soundCtx.resume();$('tourBack').hidden=false;choose(0)};
$('tourBack').onclick=home;
function guide(){sheet('מדריך קצר','<h2>המשמרת שלך</h2><p><b>הליכה ומבט</b> · התחל בבדיקת קשר בחפ״ק ולחץ על יציאה ברגל. הג׳ויסטיק מניע ומסובב אותך. גרור על הנוף כדי להסתכל. שני המלווים נשארים איתך.</p><p><b>קשר</b> · לחץ על כרטיס הדיווח. בחר קריאה וצוות פנוי. ירוק מציין התאמה לקריאה. בדוק גם את זמן ההגעה. אפשר לשלוח כמה צוותים, אבל הם יישארו תפוסים עד לסיום הטיפול. הזמן נעצר כשהקשר פתוח.</p><p><b>סיוע אישי</b> · לחץ על הליכה לזירה, התקדם עם הפמליה ברצף והחזק את לחצן הסיוע. הפמליה תישאר לעזור. באירוע מורכב כדאי לשלב גם צוות.</p><p><b>ניקוד</b> · בטיחות הציבור קובעת 54% מהציון, אמון הציבור 20%, שמירת הרכוש 16% ופתרון הקריאות 10%. גם טיפול מאוחר עלול לעלות בנקודות. אין ניקוד על מעצרים.</p><button class="main" id="resumeBtn">הבנתי</button>');$('resumeBtn').onclick=closeRadio}
$('guide').onclick=guide;
$('story').onclick=()=>{sheet('תל אביב  /  12.12.2026','<h2>מה קרה במוצאי שבת?</h2><p>בהפגנת הימין נגד הממשלה החדשה גדל הקהל בקפלן לאורך הערב. בהמשך דווח על עימותים, על פגיעה בעיתונאים ועל חסימת נתיבי איילון למשך כחמש שעות. דווח גם על נזק לרכוש ועל אש בסביבת גשר השלום.</p><p><b>עיבוד למשחק</b> · השעות דחוסות. הקריאות בקשר, הדמויות, המיקום המדויק של כל אירוע ותוצאות הבחירות נכתבו למשחק. רוב האנשים במרחב משתתפים בעצרת שקטה. הציון מתייחס לאופן הטיפול באזרחים.</p><p class="thin">מבוסס על דיווחי וואלה, ynet ו־N12 מ־12–13 בדצמבר. מקורות המפה מופיעים במצב הסיור. הסצנה אינה כלי ניווט או הדרכה מבצעית.</p><button class="main" id="resumeBtn">חזרה</button>');$('resumeBtn').onclick=closeRadio}
function pauseGame(){
 if(!nowGame()||paused())return;cache();
 sheet('משמרת בהשהיה  ·  '+minutes(game.t),'<h2>'+stages[stageAt(game.t)]+'</h2><p>יעד בונוס · '+goalList[game.goal]+' '+(goalWon(game)?'✓':'')+'<br>המשמרת נשמרת במכשיר. כל התנועה במשמרת נעשית ברגל.</p><div class="pair"><button id="settings7">הגדרות וצלילים</button><button id="spots7">בחירת יעד להליכה</button><button id="guide7">הדרכה</button><button id="home7">שמירה ותפריט</button></div><div class="log results">'+(game.log.slice(-4).reverse().map(q=>'<div>'+q.at+' · '+cases[q.id][q.ok?5:6]+'</div>').join('')||'אין עדיין קריאות שהסתיימו')+'</div><button class="main" id="resumeBtn">חזרה לשטח</button>');
 $('resumeBtn').onclick=closeRadio;$('guide7').onclick=guide;
 $('settings7').onclick=()=>{closeRadio();$('settings').click()};
 $('spots7').onclick=destinations;
 $('home7').onclick=()=>{cache();closeRadio();home()}
}
$('freeze').onclick=pauseGame;
function startBrief(){
 sheet('חפ״ק נייד   /   קבלת משמרת','<h2>מפקד, הקשר שלך פתוח</h2><p>כאן יעל, קצינת הקשר. ההתכנסות עוד קטנה. מיכל מהמארגנים מחכה לך ליד היציאה. כדאי לדבר איתה לפני שהקהל יגיע. אפשר גם להישאר בחפ״ק ולנהל את המשמרת בקשר.</p><div class="crewline"><b>6 צוותים</b>  ·  שני אנשי צוות בכל משימה  ·  שני מלווים אישיים</div><div class="teams">'+units.map(([n])=>'<div>'+n+'<small>מחובר</small></div>').join('')+'</div><button class="main" id="resumeBtn">קיבלתי · פתיחת המשמרת</button>','brief');
 $('resumeBtn').onclick=()=>{
  game.brief=true;closeRadio();cache();refresh();signal(1);speak('בדיקת קשר תקינה. אפשר לצאת לסיור בקפלן');say('הקשר תקין · צא דרך הפתח שמולך או לחץ על יציאה ברגל')
 }
}
function desk(){
 if(!game.brief){startBrief();return}
 const g=game;
 sheet(atPost()?'חפ״ק נייד  /  יומן המשמרת':'קשר עם החפ״ק  /  יומן המשמרת','<h2>תמונת מצב · '+minutes(g.t)+'</h2><div class="crewline">'+g.open.length+' קריאות פעילות · '+g.busy.filter(v=>v<=g.t).length+' צוותים פנויים · '+g.log.length+' הסתיימו'+(g.prep!==undefined?' · תיאום מוקדם עם מיכל · '+openingPlan[g.prep][0]:'')+'</div><div class="teams">'+units.map(([n],i)=>{
  const task=g.open.find(e=>e.crew.some(q=>q.n===i)),q=task?.crew.find(q=>q.n===i);
  return '<div>'+n+'<small>'+(task?(q.at>g.t?'בדרך · '+timeLeft(q.at-g.t)+' שנ׳':'בטיפול')+' · '+eventPos(task).name:waitStatus(i))+'</small></div>'
 }).join('')+'</div><div class="flex"><button class="main" id="jobs">קשר צוותים</button><button id="walkDesk">'+(atPost()?'יציאה ברגל':'חזרה ברגל לחפ״ק')+'</button></div><div class="results log">'+(g.log.slice(-5).reverse().map(q=>'<div>'+q.at+' · '+cases[q.id][q.ok?5:6]+'</div>').join('')||'<div>עדיין אין דיווחי סיום</div>')+'</div>');
 $('jobs').onclick=report;
 $('walkDesk').onclick=()=>atPost()?walkTo(outGate,'קפלן','gate'):walkTo(hq,'חפ״ק','hq')
}
function destinations(){
 if(!game.brief){startBrief();return}
 sheet('הליכה רציפה  /  בחירת יעד','<h2>לאן ממשיכים?</h2><p class="thin">הדמות תלך לאורך הרחובות. אפשר להסתכל מסביב תוך כדי הליכה. הזזת הג׳ויסטיק עוצרת את ההליכה האוטומטית.</p><div class="walkgrid">'+['חפ״ק',...points.map(p=>p.name)].map((name,i)=>'<button data-go="'+i+'">'+name+'</button>').join('')+'</div>');
 panel.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{let i=Number(b.dataset.go);walkTo(i?destination(points[i-1]):hq,b.textContent,i?'sector':'hq')})
}
$('desk8').onclick=desk;$('walk8').onclick=destinations;
function assignment(){
 if(!game.brief){startBrief();return}
 if(travel){stopWalk('ההליכה נעצרה');refresh();return}
 let a=active();
 if(!a){if(atPost())walkTo(outGate,'קפלן','gate');else destinations();return}
 if(dist(a)<4.65)report();else toSite(a.id)
}
function report(){
 if(!nowGame())return;
 if(!game.brief){startBrief();return}
 let a=active();
 let list=game.open.map(e=>'<button data-event="'+e.id+'" class="'+(a===e?'on':'')+'">'+eventPos(e).name+'<small>'+(chosen(e)?'בטיפול · ':'')+timeLeft(e.end-game.t)+' שנ׳</small></button>').join('');
 const c=a&&cases[a.id];
 const people=units.map(([name],i)=>{
 let q=a?.crew.find(q=>q.n===i),busy=game.busy[i]>game.t,best=c&&matchTeam(i,a.id)>.9;
 let eta=!busy&&a?journey(a,i).delay:0,late=a&&eta>a.end-game.t;
 let label=q?(q.at>game.t?'בדרך · '+timeLeft(q.at-game.t)+' שנ׳':'מטפל בזירה'):busy?waitStatus(i):!a?'פנוי':!Number.isFinite(eta)?'אין מסלול':late?'לא יגיע בזמן':(best?'מתאים · ':'הגעה · ')+timeLeft(eta)+' שנ׳';
 return '<button id="unit'+i+'" '+(busy||late||!a?'disabled':'')+' class="'+(best&&!busy&&!late?'best':'')+'">'+name+'<small>'+label+'</small></button>'
 }).join('');
 sheet('קשר  /  '+game.open.length+' קריאות פתוחות  ·  הזמן עצור','<div class="tabs">'+list+'</div>'+(a?'<h2>'+c[2]+'</h2><p>'+c[3]+(a.prepared?' '+openingPlan[game.prep][3]:'')+'</p><p class="thin good">'+(a.assisted?'הפמליה מסייעת':'בשטח · '+c[4])+' · טיפול '+Math.floor(100*a.work/a.need)+'%</p>':'<p>אין כרגע קריאה פתוחה. אפשר להמשיך בסיור.</p>')+'<div class="teams">'+people+'</div><div class="flex">'+(a?'<button id="direct" class="main">'+(dist(a)<4.65?'סיוע בשטח':'הליכה לזירה')+'</button>':'')+'<button id="back">חזרה לשטח</button></div>','radio');
 panel.querySelectorAll('[data-event]').forEach(b=>b.onclick=()=>{focus=b.dataset.event;refresh();report()});
 units.forEach((_,i)=>$('unit'+i).onclick=()=>a&&dispatch(a.id,i));
 $('back').onclick=closeRadio;if(a)$('direct').onclick=()=>{if(dist(a)<4.65){closeRadio();refresh()}else toSite(a.id)}
}
$('radio').onclick=report;$('join').onclick=assignment;
function cancelHold(){holdKey=null;holding=0;$('hold').style.setProperty('--done','0%')}
function beginHold(){let a=active();if(a&&game.t>=game.busyGuard&&!a.assisted&&dist(a)<4.65){holdKey=a.id;holding=0}}
$('hold').onpointerdown=e=>{$('hold').setPointerCapture(e.pointerId);beginHold()};
$('hold').onlostpointercapture=cancelHold;
function refresh(){
 if(!nowGame())return;smoke();$('liaison').hidden=!atLiaison()||!!travel;
 let g=game,a=active(),slots=g.busy.filter(v=>v<=g.t).length;
 $('hour').textContent=minutes(g.t);$('phase').textContent=stages[stageAt(g.t)]+'  ·  '+g.log.length+' מתוך 14';
 $('zone').textContent=atPost()?'חפ״ק קפלן':$('spot').textContent;
 $('desk8').textContent=atPost()?'שולחן חפ״ק':'חפ״ק';
 $('phase').textContent=g.t<0?(g.brief?'לפני העצרת':'קבלת משמרת'):$('phase').textContent;
 $('route8').hidden=!travel;
 if(travel)$('route8').textContent='הליכה · '+travel.label+'  /  '+Math.ceil(travel.total-travel.d)+' מ׳';
 document.querySelectorAll('#scorebox b').forEach((b,i)=>{b.textContent=g.score[i];b.className=g.score[i]<70?'warn':''});
 $('crew').textContent=(g.busyGuard>g.t?'הפמליה עסוקה '+timeLeft(g.busyGuard-g.t)+' שנ׳':'פמליה 2')+'  ·  '+slots+' צוותים פנויים'+(g.combo>=2?'  ·  רצף '+g.combo:'');
 $('join').hidden=false;$('spotlight').hidden=!a;$('hold').hidden=!a||dist(a)>4.65||a.assisted||g.t<g.busyGuard;
 if(!a){
  $('target').textContent=!g.brief?'תדריך ובדיקת קשר':atPost()?'ניהול המשמרת':'המשך בסיור';
  $('badge').textContent=!g.brief?'יעל  /  קצינת הקשר':'קשר  ·  '+slots+' צוותים פנויים';
  $('response').textContent=!g.brief?'לחץ כאן לקבלת המשמרת':g.t<0?'ההתכנסות מתחילה':'אין כרגע קריאות פתוחות';
  $('progress').style.width='0%';$('join').textContent=!g.brief?'בדיקת קשר':travel?'עצור הליכה':atPost()?'יציאה ברגל':'בחירת יעד';return}
 let c=cases[a.id],p=eventPos(a),d=dist(a);
 $('badge').textContent='קשר ('+g.open.length+') · '+p.name+' · '+timeLeft(a.end-g.t)+' שנ׳';
 $('target').textContent=c[2];$('response').textContent=(chosen(a)||a.assisted)?(a.assisted?'פמליה ':'')+a.crew.map(q=>units[q.n][0]+(q.at>g.t?' בדרך':'')).join(' + ')+' · '+Math.floor(100*a.work/a.need)+'%':'לחץ כדי לשלוח צוות';
 $('progress').style.width=100*(1-clamp((g.t-a.start)/a.span))+'%';
 $('progress').style.background=a.end-g.t<9?'#ff895f':'#83dcca';
 $('join').textContent=travel?'עצור הליכה':d<4.65?'שליחת צוות':'הליכה לזירה';
 if(!$('hold').hidden){$('hold').innerHTML=c[4]+'<br><small>החזק לסיוע עם הפמליה</small>';$('hold').style.setProperty('--done',(100*holding/1.45)+'%')}
 let theta=Math.atan2(p.u-x,p.v-y)-yaw;theta=Math.atan2(Math.sin(theta),Math.cos(theta));
 const asp=cv.width/cv.height,h=Math.max(.581,Math.min(.94,.885/asp)),X=p.u-x,Y=p.v-y,Z=p.w+2.38-z,D=X*Math.sin(yaw)+Y*Math.cos(yaw),F=D*Math.cos(pitch)+Z*Math.sin(pitch);
 let left=F>.2?.5+.5*(X*Math.cos(yaw)-Y*Math.sin(yaw))/(F*h*asp):theta>0?1:0;
 let top=F>.2?.5-.5*(Z*Math.cos(pitch)-D*Math.sin(pitch))/(F*h):.47;
 let off=left<.065||left>.935||F<.2;
 $('spotlight').style.left=clamp(left,.078,.922)*100+'%';$('spotlight').style.top=clamp(top,.27,.56)*100+'%';
 $('arrow').textContent=off?(theta>0?'➜':'⬅'):'◆';$('metres').textContent=Math.round(d)+' מ׳';
}
function updateGame(dt,now){
 let stepTime=clamp((now-autoClock)/1000,0,.45);autoClock=now;
 if(paused())return;
 if(nowGame()){advance(stepTime*pace);if(nowGame()&&!paused()){keepWalking(dt);follow(dt);if(now-uiTime>85){refresh();uiTime=now}}}
}
window.addEventListener('pagehide',cache);
document.addEventListener('visibilitychange',()=>{autoClock=performance.now();if(document.hidden){cache();cancelHold();reset()}});
window.addEventListener('keydown',e=>{if(nowGame()&&!paused()&&!e.repeat){if(e.code==='KeyR')report();if(e.code==='KeyE')beginHold();if(e.code==='KeyP')pauseGame()}});
window.addEventListener('keyup',e=>{if(e.code==='KeyE')cancelHold()});
window.androidBack=()=>{if(panel.open&&panel.dataset.page==='choice')return true;if(nowGame()&&!paused()){pauseGame();return true}if(mode==='tour'&&!paused()&&idx!==4){home();return true}return false};
$('result').oncancel=e=>{e.preventDefault();$('result').close();home()};
$('sound').addEventListener('click',()=>write('audio',opt.sound));
