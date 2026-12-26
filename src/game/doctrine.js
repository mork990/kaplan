// How a commander may use force: what the crowd is really doing, what he declared, what has to stand ready before the line moves, and the
// choice to hold still and let time work. Then the people under him: a line that tires, a deputy, sectors that act on their own word.
// After police procedures published under the freedom of information law (disturbances 90.221.111.001, water cannon 220.010.12).
const GRACE=6,minsOf=t=>Math.max(1,Math.round(t*380/maxTime));      // six moments of the shift are nine minutes on the clock
// 1: people protest, 2: they block or push and do not leave, 3: life is in danger, and then nobody waits
const CONDUCT={counter:1,stones:3,bridge:3,car_mob:3},conduct=e=>CONDUCT[e.id]??2,GRADE=['','א׳','ב׳','ג׳'];
const gaveTime=e=>e.order!==undefined&&game.t>=e.order+GRACE-.01;
// the formal order: who speaks, why it is unlawful, how to leave and how long they have. mine: you said it yourself
function declare(e,mine){
 const g=game;if(e.order!==undefined)return;e.order=g.t;e.warned??=g.t;e.end+=GRACE*.8;e.span+=GRACE*.8;e.mine=!!mine;
 if(conduct(e)<2){hurt(g,0,5,0);calm(.04);note('הם מפגינים כחוק. הכרזה על התקהלות אסורה כאן פוגעת באמון',4600)}
 if(!mine)announce(cases[e.id].road?'formalroad':'formal',eventPos(e))
}
// ---- what the line officer goes over before he moves. Each one that is missing has a price
const CHECKS=[['exit','יציאה פתוחה','אין להם לאן לצאת','יציאה'],['kids','ילדים וקשישים בחוץ','יש ילדים בשורה הראשונה','ילדים'],['medic','חובש מאחורי הקו','אין חובש','חובש'],['film','מצלמים את הקו','אף אחד לא מצלם','צילום']];
const medics=e=>e.crew.filter(q=>['medic','medbike'].includes(kindOf(q.n)));
const checked=(e,k)=>k==='medic'?medics(e).some(q=>q.landed):k==='film'?filmed(e):e.done?.[k]!==undefined&&game.t>=e.done[k];
const pending=(e,k)=>!checked(e,k)&&(k==='medic'?medics(e).length>0:e.done?.[k]!==undefined||k==='film'&&e.crew.some(q=>kindOf(q.n)==='docu'));
const missing=e=>CHECKS.filter(([k])=>!checked(e,k)),undone=e=>CHECKS.filter(([k])=>!checked(e,k)&&!pending(e,k));
function readyUp(e,k,quiet){
 const g=game,d=e.done||(e.done={});if(checked(e,k)||pending(e,k))return true;const near=l=>l.sort((a,b)=>eta(a,eventPost(e))-eta(b,eventPost(e)))[0];
 if(k==='exit'){d.exit=g.t+2;calm(-.008)}
 if(k==='kids')d.kids=g.t+(helps(e,'volunteer')||checked(e,'exit')?2:3.4);
 if(k==='medic'){const i=near(freeOf('medbike','medic'));if(i===undefined){if(!quiet)note('אין כרגע חובש פנוי. אפשר להתקדם בלעדיו, אבל כל פציעה תהיה חמורה יותר',4200);return false}assign(e,i)}
 if(k==='film'){const i=near(freeOf('docu'));if(i!==undefined&&eta(i,eventPost(e))<9)assign(e,i);else d.film=g.t+1.6}
 if(!quiet)tx10('קצין הקו',{exit:'פותחים להם צד ימין. מי שרוצה ללכת, הולך.',kids:'מוציאים קודם הורים עם ילדים, ואת המבוגרים.',medic:units[medics(e).at(-1)?.n]?.[0]+' בדרך אלינו.',film:'המצלמות פועלות. גם עלינו.'}[k],k+e.id);
 cache();return true
}
// ---- holding still: nobody is touched, some get up and leave, and the clock of the road runs
const HOLDS=[10,20],holdLeft=e=>e.hold?Math.max(0,e.hold.until-game.t):0;
function contain(e,long=0){
 const g=game;if(e.mode===5)return;if(conduct(e)>2){note('יש כאן סכנת חיים. אבנים לא מכילים',3600);return}
 const n=HOLDS[long];e.mode=5;e.next=0;e.hold={at:g.t,until:g.t+n,long};e.end+=n*.94;e.span+=n*.94;
 tx10('קודקוד','קצין הקו מקודקוד. מכילים, '+(long?'חצי שעה':'רבע שעה')+'. אף אחד לא נוגע באף אחד.','hold'+e.id+Math.floor(g.t));tx10('קצין הקו','קיבלתי. עומדים מולם ומדברים.','held'+e.id+Math.floor(g.t));cache();refresh()
}
function holdOver(e){
 const g=game,talk=helps(e,'talk'),share=clamp(.08+(talk?.22:0)+(checked(e,'exit')?.14:0)+(checked(e,'kids')?.06:0)+((g.mood??.2)<.42?.12:-.04)+(e.hold.long?.18:0),.06,.9);
 e.work+=e.need*share;e.held=(e.held||0)+1;e.hold=0;e.mode=e.warned?1:0;hurt(g,0,-2,0);
 const most=e.work>=e.need*.92;tx10('קצין הקו',most?'רובם קמו והלכו לבד. מי שנשאר יוצא איתנו.':share>.36?'יותר מחצי קמו והלכו. נשאר גרעין של כמה עשרות.':'מעט מאוד הלכו. השאר נשארו לשבת.','holdend'+e.id+Math.floor(g.t),1)
}
// ---- what all this does to the numbers of a crowd call: [harm, speed]
function doctrineOf(e,m){
 let h=1,r=1;if(m>=2&&m<5){const no=k=>!checked(e,k);h*=no('exit')?1.30:.90;r*=no('exit')?.86:1.05;h*=no('kids')?1.14:1;if(!e.first)e.first={t:game.t,given:e.order===undefined?null:game.t-e.order,no:missing(e).map(q=>q[0])}}
 const w=e.crew.filter(q=>q.landed&&KIND(q.n).holds).map(q=>game.force[q.n].tired||0),t=w.length?w.reduce((a,b)=>a+b,0)/w.length:0;h*=1+.8*Math.max(0,t-.35);r*=1-.28*Math.max(0,t-.35);
 if(deputyAt(e)&&!onLine(e)){h*=.78;r*=1.06}if(game.plan?.line===0&&sectorOf(eventPost(e))===3&&m>=2)h*=.86;return [h,r]
}
// ---- men get tired. A team that stood on the line for an hour makes mistakes; the reserve rests
function tireStep(dt){
 const g=game;units.forEach((u,i)=>{const T=g.force[i];if(!(KIND(i).holds>.5)||T.away)return;const e=T.job&&g.open.find(e=>e.id===T.job),on=e&&e.crew.some(q=>q.n===i&&q.landed),m=on&&cases[e.id].crowd?acting(e):0;
  T.tired=clamp((T.tired||0)+dt*(T.rest>g.t?-.030:on?(cases[e.id].crowd?(m>=2&&m<5?.022:.013):.006):T.go?.002:T.at===2?-.040:-.012));
  if(on&&T.tired>.60&&!T.asked&&e.work/e.need<.7){T.asked=1;raise('relief.'+i)}
  if(T.swap!==undefined){const S=e?.crew.find(q=>q.n===T.swap);if(!e)T.swap=undefined;else if(S?.landed){e.crew=e.crew.filter(q=>q.n!==i);T.swap=undefined;T.job=null;T.busy=g.t+7;T.home=2;sendTeam(i,2)}}})
}
// ---- the deputy: one man you trust, in one sector at a time
const deputyAt=e=>!!game.deputy&&game.t>=game.deputy.at&&sectorOf(eventPost(e))===game.deputy.s,deputyIn=s=>game.deputy?.s===s;
function sendDeputy(s){
 const g=game;if(s<0){g.deputy=null;tx10('קודקוד','סגן מקודקוד. תחזור אליי לחפ״ק.','dep'+Math.floor(g.t));tx10('הסגן','קיבלתי, בדרך אליך.','depb'+Math.floor(g.t));cache();return}
 g.deputy={s,at:g.t+4.5};tx10('קודקוד','סגן מקודקוד. קח את גזרת '+sectors[s].name+'. אתה המפקד שם.','dep'+Math.floor(g.t));tx10('הסגן','קיבלתי, בתנועה. אני אחליט שם ואעדכן אותך.','depb'+Math.floor(g.t));cache()
}
// ---- a sector that acts on its own word. How it acts depends on who runs it
const STYLE=[0,1,0,2,1,2],STYLES=['זהיר. מדבר הרבה, מתקדם מאוחר','מאוזן. לפי הנוהל','מהיר. מתקדם לפני שהכול מוכן'];      // junction, Kaplan, Begin, Ayalon south, Ayalon north, Hashalom
const onOwn=s=>!!game.free?.[s];
function setFree(s,v){const g=game;(g.free||(g.free=[0,0,0,0,0,0]))[s]=v?1:0;tx10('קודקוד',sectors[s].boss+' מקודקוד. '+(v?'אתה פועל על דעתך. תדווח אחרי.':'מעכשיו כל החלטה עוברת דרכי.'),'free'+s+Math.floor(g.t));tx10(sectors[s].boss,v?'קיבלתי, קודקוד. מדווח אחרי.':'קיבלתי. מחכה לאישור שלך.','freeb'+s+Math.floor(g.t));cache()}
function bossStep(){
 const g=game;for(const e of [...g.open]){const s=sectorOf(eventPost(e)),dep=deputyAt(e);if(!dep&&!onOwn(s)||onLine(e)&&!dep)continue;const style=dep?1:STYLE[s],who=dep?'הסגן':sectors[s].boss;
  if(g.t-e.start>1.6&&lacking(e).length&&!(e.sent>g.t)){const l=suggest(e);if(l.length){e.sent=g.t+6;for(const [i] of l)assign(e,i);e.own=true;tx10(who,'לקחתי את '+named(l.map(q=>units[q[0]][0]))+'. מטפל בזה.','boss'+e.id+Math.floor(g.t))}}
  if(!cases[e.id].crowd||e.boss>g.t||!present(e)[0])continue;e.boss=g.t+1.3;const u=undone(e);
  if(style<2&&u.length&&readyUp(e,u[e.tries=(e.tries||0)%u.length][0],true)){continue}e.tries=(e.tries||0)+1;
  if(e.mode===5||e.next)continue;if(!e.warned){setMode(e,1);continue}
  if(conduct(e)<2||e.mode>=2)continue;const tight=e.end-g.t<(e.need-e.work)/1.1+6;
  const how=cases[e.id].sit&&style<2?6:2;if(style===2)setMode(e,2,true);else if(style===1?g.t>e.warned+3:tight)setMode(e,how)}
}
// ---- questions that come up from what really happens, not from the hour
const DYN={relief(g,i){const T=g.force[i],e=g.open.find(e=>e.id===T.job),me=units[i][0],j=e?reserve().filter(j=>j!==i&&(g.force[j].tired||0)<.4&&KIND(j).holds===1).sort((a,b)=>eta(a,eventPost(e))-eta(b,eventPost(e)))[0]:undefined;
 return {from:me,line:'קודקוד מ'+me+'. אנחנו על הקו יותר משעה, בלי מים. האנשים גמורים.',say:[
  ...(j!==undefined?[[units[j][0]+' מחליף אתכם. תרדו לחפ״ק',me,'תודה, קודקוד. מוסרים את הקו ויורדים.',g=>{if(g.open.includes(e)){assign(e,j);g.force[i].swap=j}},'צוות רענן על הקו. צוות עייף טועה יותר']]:[]),
  ['מים, ומנוחה בתורות. חצי צוות בכל פעם',me,'קיבלתי. ארבעה נחים, ארבעה עומדים.',g=>{g.force[i].rest=g.t+9;if(e)e.end-=1},'הצוות התאושש בלי לעזוב את הקו'],
  ['תחזיקו עוד קצת',me,'ננסה, קודקוד.',g=>{calm(.02);hurt(g,.8,0,0)},'צוות עייף נשאר על הקו']],none:()=>{},even:j===undefined}}};
