// The radio in your hand. You turn to a channel, press, and say something; it changes what happens in the street.
// lines: [name, what you say, once every so many moments of the shift (0: once), when it can be said, what it does]
const micOnce=(g,k)=>g.said?.[k]===undefined,nearPoint=()=>points.map((p,i)=>[Math.hypot(p.u-x,p.v-y)+3*Math.abs(p.w-z+1.675),i]).sort((a,b)=>a[0]-b[0])[0][1];
const answer11=(who,line,tag,urgent=0)=>tx10(who,line,tag+Math.floor(game.t),urgent);
const stageSays=line=>{const say_=()=>nowGame()&&loudspeaker(line,MASS_STAGE);setTimeout(()=>{if(nowGame())note('מהבמה: '+line,6000);say_()},5200)};
const sectorWord=s=>{const g=game,h=g.heat?.[s]??.2,q=soonIn(s,24),men=strength(s),o=g.open.find(e=>sectorOf(eventPost(e))===s);
 if(q){(g.seen||(g.seen=[])).includes(q[1])||g.seen.push(q[1]);return cases[q[1]].sign}
 if(o)return 'מטפלים ב'+cases[o.id].title+'. '+(lacking(o).length?'חסר לי '+named(lacking(o).map(k=>KINDS[k].name))+'.':'יש לי מספיק כוח.');
 return h<.34?'שקט. '+men+' שוטרים, הכול זורם.':h<.6?'צפוף ודרוך. '+men+' שוטרים, מחזיקים.':'לחוץ מאוד. '+men+' שוטרים, וזה לא יספיק להרבה זמן.'};
