// What an event commander is asked over the radio. Drawn from published police procedures (licensed protest, keeping an emergency road,
// talking before force, who may approve means, reporting a blocked main road) and from press reports of the December 2026 protests.
// ask: when, who calls, what they say, what to answer: [your words, who confirms, what they say, what it changes, what you learn]. even: both answers are sound
const asks={
 begin:{t:8,from:'תנועה 1',line:'קודקוד מתנועה 1. קפלן סגור. מציע לסגור גם את בגין, מהחשמונאים עד שאול המלך. מאשר?',
  say:[['מאושר. לסגור ולהסיט לנמיר','תנועה 1','קיבלתי, סוגרים.',g=>{lift(g,'cars',3,3);lift(g,'car_mob',4,4);calm(-.01)},'הפרדת את המכוניות מהקהל מההתחלה'],
       ['שלילי. להשאיר נתיב אחד פתוח','תנועה 1','קיבלתי. נתיב אחד נשאר פתוח.',g=>{lift(g,'cars',0,-7);lift(g,'car_mob',0,-6);hurt(g,2,0,0)},'נתיב פתוח הכניס מכוניות לתוך הקהל']],none:g=>{lift(g,'cars',0,-4)}},
 trucks:{t:22,from:'גזרת איילון דרום',line:'קודקוד מאיילון דרום. הגיעו שלוש משאיות וגדרות. מספיק לירידה אחת. דרום או צפון?',even:true,
  say:[['דרום','גזרת איילון דרום','קיבלתי. חוסמים את הירידה דרומה.',g=>{g.block='breach_s';g.blockAt=g.t;lift(g,'breach_s',5,4)},'הירידה דרומה חסומה במשאיות'],
       ['צפון','גזרת איילון צפון','קיבלתי. המשאיות עוברות אליי.',g=>{g.block='breach_n';g.blockAt=g.t;lift(g,'breach_n',6,4)},'הירידה צפונה חסומה במשאיות']],none:g=>{}},
 intel:{t:38,from:'מודיעין',line:'קודקוד ממודיעין. בקבוצות כותבים לרדת לאיילון מייד אחרי הנאום המרכזי. מדברים על כמה מאות.',even:true,
  say:[['לקדם צוות יס״מ וצוות מג״ב לירידה דרומה','ברק 3','קיבלתי. ברק 3 בתנועה לירידה.',g=>{for(const i of [2,6])if(isFree(i)){g.force[i].home=11;sendTeam(i,11)}lift(g,'breach_s',0,4)},'כוח ליד הירידה, פחות עתודה בחפ״ק'],
       ['העתודה נשארת. להזניק את המסוק מוקדם','מסוק','קיבלתי. מזניקים, חמש דקות אצלך.',g=>{callHeli(true)},'עתודה גמישה, ועין מהאוויר לפני הנאום']],none:g=>{lift(g,'breach_s',0,-4)}},
 route:{t:54,from:'מד״א',line:'קודקוד ממד״א. צריך ציר פינוי קבוע לאיכילוב. מאיפה יוצאים?',
  say:[['דרך ויצמן. סיור מחזיק אותו פתוח','מד״א','מעולה. כל האמבולנסים בוויצמן.',g=>{g.medic=.76},'ציר חירום פתוח עד סוף הלילה'],
       ['דרך בגין, עם סירנה','מד״א','ננסה. בגין מלא אנשים.',g=>{g.medic=1.3;calm(.02)},'כל פינוי עובר דרך הקהל']],none:g=>{g.medic=1.2}},
 stun:{t:103,from:'ברק 2',line:'קודקוד מברק 2. לוחצים לי על הקו בירידה. מבקש אישור לרימוני הלם.',
  say:[['שלילי. כריזה, ופתח יציאה בצד','ברק 2','קיבלתי. כורזים ופותחים צד.',g=>{lift(g,'breach_s',5,4);calm(-.03);announce('exit',points[4]);const e=g.open.find(q=>q.id==='breach_s');if(e)e.warned=g.t},'כריזה ופתח יציאה הורידו את הלחץ'],
       ['מאושר','ברק 2','מופעל. הם נסוגים.',g=>{lift(g,'breach_s',10,0);calm(.17);hurt(g,6,11,0);g.toll.civ+=2;bang(points[4])},'הקו נרגע, אבל שני אנשים נפצעו והסרטון כבר ברשת']],none:g=>{lift(g,'breach_s',0,-4);calm(.03)}},
 video:{t:134,from:'דוברות',line:'קודקוד מדוברות. רץ סרטון של שוטר דוחף אישה מבוגרת. חצי מיליון צפיות. מה אומרים?',
  say:[['שהשוטר ירד מהקו, והמקרה נבדק','דוברות','יוצא עכשיו. תודה.',g=>{hurt(g,0,-5,0);calm(-.04)},'תגובה מהירה וישרה הורידה את הכעס'],
       ['לא מגיבים באמצע אירוע','דוברות','קיבלתי. זה ימשיך לרוץ.',g=>{hurt(g,0,6,0);calm(.06)},'השתיקה השאירה את הסרטון לבד']],none:g=>{hurt(g,0,5,0);calm(.04)}},
 district:{t:164,from:'מפקד המחוז',line:'קודקוד ממפקד המחוז. איילון חסום לשני הכיוונים. מה התוכנית שלך?',when:g=>g.open.some(e=>cases[e.id].road),
  say:[['כיוון אחד בכל פעם. קודם צפון, הידברות ואז דחיקה','מפקד המחוז','מאושר. תדווח כשנפתח נתיב ראשון.',g=>{lift(g,'block_n',5,5);lift(g,'block_s',2,5);calm(-.02)},'כל הכוח בכיוון אחד בכל פעם'],
       ['שני הכיוונים יחד, בכוח','מפקד המחוז','מאושר. האחריות עליך.',g=>{lift(g,'block_n',5,0);lift(g,'block_s',5,0);calm(.15);hurt(g,5,8,3);g.toll.cop+=1;g.toll.civ+=2},'מהר יותר, עם פצועים בשני הכיוונים']],none:g=>{lift(g,'block_n',0,-5);lift(g,'block_s',0,-5)}},
 finish:{t:214,from:'יעל · חפ״ק',line:'קודקוד מחפ״ק. הרישיון הסתיים ויש עוד אלפים ברחוב. מה אומרים בכריזה?',
  say:[['שהעצרת הסתיימה, ואיך מגיעים לרכבת ולאוטובוסים','יעל · חפ״ק','קיבלתי. כורזים.',g=>{lift(g,'missing',2,3);lift(g,'spread',3,3);calm(-.05);announce('home')},'הקהל יודע לאן ללכת'],
       ['שזו התקהלות אסורה, ושיתפזרו מייד','יעל · חפ״ק','כורזים. הם לא אוהבים את זה.',g=>{lift(g,'spread',0,-6);calm(.12);hurt(g,0,5,0);announce('order')},'רוב האנשים כבר היו בדרך הביתה, והאזהרה הכעיסה אותם']],none:g=>{calm(.05)}}
};
// a call that is still to come gets easier or harder; one that is open feels it at once
function lift(g,id,work,span){const e=g.open.find(q=>q.id===id);if(e){e.work+=work;e.end+=span;e.span=Math.max(6,e.span+span);return}const b=(g.boost||(g.boost={}))[id]||[0,0];g.boost[id]=[b[0]+work,b[1]+span]}
function hurt(g,a,b,c){[a,b,c].forEach((v,i)=>g.score[i]=clamp(g.score[i]-v,0,100))}
const PA={
 exit:'כאן משטרת ישראל. אנא התרחקו מהגדרות. פתחנו יציאה מצד ימין. לכו לאט ושמרו על הילדים.',
 home:'כאן משטרת ישראל. העצרת הסתיימה. לרכבת הולכים מזרחה בדרך השלום. האוטובוסים מחכים ברחוב אבן גבירול. סעו הביתה בשלום.',
 order:'כאן משטרת ישראל. זו התקהלות אסורה. עליכם להתפזר בשקט ומייד.',
 formal:'כאן משטרת ישראל. אתם דוחפים גדרות ומסכנים את מי שעומד לידכם. זו התקהלות אסורה. יש לכם תשע דקות לצאת. היציאה מצד ימין.',
 formalroad:'כאן משטרת ישראל. אתם חוסמים כביש מהיר. זו התקהלות אסורה, ומי שיישאר יפונה. יש לכם תשע דקות לצאת. היציאה מצד ימין.',
 road:'כאן משטרת ישראל. אתם חוסמים כביש מהיר ומסכנים את עצמכם. פתחנו דרך יציאה בצד ימין. צאו עכשיו, לאט ובלי לרוץ.',
 air:'כאן מסוק משטרת ישראל. התרחקו מהגדרות ומהכביש. מי שיישאר ייעצר.',
 open:'ערב טוב. כאן משטרת ישראל. הדרכים סביב הצומת סגורות לתנועה. שמרו על מעבר פנוי לאמבולנסים.'
};
// Trucks, barriers and a few officers across the ramp you chose. They get there a little after the order.
var wall=null;
function blockade(){
 if(!nowGame()||!game.block||game.t<(game.blockAt??0)+7)return null;const key=game.block;if(wall?.key===key)return wall;
 const p=points[cases[key].at],at=(r,f)=>[p.u-Math.sin(p.d)*f+Math.cos(p.d)*r,p.v-Math.cos(p.d)*f-Math.sin(p.d)*r],along=Math.atan2(Math.cos(p.d),Math.sin(p.d)),across=along-Math.PI/2,h=(a,b)=>{for(const k of [0,-.9,-1.8]){const f=floorAt(a,b,p.w+k);if(Number.isFinite(f))return f}return NaN};
 wall=null;let mid=0;
 // how wide the road is there: a ramp between two walls takes one truck, an open road takes two side by side
 const road=f=>{let l=mid,r=mid;while(l>mid-9&&Number.isFinite(h(...at(l-.4,f))))l-=.4;while(r<mid+9&&Number.isFinite(h(...at(r+.4,f))))r+=.4;mid=(l+r)/2;return [mid,r-l]};
 const put=(name,r,f,turn)=>{const [a,b]=at(r,f),g=(u,v)=>{const q=h(u,v);return Number.isFinite(q)?q:z},z=h(a,b),c=1.2;return {name,a,b,h:Number.isFinite(z)?z:p.w,turn,tx:(g(a+c,b)-g(a-c,b))/(2*c),ty:(g(a,b+c)-g(a,b-c))/(2*c)}};
 const F=7,[m0,w0]=road(F),n=Math.max(3,Math.min(5,Math.floor((w0+.6)/2.37))),row=[],men=[],things=[];
 for(let i=0;i<n;i++)row.push(put('fence',m0+(i-(n-1)/2)*2.37,F-.4+.12*(i%2),along+.03*(i-2)));
 for(let i=0;i<4;i++){const [a,b]=at(m0+(i-1.5)*Math.min(2.4,w0*.23),F+.75+.2*(i%2));men.push([a,b,h(a,b)||p.w,along+.12*(i-1.5)])}
 if(w0<13)for(const [f,t] of [[F+3.6,.10],[F+7.6,Math.PI-.13],[F+11.8,.16]])things.push({...put('truck',road(f)[0]+.1,f,across+t),k:.93});
 else things.push(put('truck',m0-4.7,F+3.4,across+.04),put('truck',m0+4.7,F+4.1,across-.05+Math.PI),put('truck',m0+.4,F+9.5,across+.62));
 const c=Math.cos(p.d),s=Math.sin(p.d);return wall={key,things:[...things,...row],men,stops:(a,b)=>{const u=a-p.u,v=b-p.v,f=-(u*s+v*c),r=u*c-v*s;return f>F-.8&&f<F+14.5&&Math.abs(r-m0)<Math.max(6.2,w0/2+.5)}}
}
function castWall(){const w=blockade();if(w)w.men.forEach(([a,b,h,t],i)=>crowd.add(crowd.police[i%crowd.police.length],a,b,h,t,['idle','hips','idle2','idle'][i],clock+i*3.1,71+i*17,0))}
let onAir=null;
function announce(k,p){onAir={k,at:clock};loudspeaker(PA[k],p&&[p.u,p.v]);note('כריזה: '+PA[k],6200)}
// every hour the command post sums up; between the calls you hear the other units at work
const feel=()=>({'רגוע':'האווירה רגועה.','דרוך':'הקהל דרוך.','מתוח':'הקהל רותח.'})[moodWord(game.mood??.2)[0]];
const spare=()=>{const n=reserve().map(i=>units[i][0]);return n.length>1?'בעתודה '+n.slice(0,-1).join(', ')+' ו'+n.at(-1)+'.':n.length?'בעתודה רק '+n[0]+'.':'אין לך עתודה.'};
const sitreps=[[20.5,()=>'הערכת מצב. שבעת אלפים בצומת, ועוד מגיעים מהרכבת. '+spare()],[64,()=>'הערכת מצב. כעשרים אלף, הנואם המרכזי על הבמה. '+feel()+' '+spare()],[116,()=>'הערכת מצב. חצי הולכים הביתה, כמה מאות הולכים מזרחה. '+spare()],[176,()=>'הערכת מצב. '+(game.toll.cop?game.toll.cop+' שוטרים נפגעו':'אין שוטרים פצועים')+', '+game.toll.held+' עצורים. '+spare()],[221,()=>'הערכת מצב. בצומת נשארו מאות. מתחילים לקפל גדרות.']];
const chatter=[[12,'סיור 3','חפ״ק מסיור 3. האוטובוסים עוברים דרך אבן גבירול, זורם.'],[33,'גזרת הצומת','חפ״ק מהצומת. המעבר לאמבולנסים פנוי.'],[52,'פרשים','חפ״ק מפרשים. אנחנו ליד החומה, הסוסים רגועים.'],[78,'סדרנים','חפ״ק מהסדרנים. פתחנו עוד יציאה ליד התחנה.'],[85,'סדרנים','חפ״ק מהסדרנים. הנואם מבקש מכולם להדליק פנסים בטלפונים. הצומת שקט.'],[146,'תנועה 2','חפ״ק מתנועה 2. מסיטים נהגים לנמיר.'],[186,'כיבוי','חפ״ק מכיבוי. ממלאים מים, עשר דקות וחוזרים.'],[224,'סיור 1','חפ״ק מסיור 1. האוטובוס האחרון יצא.']];
// before the street fills every sector calls in once: who is in place, what is closed, what looks odd
const checks=[[-15.2,'גזרת הצומת','קודקוד מהצומת, בדיקת קשר. ארבעה צוותים עולים לעמדות. המחסומים בקפלן סגורים.'],[-7.6,'גזרת איילון דרום','קודקוד מאיילון דרום, בדיקת קשר. שתי שורות גדר ברמפה. למטה התנועה עדיין זורמת.'],[-4.4,'בילוש','קודקוד מבילוש. צעירים עם תיקים גדולים ליד התחנה. אנחנו איתם.'],[-1.4,'מד״א 1','קודקוד ממד״א. אני ליד עזריאלי. מסלול הפינוי פתוח, תשמרו לי עליו.']];
function checkIn(){
 const g=game,c=checks[g.pre??=0];if(!c||g.t<c[0])return;if(g.t>c[0]+3.2){g.pre++;return}if(air?.busy()||talking11()||handset.open)return;g.pre++;tx10(c[1],c[2],'pre'+g.pre)
}
function netLife(){
 const g=game;if(g.t<0)return;g.sit??=0;g.chat??=0;
 if(sitreps[g.sit]&&g.t>=sitreps[g.sit][0]){const i=g.sit++;if(g.t<sitreps[i][0]+16)tx10('יעל · חפ״ק','קודקוד מחפ״ק. '+sitreps[i][1](),'sit'+i);return}
 const c=chatter[g.chat];if(c&&g.t>=c[0]){if(g.ask||air?.busy()||talking11()){if(g.t>c[0]+12)g.chat++;return}g.chat++;tx10(c[1],c[2],'chat'+g.chat)}
}
// trains stand still while the line is searched, and go on from where they stopped
let railHeld=null,railLost=0;
function railClock(){if(nowGame()&&(game.rail||game.open.some(e=>e.id==='tracks'))){railHeld??=clock-railLost;return railHeld}if(railHeld!==null){railLost=clock-railHeld;railHeld=null}return clock-railLost}
const ASK_FOR=15,answerRight=id=>askOf(id).even;
function commandStep(){
 const g=game;netLife();if(!g.asks)g.asks={};
 if(!g.ask){const id=(g.raised||[]).find(k=>g.asks[k]===undefined&&(g.force[+k.split('.')[1]]?.job||!(g.asks[k]=-2)))||Object.keys(asks).find(k=>g.asks[k]===undefined&&g.t>=asks[k].t);if(!id)return;
  const a=askOf(id);if(g.t>(a.t??g.t)+20||a.when&&!a.when(g)){g.asks[id]=-2;return}
  g.ask={id,until:g.t+ASK_FOR,from:g.t};signal(0);tablet.call();air?.send(a.from,a.line,minutes(g.t),'ask'+id,2,true);return}
 if(talking11())g.ask.until=Math.max(g.ask.until,g.t+6);      // whoever stands in front of you comes first
 if(g.t>g.ask.until){const id=g.ask.id;askOf(id).none(g);g.asks[id]=-1;g.ask=null;closeAsk(id);speak('קודקוד מחפ״ק. לא קיבלנו תשובה. המפקד בשטח החליט לבד.');calm(.02);cache()}
}
function closeAsk(id){if(sayEl.dataset.for==='ask'+id){hideSay();nearEl.classList.remove('on')}else if(nearEl.dataset.ask===id)nearEl.classList.remove('on')}
function reply(id,i){
 const g=game;if(!g?.ask||g.ask.id!==id)return;const A=askOf(id),[line,who,back,fx,lesson]=A.say[i];g.asks[id]=i;g.ask=null;closeAsk(id);fx(g);g.lessons=(g.lessons||[]).concat([[minutes(g.t),A.from,line,lesson,A.even?0:i]]);
 tx10('קודקוד',line,'ans'+id);tx10(who,back,'bak'+id);if(!onAir||clock-onAir.at>1)setTimeout(()=>{if(nowGame())note(lesson,3600)},2600);cache();refresh();tablet.update(true)
}
// ---- a call that waits for your word, and the officer of the line who asks how to go on: both can be answered where you stand
const put=(key,who,line,answers,pick,left)=>{
 if(sayEl.dataset.for!==key){if(nearEl.classList.contains('on')&&!/^(call|line)/.test(sayEl.dataset.for||''))return true;speech(nearEl,who,line);clearTimeout(nearTimer);offer(key,answers,pick,true);sayEl.classList.add('radio')}
 if(!nearEl.classList.contains('on')||!nearEl.textContent.includes(line)&&!talking()){clearTimeout(nearTimer);speech(nearEl,who,line)}
 sayEl.style.setProperty('--left',clamp(left));return true};