DYN.rain=()=>({from:'מיכל',line:'קודקוד ממיכל. הגשם מתחזק, ואנשים נדחסים מתחת לגשר ולתחנה. מה אתם רוצים שנגיד מהבמה?',even:true,say:[
  ['לסיים מוקדם. אני מבקש מהרכבת עוד רכבות','מיכל','בסדר. הנואם האחרון יורד עכשיו.',g=>{g.early=g.t;lift(g,'spread',5,7);lift(g,'stones',2,2);lift(g,'block_s',2,3);calm(-.05);stageSays('חברים, יורד גשם. מסיימים, והולכים ביחד לרכבת. יש רכבות לכולם.')},'הרבה אנשים הלכו הביתה לפני שהכול התחמם'],
  ['ממשיכים כרגיל. התחנה פתוחה למי שרוצה מקום יבש','מיכל','תודה. זה כל מה שאנשים רצו.',g=>{hurt(g,0,-5,0);calm(-.02)},'קיבלת אמון, והתחנה התמלאה']],none:g=>{calm(.02)}});
let askMade=null;const askOf=id=>{if(asks[id])return asks[id];if(askMade?.id!==id){const [k,a]=id.split('.');askMade={id,def:DYN[k](game,Number(a))}}return askMade.def};
function raise(id){const l=game.raised||(game.raised=[]);if(!l.includes(id))l.push(id)}
// where the march goes: a line across the road before the bridge, or a way of its own with officers before it
Object.assign(asks,{search:{t:15,from:'סיור 2',line:'קודקוד מסיור 2. בכניסה מקפלן מצאנו אבוקות וזיקוקים בשני תיקים. לשים פה בידוק?',even:true,
  say:[['בידוק תיקים בכניסה, בשני נתיבים','סיור 2','פותחים שני נתיבים. יהיה פה תור.',g=>{g.search=0;g.searchAt=g.t;lift(g,'fireworks',6,8);hurt(g,0,-1,1);calm(.012)},'פחות אבוקות וזיקוקים נכנסו לקהל. המחיר היה תור ואנשים כועסים'],
       ['לא לעכב אנשים. רק מי שסוחב ארגז','סיור 2','קיבלתי. מסתכלים על ארגזים ועל מזוודות.',g=>{g.search=1;lift(g,'fireworks',2,3);calm(-.02)},'הכניסה זרמה. חלק מהאבוקות נכנסו בתיקים']],none:g=>{g.search=2}},
 march:{t:71,from:'גזרת הצומת',line:'קודקוד מהצומת. אלפים מתחילים ללכת מזרחה, בדרך השלום. איפה עוצרים אותם?',even:true,
  say:[['קו על כל רוחב הכביש, לפני הגשר','גזרת קפלן','קיבלתי. חמישה עשר שוטרים וגדרות, מאה וחמישים מטר מהצומת.',g=>{g.march=0;g.marchAt=g.t;lift(g,'breach_s',4,7);lift(g,'breach_n',7,8);calm(.045)},'פחות אנשים הגיעו לירידות, והכעס נעצר מול הקו'],
       ['לתת להם לצעוד עד יגאל אלון, ולחזק רק את הירידות','גזרת השלום','קיבלתי. הכביש שלהם, והירידות סגורות.',g=>{g.march=1;g.marchAt=g.t;calm(-.05);hurt(g,0,-3,2);lift(g,'breach_s',2,-2);for(const [i,to] of [[8,11],[31,12]])if(g.force[i]&&isFree(i)){g.force[i].home=to;sendTeam(i,to)}},'רוב הצועדים המשיכו ישר. מי שרצה איילון היה קרוב יותר']],none:g=>{g.march=2;calm(.02)}}});
