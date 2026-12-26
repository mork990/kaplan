// The special forces of the night and what only they can do: motorcycles that open a road, volunteers in the thick of the crowd,
// officers who film the line, detectives among the people, and the van for detainees.
const freeOf=(...kinds)=>units.map((u,i)=>i).filter(i=>kinds.includes(kindOf(i))&&isFree(i)),firstOf=(...k)=>freeOf(...k)[0];
// a line that is filmed from beginning to end: fewer stories about it, and officers who know it
const filming=()=>!!game&&game.filmed!==undefined&&game.t<game.filmed+48,filmed=e=>filming()||game.perk==='film'||e.done?.film!==undefined&&game.t>=e.done.film||e.crew.some(q=>q.landed&&kindOf(q.n)==='docu');
const nearSite=()=>postOf(nearPoint()),siteName=()=>points[nearPoint()].name;
// a team that goes somewhere for a while and then back to its place: [team, when]
function errand(i,to,t){const T=game.force[i];T.home=to;sendTeam(i,to,null);(game.errands||(game.errands=[])).push([i,game.t+t]);if(KIND(i).lamps){const p=unitPose(i);siren(p[0],p[1])}}
function specialStep(){const g=game;if(g.errands)g.errands=g.errands.filter(([i,t])=>{if(g.t<t)return true;const T=g.force[i];if(T.follow||T.spot)return false;T.home=units[i][2];return false})}
CHANNELS.push({name:'מיוחדים',lcd:'CH 5  SPEC',lines:[
 ['ride','אופנוענים מקודקוד. לפתוח ציר לאמבולנסים, מהצומת עד איכילוב.',0,g=>g.t>5&&g.t<215&&!!freeOf('moto').length,g=>{const i=firstOf('moto');if(i===undefined)return;errand(i,10,46);g.medic=(g.medic||1)*.78;answer11(units[i][0],'קיבלתי. אופנוע בכל רמזור, הציר נפתח מולם.','ride');setTimeout(()=>{if(nowGame())note('האמבולנסים מגיעים מעכשיו מהר יותר',3600)},4200)}],
 ['film','תיעוד מקודקוד. לצלם את הקו מההתחלה ועד הסוף.',52,g=>g.t>40&&!filming()&&game.force.some((T,i)=>kindOf(i)==='docu'&&!T.away),g=>{g.filmed=g.t;const i=units.findIndex(u=>u[1]==='docu'),e=g.open.find(e=>cases[e.id].crowd);if(e&&isFree(i))assign(e,i);answer11('תיעוד','מצלמים. גם את הקהל וגם אותנו, בלי הפסקה.','film');setTimeout(()=>{if(nowGame())note('פעולה בכוח תעלה לך עכשיו פחות באמון הציבור',3800)},4200)}],
 ['water','מתנדבים מקודקוד. להוציא ילדים וקשישים מהצפיפות, ולחלק מים.',0,g=>g.t>8&&g.t<150&&!!freeOf('volunteer').length,g=>{const i=firstOf('volunteer');if(i===undefined)return;errand(i,20,40);lift(g,'crush',4,5);lift(g,'cardiac',2,3);hurt(g,0,-3,0);calm(-.025);answer11(units[i][0],'קיבלתי. עוברים בין השורות עם מים, ומלווים החוצה מי שצריך.','water')}],
 ['look','בילוש מקודקוד. להיכנס לקהל ולמצוא מי מחלק אבוקות.',34,g=>g.t>12&&!!freeOf('detect').length,g=>{const i=firstOf('detect'),q=['arrest','fire_car','spread','stones'].map(id=>g.queue.find(q=>q[1]===id)).filter(Boolean).sort((a,b)=>a[0]-b[0])[0];if(i!==undefined)errand(i,nearSite(),30);if(q&&q[0]-g.t<70){lift(g,q[1],5,5);(g.seen||(g.seen=[])).includes(q[1])||g.seen.push(q[1]);answer11('בילוש','יש לנו שניים עם תיק מלא אבוקות. '+cases[q[1]].sign,'look',1)}else answer11('בילוש','הסתובבנו. בינתיים יש רק נוער עם תופים.','look')}],
 ['van','ניידת עצורים מקודקוד. להתקרב אליי ולעמוד מאחורי הקו.',30,g=>g.t>60&&!!freeOf('transport').length,g=>{const i=firstOf('transport'),e=g.open.find(e=>cases[e.id].crowd);if(i===undefined)return;const to=nearSite(),name=siteName();if(e)assign(e,i);else errand(i,to,60);answer11('ניידת עצורים','בדרך '+toName(e?eventPos(e).name:name)+'. המעצרים לא יעכבו את הקו.','van')}]]});
// said to them face to face, where they stand
function specialTalk(i){
 const g=game,k=kindOf(i),l=[];
 if(k==='volunteer'&&micOnce(g,'water')&&g.t>8&&g.t<150)l.push(['תעברו בין השורות עם מים',()=>{const q=CHANNELS[4].lines[2];(g.said||(g.said={})).water=g.t;q[4](g);return ''}]);
 if(k==='docu'&&!filming())l.push(['תצלמו כאן הכול, גם אותנו',()=>{g.filmed=g.t;(g.said||(g.said={})).film=g.t;return 'המצלמה עובדת, קודקוד.'}]);
 if(k==='detect'&&g.t>12)l.push(['מי פה מחפש צרות?',()=>groundWord(i)]);
 if((k==='yasam'||k==='magav')&&!g.force[i].follow&&(g.posture||0)<=0&&g.t>30)l.push(['להתמגן. קסדות ומגנים',()=>{g.posture=1;g.postureAt=g.t;(g.said||(g.said={})).high=g.t;calm(.012);return 'מתמגנים. שתי דקות ואנחנו מוכנים.'}]);
 return l
}
