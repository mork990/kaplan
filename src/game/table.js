// The table of the command post. Before the evening everybody who matters stands round the map and four things are decided; after it the
// same people ask what happened, and one lesson goes into the order for the next time. Time does not run while you stand there.
const TABLE=[-57.0,3.3],atTable=()=>nowGame()&&(!game.brief||!!game.after),tableSeat=[TABLE[0]-1.24,TABLE[1]];
// who stands there: name, body, place from the middle of the table, clothes
const COUNCIL=[['יעל · חפ״ק','f3',.98,1.02,[30,42,76,0,8]],['קצין המודיעין','m2',1.02,.18,PLAIN],['מפקד איילון דרום','p4',.99,-.66,0],['מפקדת הצומת','p2',.16,-1.52,[63,68,47,1]],['הסגן','p1',-.05,1.62,0]],
 CHIEF=['מפקד המחוז','m2',1.04,.20,[30,42,76,0,8]];
const council=()=>game.after?[CHIEF,...COUNCIL.filter((_,i)=>i!==1)]:COUNCIL;
// ---- before: [who asks, what, [[your words, what it means, who answers, what they say, what it does], ...]]
const PLAN=[
 {who:'קצין המודיעין',line:'כמה מאות מתארגנים לרדת לאיילון אחרי הנאום. איפה אתה רוצה את הקו?',key:'line',say:[
  ['רחוק מהם, עם משאיות וגדרות','פחות חיכוך ופחות פצועים. מי שעובר כבר קרוב לכביש',g=>{for(const [k,a,b] of [['breach_s',2,8],['breach_n',2,7]])lift(g,k,a,b);calm(-.01)}],
  ['צמוד לגדר, קו עבה','נעצר מהר יותר, אבל הם רואים שוטרים כל הערב',g=>{for(const [k,a,b] of [['breach_s',6,1],['breach_n',5,1]])lift(g,k,a,b);calm(.03)}]]},
 {who:'מפקדת הצומת',line:'איך האנשים שלי עומדים מול הקהל? קסדות ומגנים, או על החגורה?',key:'dress',say:[
  ['על החגורה. הציוד בניידת, חמש דקות מכם','הקהל מדבר איתם. אם מתחיל, ייקח זמן להתמגן',g=>{g.posture=-1;g.postureAt=g.t}],
  ['ממוגנים מההתחלה','מוכנים לכל דבר, והאווירה נדרכת מוקדם',g=>{g.posture=1;g.postureAt=g.t}]]},
 {who:'יעל · חפ״ק',line:'איפה אתה רוצה את העתודה?',key:'open',say:openings.map(o=>[o[0],o[1],()=>{}])},
 {who:'מפקד איילון דרום',line:'ואם מתחיל אצלי משהו? אני פועל, או מחכה לך?',key:'free',say:[
  ['הצומת, קפלן, בגין והשלום על דעתם. איילון רק דרכי','ארבע גזרות מנהלות לבד, והירידות אצלך',g=>{g.free=[1,1,1,0,0,1]}],
  ['כל החלטה עוברת דרכי','שליטה מלאה, ועומס עליך',g=>{g.free=[0,0,0,0,0,0]}],
  ['כולם פועלים, ומדווחים אחרי','הכי מהיר. כל מפקד לפי האופי שלו',g=>{g.free=[1,1,1,1,1,1]}]]}];