const CHANNELS=[
 {name:'כל הגזרות',lcd:'CH 1  NET',lines:[
  ['state','כל הגזרות מקודקוד. מה המצב אצלכם?',13,()=>true,g=>{const l=sectors.map((_,s)=>[(g.heat?.[s]??0)+(soonIn(s,24)?1:0),s]).sort((a,b)=>b[0]-a[0]).slice(0,2);for(const [,s] of l)answer11(sectors[s].boss,(s===l[0][1]?'קודקוד מ'+sectors[s].boss+'. ':'')+sectorWord(s),'state'+s)}],
  ['low','פרופיל נמוך. קסדות למטה, לדבר עם אנשים.',16,g=>(g.posture||0)>=0,g=>{g.posture=-1;g.postureAt=g.t;hurt(g,0,-2,0);answer11('גזרת הצומת','קיבלתי. קסדות על החגורה, מדברים.','low')}],
  ['high','כוננות גבוהה. קסדות, מגנים, להיצמד לגדרות.',16,g=>(g.posture||0)<=0&&g.t>30,g=>{g.posture=1;g.postureAt=g.t;calm(.015);answer11('גזרת איילון דרום','קיבלתי. מתמגנים, סוגרים רווחים.','high')}]]},
 {name:'המארגנים',lcd:'CH 2  STAGE',lines:[
  ['step','מיכל, תבקשו מהבמה מכולם לקחת שני צעדים אחורה.',0,g=>g.t>2&&g.t<92,g=>{lift(g,'crush',4,7);lift(g,'cardiac',2,3);calm(-.02);answer11('מיכל','בסדר גמור. הנואם יגיד את זה עכשיו.','step');stageSays('חברים, בבקשה. כולנו לוקחים שני צעדים אחורה. תנו אוויר לשורה הראשונה.')}],
  ['stay','מיכל, שהנואם יבקש מכולם להישאר בצומת.',0,g=>g.t>40&&g.t<95,g=>{lift(g,'breach_s',3,4);lift(g,'breach_n',2,3);answer11('מיכל','אני אנסה. לא כולם פה מקשיבים לנו.','stay');stageSays('אנחנו נשארים כאן, בצומת. לא יורדים לכביש. הכוח שלנו הוא להיות פה ביחד.')}],
  ['lane','מיכל, שהסדרנים יפתחו עוד מעבר לאמבולנסים.',0,g=>g.t>0&&g.t<150,g=>{g.medic=(g.medic||1)*.82;answer11('מיכל','שולחת עשרים סדרנים עם אפודים. תוך חמש דקות זה פתוח.','lane')}],
  ['home','מיכל, תכתבו בקבוצות: הולכים הביתה דרך הרכבת.',0,g=>g.t>=100&&g.t<215,g=>{lift(g,'spread',4,5);lift(g,'missing',2,2);lift(g,'car_mob',2,2);calm(-.04);answer11('מיכל','נשלח עכשיו לכל הקבוצות. רוב האנשים שלנו כבר בדרך.','home')}]]},
 {name:'אוויר',lcd:'CH 3  AIR',lines:[
  ['here','רחפן מקודקוד. בוא מעליי ותראה לי מה קורה פה.',8,()=>droneUp(),()=>{const p=nearPoint();game.drone.p=p;answer11('רחפן','קיבלתי, מעל '+points[p].name+' תוך רגע. התמונה אצלך.','here')}],
  ['view','מה רואים מלמעלה?',15,()=>droneUp()||heliOn(),g=>{const q=soonIn(undefined,30),who=heliOn()?'מסוק':'רחפן';if(q){(g.seen||(g.seen=[])).includes(q[1])||g.seen.push(q[1]);answer11(who,cases[q[1]].sign+' זה '+inName(points[cases[q[1]].at].name)+'.','view',1)}else answer11(who,'בצומת בערך '+headCount(3)+' איש. '+(g.t<60?'עוד מגיעים מהרכבת.':g.t<150?'קבוצות קטנות זזות מזרחה.':'מתפזרים לאט.'),'view')}],
  ['up','מסוק מקודקוד. להמריא, אני צריך אותך מעל הצומת.',0,g=>!g.heli&&g.t>20,()=>callHeli(true)],
  ['lamp','מסוק מקודקוד. זרקור על השטח שלי.',10,()=>heliOn()&&game.heli.said,g=>{const p=nearPoint();g.heli.p=p;g.heli.lamp=true;answer11('מסוק','קיבלתי. זרקור עליך, קודקוד.','lamp')}]]},
 {name:'המחוז',lcd:'CH 4  DIST',lines:[
  ['more','מחוז מקודקוד. אני צריך תגבור, שני צוותים.',0,g=>g.t>25&&g.t<200,g=>{g.extra=g.t+21;hurt(g,0,0,3);answer11('המחוז','מאושר. ברק 5 וסלע 4 יוצאים אליך מהשרון. חצי שעה.','more',1);setTimeout(()=>{if(nowGame())note('התגבור בדרך. השרון נשאר הלילה עם פחות כוח',3800)},4200)}],
  ['close','מחוז מקודקוד. לסגור את איילון עכשיו, לפני שיורדים אליו.',0,g=>g.t>58&&g.t<138&&!g.early&&!stopped(0),g=>{g.early=g.t;lift(g,'block_s',7,9);lift(g,'block_n',5,8);answer11('המחוז','מאושר. תנועה סוגרת מגלילות עד קיבוץ גלויות. זה על אחריותך.','close',1);setTimeout(()=>{if(nowGame())note('הכביש ייסגר בלי נהגים תקועים. הזמן שהוא סגור נספר לך',4000)},4200)}],
  ['open','מחוז מקודקוד. לפתוח את איילון לתנועה.',0,g=>!!g.early&&g.t>g.early+10&&!g.open.some(e=>cases[e.id].road||e.id==='reopen')&&!g.shut&&!g.shutN,g=>{g.early=0;delete g.said.close;answer11('המחוז','פותחים בהדרגה, משני הכיוונים.','open')}]]}];