const drop=kind=>{if((sayEl.dataset.for||'').startsWith(kind)){hideSay();nearEl.classList.remove('on')}};
const talks=new WeakMap,talkOf=e=>{if(!talks.has(e))talks.set(e,{});return talks.get(e)};
const named=l=>l.length>1?l.slice(0,-1).join(', ')+' ו'+l.at(-1):l[0];
function offerCall(){
 const g=game,e=g.brief&&g.open.filter(e=>!e.own&&!talkOf(e).later&&lacking(e).length).map(e=>[e,suggest(e)]).filter(q=>q[1].length).sort((a,b)=>a[0].end-b[0].end)[0];if(!e){drop('call');return false}
 const [q,plan]=e,c=cases[q.id],now=performance.now(),T=talkOf(q);T.shown??=now;if(now-T.shown>26000){T.later=1;drop('call');return false}
 const names=plan.map(t=>units[t[0]][0]),far=Math.max(...plan.map(t=>t[1])),part=plan.length<lacking(q).length;
 return put('call'+q.id+plan.map(t=>t[0]).join('-'),c.from,c.call,[(part?'לשלוח בינתיים ':'מאושר. ')+named(names)+' · '+timeLeft(far)+' שנ׳','לבדוק בטאבלט'],i=>{T.later=1;nearEl.classList.remove('on');focus=q.id;if(i){tablet.raise('pMap');tablet.aim(q.id)}else dispatch(q.id,...suggest(q).map(t=>t[0]))},1-(now-T.shown)/26000)
}
// what the line can be told next, by what was already tried: [what you hear, [[your words, the way], ...]]. A word instead of a number: 'fix' sets right
// what is missing, 'now' does not wait for the time that was given, 'horn' puts the megaphone in your hand
function lineTalk(e){
 const free=k=>units.some((u,i)=>u[1]===k&&(isFree(i)||e.crew.some(q=>q.n===i))),m=e.mode,u=undone(e),no=u[0],horn=!e.mine&&dist(e)<24&&!e.order;
 if(e.fell&&!e.fell.done)return ['אישה על הרצפה, בינינו לבין הקהל! מאחור עוד דוחפים!',DOWN.map((q,i)=>[q[0],'down'+i])];
 if(m===5)return ['מכילים, קודקוד. עוד '+minsOf(holdLeft(e))+' דקות. יש כאלה שכבר קמים.',[['להמשיך להכיל',5],['מספיק. להכריז ולהתקדם',2]]];
 if(e.next)return u.length?['הזמן שנתת להם רץ. '+no[2]+'. לסדר לפני שזזים?',[['לסדר עכשיו','fix'],['להתקדם בלי לחכות','now']]]:['הכול מוכן. עוד '+minsOf(e.next.at-game.t)+' דקות לזמן שנתת להם.',[['מחכים לזמן',m],['להתקדם בלי לחכות','now']]];
 if(m<2&&conduct(e)>2)return ['זורקים עלינו! מה ההוראה?',[['מגנים קדימה. להרחיק אותם',2],no?[no[0]==='medic'?'חובש לכאן, ולהחזיק':'להחזיק, ולסדר את הקו','fix']:['להחזיק ולדבר',0]]];
 if(m<2&&conduct(e)<2)return ['הם לא עוברים על שום חוק, קודקוד. רק צועקים. מה עושים?',[['נשארים באמצע ומדברים',0],['להזיז אותם',2]]];
 const sit=cases[e.id].sit;if(m===6)return [!gone11(e)?'מתחילים לשאת, קודקוד. הם מחזיקים חזק אחד בשני. ממשיכים?':'פינינו '+gone11(e)+' מהיושבים, נשארו '+Math.max(0,sit-gone11(e))+'. ממשיכים לשאת?',[['ממשיכים. אחד אחד, בזהירות',6],['מספיק. להתקדם בקו',2]]];
 if(m<2&&sit&&!e.held)return ['השורה הראשונה יושבת על הכביש ושלובת ידיים. איך מפנים?',[['להכריז, ואז לשאת אותם אחד אחד',6],['להכיל רבע שעה. לא לגעת',5],['להכריז, ותשע דקות לצאת',2]]];
 if(m<2)return e.held?['חלק הלכו לבד, והשאר נשארו. ממשיכים?',[['להכריז, ותשע דקות לצאת',2],['עוד סבב של הכלה',5]]]:['הקו עומד. מה ההוראה, קודקוד?',[horn?['אני אדבר אליהם. מגפון','horn']:['להכריז, ותשע דקות לצאת',2],['להכיל רבע שעה. לא לגעת',5],horn?['תכריזו אתם, ותשע דקות לצאת',2]:['להתקדם עכשיו','now']]];
 if(m===2)return no?['מתקדמים, אבל '+no[2]+'. לעצור ולסדר?',[['לסדר תוך כדי','fix'],['להמשיך ככה',2]]]:['הם נסוגים, אבל לאט. ממשיכים ככה?',[['ממשיכים. לשמור על הקצב',2],free('horse')&&e.id!=='cannon'?['להכניס פרשים',3]:['לעצור ולדבר איתם',0]]];
 return [m===3?'הפרשים בפנים, אנשים רצים. ממשיכים?':'המים פועלים. ממשיכים?',[['מספיק. חוזרים לקו רגלי',2],['להמשיך עד שהציר פנוי',m]]]
}
function offerOrder(){
 const g=game,e=g.open.find(e=>cases[e.id].crowd&&dist(e)<46&&(e.talked||!scenes[e.id]||dist(e)>5.7)&&e.crew.some(q=>q.landed&&KIND(q.n).holds));if(!e||e.work/e.need>.9||horn11.open){drop('line');return false}
 const now=performance.now(),key='line'+e.id+e.mode+(e.warned?1:0)+(e.next?'n'+undone(e).length:'')+(e.held||'')+(e.fell&&!e.fell.done?'f':''),T=talkOf(e);if((T.next??0)>now&&sayEl.dataset.for!==key){drop('line');return false}
 if(sayEl.dataset.for!==key){T.heard=now;if(talking()&&!sayEl.dataset.for)return false}else if(T.said&&now-T.heard<=15000){const l=T.said;return put(key,'קצין הקו',l[0],l[1].map(q=>q[0]),i=>told(e,l[1][i]),1-(now-T.heard)/15000)}
 if(now-T.heard>15000){T.next=now+14000;drop('line');return false}
 const l=T.said=lineTalk(e);return put(key,'קצין הקו',l[0],l[1].map(q=>q[0]),i=>told(e,l[1][i]),1-(now-T.heard)/15000)
}
function told(e,[line,m]){
 const T=talkOf(e),same=m===e.mode;T.said=null;T.next=performance.now()+(same?20000:m==='fix'?5000:11000);nearEl.classList.remove('on');speakUp('אתה',line,1500);
 if(/^down/.test(m)){liftUp(e,+m[4]);return}
 if(m==='fix'){for(const [k] of undone(e).slice(0,2))readyUp(e,k)}else if(m==='horn')horn11.show();else if(m==='now')setMode(e,e.next?e.next.m:2,true);else if(!same)setMode(e,m)
}
// somebody was hurt: you hear it when it happens, not only in the debrief
let hurtSaid=-99;
function hurtCall(e,cop){
 if(clock-hurtSaid<15)return;hurtSaid=clock;careFor(e,cop);const q=e.crew.find(q=>q.landed&&KIND(q.n).holds),who=q?units[q.n][0]:cases[e.id].from,n=game.toll.cop+game.toll.civ,m=e.mode;
 tx10(cop?who:'מד״א','קודקוד '+(cop?'מ'+who+'. '+['שוטר נפצע, מפנים אותו לאחור.','עוד שוטר נפצע, מאבן. ממשיכים להחזיק.'][n%2]:'ממד״א. '+[m===4?'אישה החליקה מהמים. מטפלים בה.':m===3?'גבר נפל מתחת לסוס. מפנים אותו.':'מפגינה נפצעה בדחיפה. מטפלים בה.','עוד פצוע אצלנו. בהכרה, מדבר.'][n%2]),'hurt'+n,1)
}
function offerAsk(){
 const q=game.ask;if(!q)return offerCall()||offerOrder();const a=askOf(q.id);if(sayEl.dataset.for!=='ask'+q.id){if(nearEl.classList.contains('on'))return true;speech(nearEl,a.from,a.line);nearEl.dataset.ask=q.id;clearTimeout(nearTimer);offer('ask'+q.id,a.say.map(s=>s[0]),i=>reply(q.id,i));sayEl.classList.add('radio')}
 if(!nearEl.classList.contains('on')||!nearEl.textContent.includes(a.line)&&!talking()){clearTimeout(nearTimer);speech(nearEl,a.from,a.line);nearEl.dataset.ask=q.id}
 sayEl.style.setProperty('--left',clamp((q.until-game.t)/ASK_FOR));return true
}
// the order for the evening, as it is read out before a shift
const orderPage=()=>'<h2>פקודת המבצע לערב</h2><p><b>האירוע</b> · עצרת ברישיון בצומת קפלן ובגין, 20:30 עד 23:30. צפי: כעשרים אלף איש.</p><p><b>המשימה</b> · לאפשר את ההפגנה, לשמור על שלום כולם, להחזיק ציר פתוח לאמבולנסים ולמנוע ירידה לאיילון.</p><p><b>הגזרות</b> · '+sectors.map(q=>q.name).join(', ')+'. לכל גזרה מפקד שמנהל אותה ומבקש ממך כוח כשחסר לו.</p><p><b>הכוחות</b> · '+units.length+' צוותים: '+Object.entries(KINDS).map(([k,q])=>q.name+' '+units.filter(u=>u[1]===k).length).join(', ')+'. באוויר: רחפן מתחילת הערב, ומסוק מהנאום המרכזי או כשתזניק אותו.</p><p><b>צירים סגורים</b> · קפלן מאבן גבירול עד יגאל אלון, דובנוב, לאונרדו דה וינצ׳י.</p><p><b>מדרג א׳</b> · מפגינים בשקט. מדברים, לא נוגעים.</p><p><b>מדרג ב׳</b> · חוסמים, דוחפים או מסרבים לצאת. מפקד האירוע מכריז בשמו ובדרגתו, נותן זמן סביר ופותח יציאה. אחר כך מותר פינוי, פרשים ומכת״זית, בסמכותך. לא ליד ילדים וקשישים.</p><p><b>מדרג ג׳</b> · גז וכדורי ספוג. רק מפקד המחוז מאשר.</p><p><b>דיווח</b> · חסימה של איילון, כל פציעה וכל שימוש באמצעים. בסוף הערב תחקיר.</p><p class="thin">התרחיש והדמויות דמיוניים. הנוהל נכתב לפי נהלים שפורסמו במסגרת חופש המידע ולפי דיווחי עיתונות על הפגנות דצמבר 2026. המשחק אינו הדרכה מבצעית.</p>';