const PERKS={medic:['חובש צמוד לכל קו, מההתחלה','כל קו פותח את הערב עם חובש'],film:['תיעוד על כל קו','כל קו מצולם מתחילתו'],trucks:['משאיות וגדרות בשתי הירידות','שתי הירידות מתחילות סגורות'],relief:['עוד צוות עתודה, להחלפות','ברק 5 אצלך מתחילת הערב'],talk:['קו פתוח למארגנים, כל הערב','הבמה והסדרנים עובדים איתך מההתחלה']};
function perkOn(g){
 const k=g.perk;if(!k||!PERKS[k])return;if(k==='trucks')for(const q of ['breach_s','breach_n'])lift(g,q,4,5);if(k==='relief'){const T=g.force[EXTRA[0]];T.away=false;T.at=T.home=2}if(k==='talk'){lift(g,'crush',2,3);lift(g,'breach_s',2,3);calm(-.03)}
}
// ---- after: the district commander asks about what really happened
const NOTHAD={exit:'בלי יציאה פתוחה',kids:'כשהיו שם עוד ילדים',medic:'בלי חובש מאחור',film:'בלי תיעוד'};
function debriefOf(g){
 const o=[],L=g.log,boss='מפקד המחוז',up=v=>g=>hurt(g,0,-v,0),sum=q=>(q.hits||[0,0])[0]+(q.hits||[0,0])[1],bare=L.filter(q=>q.first&&(q.rash||q.first.no.length)).sort((a,b)=>(b.rash?4:0)+b.first.no.length+sum(b)-(a.rash?4:0)-a.first.no.length-sum(a))[0];
 if(bare){const s=sectorOf(postOf(cases[bare.id].at)),fast=conduct(bare)>2||bare.id.startsWith('breach'),how=bare.rash?(bare.first.given===null?'בלי כריזה':'לפני שעבר הזמן שנתתם'):NOTHAD[bare.first.no[0]];
  o.push({who:boss,line:inName(points[cases[bare.id].at].name)+' התקדמתם '+how+'. מה קרה שם?',say:[
   ['החלטה שלי, וטעיתי. היה צריך לעצור ולסדר קודם',boss,'טוב שאתה אומר את זה. תגיד את זה גם לצוותים.',up(3),'לקחת אחריות מול המפקד ומול הצוותים'],
   ['לא היה זמן. זה היה עכשיו או אף פעם',boss,fast?'מקבל. אבל גם אז אומרים את זה בכריזה, באותו רגע.':'היה לך זמן. הם ישבו על הכביש.',up(fast?1:-2),fast?'הסבר שמתאים למה שקרה':'ההסבר לא התאים ליומן האירוע'],
   ['מפקד הגזרה החליט לבד',boss,g.free?.[s]?'ומי נתן לו לפעול על דעתו? אתה.':'ביומן כתוב שזו פקודה שלך.',up(-4),'האחריות נשארת אצל מפקד האירוע']]})}
 const lost=L.filter(q=>!q.ok).sort((a,b)=>cases[b.id].hurt[0]-cases[a.id].hurt[0])[0];
 if(lost)o.push({who:'יעל · חפ״ק',line:'„'+cases[lost.id].title+'” נגמר לא טוב. מה כותבים ביומן?',say:[
   [lost.crew.length?'הכוח הגיע מאוחר. בפעם הבאה עתודה קרוב לשם':'לא נשלח לשם אף אחד. פספסתי את הקריאה','יעל · חפ״ק','כתבתי. ככה בדיוק.',up(2),'יומן מדויק הוא מה שלומדים ממנו'],
   ['שהיו יותר מדי אירועים בבת אחת','יעל · חפ״ק','נכון. אבל ככה נראה כל לילה כזה.',up(0),'עומס הוא נתון, לא הסבר'],
   ['שהצוותים לא עבדו מספיק מהר','יעל · חפ״ק','הם קוראים את היומן הזה, קודקוד.',up(-3),'הצוותים קראו את זה ביומן']]});
 if(g.toll.road>150){const n=g.toll.cop+g.toll.civ;o.push({who:boss,line:'איילון היה חסום '+hours(g.toll.road)+'. הטלפון שלי לא מפסיק. מה אני אומר?',say:[
   ['שהעדפנו זמן על פני פצועים',boss,n<9?'ויש לך את המספרים להראות את זה. מקובל.':'אבל יש גם '+n+' פצועים. לא הרווחת את הזמן.',up(n<9?3:-1),n<9?'המספרים גיבו את ההחלטה להכיל':'הכביש היה חסום, וגם נפצעו הרבה'],
   ['שהיה צריך לסגור אותו עוד לפני שירדו',boss,'נכון. שייכנס לפקודה.',up(2),'לסגור מוקדם עדיף על לפנות מאוחר'],
   ['שחיכינו לאישורים מהמחוז',boss,'לא הגיעה אליי שום בקשה. וזה היה בסמכותך.',up(-3),'פינוי במדרג ב׳ הוא בסמכות מפקד האירוע']]})}
 // what goes into the order for the next evening
 const bad=k=>L.filter(q=>q.first?.no.includes(k)).length,w={medic:bad('medic')*2+(g.toll.cop+g.toll.civ)*.4,film:bad('film')+(100-g.score[1])*.12,trucks:L.filter(q=>!q.ok&&/breach|block/.test(q.id)).length*4+1,relief:(g.raised||[]).length*1.6+1.5,talk:(g.mood??.2)*4+L.filter(q=>!q.ok&&/crush|spread|missing/.test(q.id)).length*2},
  keys=Object.keys(w).filter(k=>k!==g.perk).sort((a,b)=>w[b]-w[a]).slice(0,3);
 for(const [i,q] of o.entries()){q.best=q.say[0];const n=(g.seed+i*2)%3;q.say=[...q.say.slice(n),...q.say.slice(0,n)]}      // the honest answer is not always the first one
 return [...o.slice(0,2),{who:boss,line:'לקח אחד נכנס לפקודה הבאה. מה אתה בוחר?',last:true,say:keys.map(k=>[PERKS[k][0],boss,'מאושר. לילה טוב, ותודה לכולם.',g=>{career.perk=k;write('career',career);g.lesson=k},PERKS[k][1]])}]
}
let askedOf=null;const debriefList=()=>{if(askedOf?.g!==game)askedOf={g:game,list:debriefOf(game)};return askedOf.list};
// ---- one question at a time, whether it is answered aloud or on the tablet
const tableNow=()=>{const g=game;if(!atTable())return null;if(g.after)return g.after.done?null:debriefList()[g.after.i]||null;return PLAN[g.step??0]};
const tableKey=()=>'table'+(game.after?'b'+game.after.i:'a'+(game.step??0));
const sameAgain=()=>!game.after&&!(game.step??0)&&career.plan;
function tablePick(i){
 const g=game,q=tableNow();if(!q)return;hideSay();nearEl.classList.remove('on');turnTo=null;
 if(g.after){const [line,who,back,fx,lesson]=q.say[i];fx(g);(g.lessons||(g.lessons=[])).push([minutes(g.t),q.who,line,lesson,q.last||q.say[i]===q.best?0:1]);g.after.i++;g.after.wait=performance.now()+(q.last?5200:4300);speakUp('אתה',line,1500);setTimeout(()=>{if(nowGame()&&game===g)speakUp(who,back,3400)},1400);if(q.last)g.after.end=performance.now()+5000;cache();tablet.update(true);return}
 const p=g.plan||(g.plan={});if(i>=q.say.length){Object.assign(p,career.plan);planDone();return}
 p[q.key]=i;speakUp('אתה',q.say[i][0],1100);g.step=(g.step??0)+1;g.hush=performance.now()+1250;if(g.step>=PLAN.length)planDone();else cache();tablet.update(true)
}
function planDone(){
 const g=game,p=g.plan;career.plan={...p};write('career',career);for(const q of PLAN)q.say[p[q.key]??0][2](g);startBrief(p.open??0);setTimeout(()=>{if(nowGame()&&game===g&&!tablet.up&&!g.perk)tablet.hint('raise')},9000);if(g.perk)setTimeout(()=>{if(nowGame()&&game===g)note('מהתחקיר הקודם: '+PERKS[g.perk][1],4600)},3200)
}
// the people speak, your eyes go to whoever speaks
let turnTo=null;
function tableStep(dt){
 if(!atTable())return;const g=game,now=performance.now(),far=Math.hypot(x-TABLE[0],y-TABLE[1])>4.4;if(g.after?.end&&now>g.after.end&&!g.after.done){g.after.done=true;return}
 if(turnTo&&now<turnTo.until&&!look&&!caught()){const a=Math.atan2(turnTo.a-x,turnTo.b-y),d=Math.hypot(turnTo.a-x,turnTo.b-y),k=1-Math.exp(-dt*3.6);yaw+=clamp(Math.atan2(Math.sin(a-yaw),Math.cos(a-yaw))*k,-dt*2,dt*2);pitch+=(Math.atan2(-.36,d)-pitch)*k;dirty=true}
 if(tablet.up||now<(g.hush||0)||now<(g.after?.wait||0)||fading)return;if(far){if((sayEl.dataset.for||'').startsWith('table')){hideSay();nearEl.classList.remove('on')}return}const q=tableNow(),key=tableKey();if(!q||sayEl.dataset.for===key)return;
 const c=council().find(c=>c[0]===q.who)||council()[0],a=TABLE[0]+c[2],b=TABLE[1]+c[3];turnTo={a,b,until:now+1500};speakUp(q.who,q.line,6e5,[a,b]);const more=sameAgain();
 offer(key,[...q.say.map(s=>s[0]),...(more?['כמו בפעם הקודמת. יוצאים']:[])],tablePick,true)
}
function castTable(){
 if(!nowGame()||Math.hypot(x-TABLE[0],y-TABLE[1])>70||castMode!==1)return;const busy=atTable(),q=busy?tableNow():null;
 council().forEach(([name,body,u,v,top],i)=>{if(!busy&&i!==0&&i!==1)return;const a=TABLE[0]+u,b=TABLE[1]+v,f=grade(a,b),says=q&&name===q.who&&talking11(),to=Math.atan2(-v*.5,-u);crowd.add(crowd.ids.indexOf(body),a,b,f,to+.10*Math.sin(clock*.3+i*2),says?'talk':busy?['listen','idle','hips','idle2','idle'][i]:i?'listen':'call',clock+i*2.9,880+i*13,busy&&i===1&&!says?3:0,0,top||null)})
}
// the deputy where you sent him: next to whoever speaks at a call, or at the post of the sector
function castDeputy(){
 const g=game,d=g?.deputy;if(!nowGame()||!d||g.t<d.at||atTable())return;const e=g.open.find(e=>sectorOf(eventPost(e))===d.s),p=e?eventPos(e):points[sectors[d.s].at];if(Math.hypot(p.u-x,p.v-y)>110)return;
 const [a,b]=spotOf(p,-1.35,e?-.35:-.8),f=floorAt(a,b,p.w);if(!Number.isFinite(f)||Math.hypot(a-x,b-y)<.7)return;pushers.push([a,b]);crowd.add(crowd.police[0],a,b,f,Math.PI/2-p.d+.25*Math.sin(clock*.23),Math.floor(clock/9)%3?'talk':'call',clock+4,866,Math.floor(clock/9)%3?0:3)
}
// ---- the end of the evening: the street empties, and an hour later you are back at the table
let fading=false;
function fadeTo(title,text,then){
 if(fading)return;fading=true;if(ride){ride=null;$('blink').classList.remove('on');engine(false);rideEl.classList.remove('live','aside')}reset();stopWalk();hideSay();nearEl.classList.remove('on');tablet.lower();handset.hide();horn11.hide();scope(false);rideName.textContent=title;rideText.textContent=text;rideBar.style.setProperty('--k',1);rideEl.hidden=false;requestAnimationFrame(()=>rideEl.classList.add('on'));
 setTimeout(()=>{then();dirty=true},700);setTimeout(()=>{rideEl.classList.remove('on');fading=false;setTimeout(()=>{if(!fading&&!ride)rideEl.hidden=true},420)},2300)
}
function sitAtTable(){x=tableSeat[0];y=tableSeat[1];z=grade(x,y)+1.675;yaw=Math.PI/2;pitch=-.23;escorts=[]}
function debrief(){const g=game;g.after={i:0};g.ask=null;cache();fadeTo('תחקיר','חפ״ק קפלן, אחרי שהרחוב התרוקן',()=>{if(game===g){sitAtTable();cache()}})}
// ---- what the law wants on paper after every use of means: when it was ordered, how long they had, who stood by, who was hurt
function meansReport(g){
 const l=g.log.filter(q=>q.first);if(!l.length)return '<h3>דוח שימוש באמצעים</h3><p class="thin">לא הופעל כוח הערב.</p>';
 return '<h3>דוח שימוש באמצעים</h3><div class="results">'+l.map(q=>{const f=q.first,h=q.hits||[0,0];return '<div><span dir=ltr>'+q.at+'</span> '+points[cases[q.id].at].name+' <small>'+MODES[q.mode>1&&q.mode<5?q.mode:2].name+' · מדרג '+GRADE[Math.max(2,conduct(q))]+'</small><br><b class="'+(q.rash||f.no.length>1?'bad':'good')+'">'+(f.given===null?'בלי כריזה':q.rash?'כריזה, '+minsOf(f.given)+' דק׳ בלבד':conduct(q)>2?'כריזה ופעולה מיידית, סכנת חיים':'כריזה'+(q.mine?' שלך':'')+', '+minsOf(f.given)+' דק׳ לצאת')+(f.no.length?' · '+f.no.map(k=>NOTHAD[k]).join(', '):' · יציאה, חובש ותיעוד')+(h[0]+h[1]?' · נפגעו '+h[0]+' שוטרים, '+h[1]+' אזרחים':' · בלי נפגעים')+'</b></div>'}).join('')+'</div>'
}