const micEl=$('mic');
const handset=(()=>{
 const S={open:false,ch:0,tx:0,rx:0};let shown='',timer=0;
 const ready=l=>{const g=game,[k,,wait,when]=l;return when(g)&&(micOnce(g,k)||wait>0&&g.t>=g.said[k]+wait)};
 function draw(){
  if(!S.open||!nowGame())return;const c=CHANNELS[S.ch],l=c.lines.filter(ready).slice(0,ear.can()&&innerHeight<430?3:4),key=S.ch+l.map(q=>q[0]).join();if(key===shown)return;shown=key;
  const tabs=document.createElement('div');tabs.className='ch';tabs.append(...CHANNELS.map((q,i)=>{const b=document.createElement('button');b.textContent=q.name;b.className=i===S.ch?'on':'';b.onclick=()=>turn(i);return b}));
  const box=document.createElement('div');box.className='lines';box.append(...l.map(q=>{const b=document.createElement('button');b.textContent=q[1];b.dataset.line=q[0];b.onclick=()=>speak_(q);return b}));
  if(!l.length){const p=document.createElement('p');p.textContent=c.lines.some(q=>!micOnce(game,q[0])&&!q[2])?'כבר דיברת איתם. אין כרגע מה להוסיף.':'אין כרגע מה לבקש בערוץ הזה.';box.append(p)}
  micEl.replaceChildren(tabs,box);ear.show()
 }
 function turn(i){S.ch=i;if(soundCtx&&opt.sound)rxClick(soundCtx,master,true);try{navigator.vibrate?.(14)}catch{}draw()}
 function speak_(q){
  const g=game;(g.said||(g.said={}))[q[0]]=g.t;S.tx=performance.now()+1500;tx10('קודקוד',q[1],'mic'+q[0]+Math.floor(g.t));micEl.hidden=true;shown='';
  clearTimeout(timer);timer=setTimeout(()=>{if(nowGame()&&game===g)q[4](g);cache();close()},1500);g.calls=(g.calls||0)+1;learn()
 }
 const learn=()=>tablet.learn('radio');
 function open(){if(S.open||!nowGame()||!game.brief||tablet.up||ride||stagedAt)return;horn11.hide();S.open=true;shown='';hideSay();nearEl.classList.remove('on');micEl.hidden=false;document.body.classList.add('mic');if(soundCtx&&opt.sound)rxClick(soundCtx,master,true);draw();learn()}
 function close(){if(!S.open)return;S.open=false;micEl.hidden=true;shown='';document.body.classList.remove('mic')}
 function step(){if(S.open){if((!nowGame()||tablet.up||paused())&&!ear.on)close();else if(!micEl.hidden)draw()}const m=air?.current;S.rx=m&&!m.own&&!m.quiet?1:0;S.on=performance.now()<S.tx?1:0}
 return Object.assign(S,{show:open,hide:close,step,turn,lcd:()=>CHANNELS[S.ch].lcd})
})();
// what your words set in motion: the helmets, the teams of the district
function handsetStep(){
 const g=game;handset.step();horn11.step();nudge();specialStep();
 if(g.extra&&g.t>=g.extra){g.extra=0;for(const i of EXTRA){const T=g.force[i];T.away=false;T.at=8;T.home=2;sendTeam(i,2)}tx10(units[EXTRA[0]][0],'קודקוד מברק 5. נכנסים מאבן גבירול, אנחנו וסלע 4. לרשותך.','extra',1)}
 if(g.postureAt!==undefined&&g.t>g.postureAt+12){g.postureAt=undefined;const hot=(g.mood??.2)>.45||g.t>98&&g.open.some(e=>cases[e.id].crowd),low=g.posture<0;
  if(low&&!hot){calm(-.05);hurt(g,0,-2,0);tx10('גזרת הצומת','קודקוד מהצומת. מאז שהורדנו קסדות מדברים איתנו אחרת. רגוע פה.','post'+Math.floor(g.t))}
  else if(low){calm(.02);tx10('גזרת איילון דרום','קודקוד מאיילון דרום. בלי קסדות דוחפים אותנו יותר. כדאי להתמגן.','post'+Math.floor(g.t),1)}
  else if(hot)tx10('גזרת איילון דרום','קודקוד מאיילון דרום. הגדרות סגורות, הקו עומד חזק.','post'+Math.floor(g.t));
  else{calm(.05);hurt(g,0,3,0);tx10('דוברות','קודקוד מדוברות. מצלמים קסדות ומגנים מול אנשים רגועים. זה נראה רע.','post'+Math.floor(g.t),1)}}
}
// what your hands can do is told one thing at a time, in a quiet moment
let nudgeAt=0;
function nudge(){
 const now=performance.now(),g=game;if(!nudgeAt)nudgeAt=now+14000;if(now<nudgeAt||tablet.up||g.t<3||g.ask||stagedAt||chat11||handset.open||scope11||noteEl.classList.contains('on')||g.open.some(e=>!e.own&&lacking(e).length))return;
 let near=9;for(const [i,t] of bodyTeam)if(t>=0&&isFree(t)&&canWalk(t))near=Math.min(near,crowd.far(i));const k=near<4.5&&!tablet.knows('team')?'team':!tablet.knows('radio')?'radio':null;nudgeAt=now+(k?38000:4000);if(k)tablet.hint(k)
}