CHANNELS[2].lines.push(['high','מסוק מקודקוד. לעלות גובה, יורים זיקוקים.',0,g=>heliOn()&&g.high===undefined&&g.open.some(e=>e.id==='fireworks'),g=>{g.high=g.t;answer11('מסוק','קיבלתי. עולה, ועדיין רואה הכול.','high')}]);
CHANNELS[1].lines.push(['nofire','מיכל, שהבמה תבקש לכבות אבוקות ולא להפעיל זיקוקים.',0,g=>g.t>55&&g.t<170,g=>{calm(-.02);lift(g,'fireworks',3,4);g.nofire=g.t;answer11('מיכל','מבקשים עכשיו. יש שם הרבה ילדים.','nofire');stageSays('חברים, מכבים אבוקות. בלי זיקוקים בתוך הקהל. יש פה ילדים ותינוקות.')}]);
// what happened in Kaplan in December: trains held for people on the line, boys at the front, a photographer hit by a stone, minors among the detainees
Object.assign(asks,{
 minors:{t:91,from:'קצינת הנוער',line:'קודקוד מקצינת הנוער. בשורה הראשונה בירידה עומדים בני ארבע עשרה וחמש עשרה. מה עושים איתם?',
  say:[['להתקשר להורים, ושהקצינים שלך יוציאו אותם הצידה','קצינת הנוער','מתחילים להתקשר. שלושה כבר באים איתי.',g=>{lift(g,'breach_s',3,4);hurt(g,0,-3,0);calm(-.02);g.kids=1},'הנערים יצאו מהשורה הראשונה לפני הלחץ'],
       ['אותו דין כמו כולם','קצינת הנוער','קיבלתי. הם נשארים שם.',g=>{lift(g,'breach_s',0,-3);hurt(g,2,5,0)},'ילדים נשארו בין הגדר לקו']],none:g=>{hurt(g,1,2,0)}},
 press:{t:131,from:'דוברות',line:'קודקוד מדוברות. אבן פגעה בראש של צלם עיתונות. הוא בהכרה, ושאר הצלמים מפוזרים בין האנשים.',
  say:[['מד״א אליו, ופינה מוגנת לכל הצלמים מאחורי הקו','דוברות','מעולה. מרכזת אותם ליד הניידות.',g=>{hurt(g,0,-4,0);lift(g,'crew',3,3)},'הצלמים המשיכו לעבוד, במקום בטוח'],
       ['שיתרחקו מהאזור. זה מסוכן','דוברות','הם לא יתרחקו, זו העבודה שלהם.',g=>{hurt(g,1.5,5,0)},'הצלמים נשארו בין האבנים, בלי הגנה']],none:g=>{hurt(g,1,3,0)}},
 trains:{t:154,from:'רכבת ישראל',line:'קודקוד מבקרת הרכבת. אנשים מטפסים על הגדר של המסילה ליד השלום. לעצור רכבות?',even:true,
  say:[['לעצור את שני הכיוונים, עכשיו','רכבת ישראל','עוצרים. אלפי נוסעים יישארו בתחנות.',g=>{lift(g,'tracks',9,8);hurt(g,0,0,4);calm(.01)},'אין רכבות, ואין מי שייפגע. הנוסעים מחכים'],
       ['להאט לעשרים קמ״ש, וסיור לגדר','רכבת ישראל','מאטים. הנהגים על המשמר.',g=>{lift(g,'tracks',3,2);hurt(g,0,0,1);const i=firstOf('patrol');if(i!==undefined)errand(i,17,26)},'הרכבות ממשיכות לאט, והסיכון נשאר']],none:g=>{lift(g,'tracks',0,-4)}},
 teen:{t:187,from:'ניידת עצורים',line:'קודקוד מניידת העצורים. אחד העצורים בן חמש עשרה. אבא שלו מחפש אותו ברחוב.',
  say:[['להודיע לאבא עכשיו, וחוקר נוער בתחנה','ניידת עצורים','האבא בטלפון. הוא בדרך לתחנה.',g=>{hurt(g,0,-3,0);calm(-.02)},'ההורים ידעו איפה הילד, והוא נחקר לפי החוק'],
       ['שיחכה עם כולם. נברר בבוקר','ניידת עצורים','קיבלתי.',g=>{hurt(g,0,6,0);calm(.03)},'נער ישב לילה שלם בלי שההורים ידעו']],none:g=>{hurt(g,0,4,0)}}
});
CHANNELS[3].lines.push(
 ['report','מחוז מקודקוד. איילון חסום. אני מכיל ולא דוחף, ואדווח כל חצי שעה.',0,g=>g.open.some(e=>cases[e.id].road),g=>{g.cover=g.t;hurt(g,0,-1,0);answer11('המחוז','קיבלתי. יש לך גיבוי. תעדכן כשנפתח נתיב.','report');setTimeout(()=>{if(nowGame())note('המחוז מגבה את ההכלה. זמן החסימה יעלה לך פחות',3800)},4200)}],
 ['gas','מחוז מקודקוד. מבקש אישור לגז ולכדורי ספוג.',0,g=>g.t>90&&g.open.some(e=>conduct(e)>2),g=>{hurt(g,0,2,0);answer11('המחוז','שלילי. זה מדרג ג׳, ויש שם משפחות. קודם לפנות את הפצועים ולהגדיל מרחק.','gas',1);setTimeout(()=>{if(nowGame())note('גז וכדורי ספוג הם מדרג ג׳. רק מפקד המחוז מאשר, וכמעט אף פעם לא ליד משפחות',4600)},4200)}]);
const doctrineStep=dt=>{tireStep(dt);bossStep()};
