// Orders given in the street, face to face: a team that comes along behind you, a team that holds where you stand, a team sent from where it is.
// The way you came, so that whoever follows walks where you walked: [x, y, ground, metres]
const crumbs=[];let walked11=0,tailAt=0;
function crumbStep(dt){
 const l=crumbs.at(-1),d=l?Math.hypot(x-l[0],y-l[1]):1e9;
 if(d>3.2){crumbs.length=0;for(let i=28;i>=0;i--){const a=x-Math.sin(yaw)*i*.5,b=y-Math.cos(yaw)*i*.5,h=floorAt(a,b,z-1.675);crumbs.push([a,b,Number.isFinite(h)?h:z-1.675,walked11+(28-i)*.5])}walked11+=14;tailAt=walked11}      // you got here some other way
 else if(d>.25){walked11+=d;crumbs.push([x,y,z-1.675,walked11]);if(crumbs.length>200)crumbs.splice(0,60)}
 tailAt+=(walked11-tailAt)*Math.min(1,dt*2.6)
}
function crumb(s){let i=crumbs.length-1;while(i>0&&crumbs[i][3]>s)i--;const a=crumbs[i],b=crumbs[Math.min(crumbs.length-1,i+1)],k=b[3]>a[3]?clamp((s-a[3])/(b[3]-a[3])):0,q=b===a?crumbs[i-1]||a:a,e=b===a?a:b;return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k,Math.atan2(e[1]-q[1],e[0]-q[0])]}
const tailTeams=()=>units.map((u,i)=>i).filter(i=>game.force[i].follow).sort((a,b)=>game.force[a].follow-game.force[b].follow);
// where the n-th of them walks: two files, one arm's length from each other
function tailSpot(n){const [a,b,h,t]=crumb(tailAt-2.5-(n>>1)*1.25),sd=n%2?.62:-.62,A=a-Math.sin(t)*sd,B=b+Math.cos(t)*sd,f=floorAt(A,B,h);return Number.isFinite(f)&&!fixtures(A,B)?[A,B,f,t]:[a,b,h,t]}
// Nobody jumps from one place to the next: when somebody is wanted elsewhere he walks there from where he was seen last
const strides=new Map;
function glide(key,a,b,h,free=26){
 let m=strides.get(key);const dt=m?clock-m.at:9;
 if(!m||dt>.6||dt<-.01){strides.set(key,{qa:a,qb:b,oa:0,ob:0,a,b,h,t:0,s:0,v:0,at:clock});return null}
 if(dt<1e-4)return m.v>.25?m:null;
 const j=Math.hypot(a-m.qa,b-m.qb);if(j>Math.max(.55,dt*9)){if(j<free){m.oa+=m.qa-a;m.ob+=m.qb-b}else m.oa=m.ob=0}m.qa=a;m.qb=b;m.at=clock;
 const o=Math.hypot(m.oa,m.ob);if(o<.03){m.oa=m.ob=0;m.a=a;m.b=b;m.h=h;m.v=0;return null}
 const k=Math.max(0,1-dt*Math.min(5.2,.7+o*1.5)/o);m.oa*=k;m.ob*=k;const A=a+m.oa,B=b+m.ob,da=A-m.a,db=B-m.b,l=Math.hypot(da,db);
 m.v+=(l/dt-m.v)*Math.min(1,dt*9);if(l>1e-4){const to=Math.atan2(db,da);m.t=m.v<.3?to:m.t+Math.atan2(Math.sin(to-m.t),Math.cos(to-m.t))*Math.min(1,dt*10)}m.s+=l;m.a=A;m.b=B;const f=floorAt(A,B,m.h);m.h=Number.isFinite(f)?f:h;return m
}
// people step aside for officers who walk through them, as they do for you
const pushers=[];
// beside the way of the motorcycle people step back in time, and return when it has passed
function clearWay(a,b){
 const r=ride,S=Math.sin(r.turn??0),C=Math.cos(r.turn??0),f=(a-r.a)*S+(b-r.b)*C;if(f<-6||f>20)return [a,b];const q=along(r.road,clamp(r.s+f,0,r.L)),t=q[3],l=(a-q[0])*Math.sin(t)-(b-q[1])*Math.cos(t)-(r.side||0),R=1.85;if(Math.abs(l)>R*1.7)return [a,b];
 const k=clamp((20-f)/11)*clamp((f+6)/5),w=k*k*(3-2*k)*(R-Math.abs(l)*.588)*(l<0?-1:1);return [a+Math.sin(t)*w,b-Math.cos(t)*w]
}
function aside(a,b){if(ride?.live&&ride.a!==undefined)[a,b]=clearWay(a,b);for(const q of pushers){const u=a-q[0],v=b-q[1],d=u*u+v*v,R=q[2]||.68;if(d<R*R){const l=Math.sqrt(d),k=(R-l)/Math.max(l,.06);a+=u*k;b+=v*k}}return [a,b]}
// a few of those next to you turn round and film the commander: [towards you, how far they have turned]
function watchMe(a,b,seed,held){if(horn11.voice>clock&&nowGame()&&hearsMe(a,b,seed))return [Math.atan2(y-b,x-a),.62];if(held||seed%6!==1||!nowGame()||stagedAt||feeding11)return null;const d=Math.hypot(a-x,b-y);return d<5.6?[Math.atan2(y-b,x-a),clamp((5.6-d)/1.5)]:null}
// the post nearest to where you are: a team that is with you counts for its sector and leaves from there
function nearNav(){let best=3,d=1e9;for(let i=2;i<levelsNav.length-1;i++){const n=levelsNav[i],q=Math.hypot(n[0]-x,n[1]-y)+Math.abs(n[2]-z+1.675)*4;if(q<d){d=q;best=i}}return best}
const canWalk=i=>KIND(i).foot>0&&!KIND(i).car,FOLLOW_MAX=2;
// ranks where you stand, looking where you look
function holdCells(n){const o={u:x,v:y,d:yaw},l=[];for(const row of [2.1,3.2,4.3,1.2,-1.6,-2.7,5.4])for(let i=0;i<4&&l.length<n;i++){const [a,b]=spotOf(o,(i-1.5)*1.02,row),f=floorAt(a,b,z-1.675);if(Number.isFinite(f)&&Math.abs(f-z+1.675)<1.5&&!fixtures(a,b)&&!carAt(a,b))l.push([a,b,f].map(v=>Math.round(v*100)/100))}return l}
function followMe(i){const T=game.force[i];if(!isFree(i))return false;T.go=null;T.spot=null;T.at=nearNav();T.follow=clock+1;crumbs.length||crumbStep(0);cache();tablet.update(true);return true}
function holdHere(i){const T=game.force[i],c=holdCells(Math.max(2,KIND(i).foot));T.follow=0;T.go=null;T.at=T.home=nearNav();T.spot={c,t:Math.PI/2-yaw};cache();tablet.update(true)}
function sendBack(i){const T=game.force[i];T.home=T.was??T.home;T.follow=0;sendTeam(i,T.home);cache();tablet.update(true)}
let tailLook=0;
function followStep(dt){
 crumbStep(dt);if(ride||(tailLook-=dt)>0)return;tailLook=.4;const g=game;
 for(const i of tailTeams()){
  const T=g.force[i],k=kindOf(i);if(!isFree(i)){T.follow=0;continue}T.at=nearNav();
  // you brought them yourself: they go to work the moment you get there
  const e=g.open.find(e=>dist(e)<15&&(wanted(e,k)||cases[e.id].crowd&&KIND(i).holds>.5));if(!e)continue;
  T.follow=0;T.job=e.id;T.at=eventPost(e);e.crew.push({n:i,at:g.t,landed:true});e.own=false;g.led=(g.led||0)+1;calm(-.01);
  tx10(units[i][0],['איתך, קודקוד. ','ראיתי. ','קיבלתי. '][i%3]+(cases[e.id].crowd?'נכנסים לקו.':'מתחילים לעבוד.'),'led'+e.id+i,1);cache();tablet.update(true)
 }
}
// a commander who stands at the line himself: fewer mistakes, and it moves a little faster
const onLine=e=>!ride&&dist(e)<17;
// ---- you touch an officer, his team answers
const said3=l=>l[Math.floor(clock)%l.length];
function teamTalk(i,p){
 const g=game,T=g.force[i],k=kindOf(i),name=units[i][0],e=T.job&&g.open.find(e=>e.id===T.job),at=[p.x,p.y],hold=s=>{talk11={seed:p.seed,x:p.x,y:p.y,from:clock,until:clock+s}};hold(5);
 const tell=(line,ms=3600)=>speakUp(name,line,ms,at),ask_=(line,l)=>{const key='team'+i+Math.floor(clock);hold(11);chat11={key,x,y,until:clock+10,far:9};tell(line,10000);offer(key,l.map(q=>q[0]),n=>{chat11=null;hold(4);speakUp('אתה',l[n][0],1200);const back=l[n][1]();if(back)setTimeout(()=>{if(nowGame())tell(back)},900)},true)};
 if(T.go){tell(T.job?'בתנועה, קודקוד. '+timeLeft(Math.max(1,T.go.len/T.go.v-(g.t-T.go.t0)))+' שניות ואנחנו שם.':'חוזרים לעמדה, קודקוד.');return}
 if(e){
  const r=e.work/e.need,lack=lacking(e).map(q=>KINDS[q].name),line=r>.75?'עוד רגע נגמר, קודקוד. אנחנו שולטים בזה.':r>.4?'מתקדמים, קודקוד. יש קצב.':'רק התחלנו, קודקוד. ייקח זמן.';
  if(cases[e.id].crowd&&KIND(i).holds)ask_(line,[['איזה כוח חסר לכם?',()=>lack.length?'חסר לי '+named(lack)+'.':'יש לי מספיק. תישאר איתנו קצת, זה עוזר.'],...(e.soft?[]:[['לשמור מרחק. בלי מכות',()=>{e.soft=g.t;hurt(g,0,-1.5,0);calm(-.01);return 'קיבלתי. ידיים למטה, לאט.'}]]),...(e.shield||!['yasam','magav'].includes(k)?[]:[['מגנים קדימה, להתקדם צמודים',()=>{e.shield=g.t;calm(.008);return 'מגנים! צמודים, צעד צעד.'}]])]);
  else tell(line+(lack.length?' חסר לי '+named(lack)+'.':''));
  return
 }
 if(!isFree(i)){tell('עוד דקה אנחנו מוכנים, קודקוד.');return}
 const call=g.open.find(e=>wanted(e,k)),l=[],go=call&&['לרוץ '+toName(eventPos(call).name),()=>{dispatch(call.id,i);return ''}];
 if(T.follow)l.push(['להחזיק כאן',()=>{T.was??=T.home;holdHere(i);return 'תופסים את המקום הזה.'}],...(go?[go]:[]),['לחזור לעמדה',()=>{sendBack(i);return 'חוזרים לעמדה.'}]);
 else{
  if(canWalk(i))l.push(['בואו אחריי',()=>{if(tailTeams().length>=FOLLOW_MAX)return 'כבר יש איתך שני צוותים, קודקוד.';T.was??=T.home;followMe(i);tablet.learn('team');return said3(['אחריך.','צוות, קדימה. אחרי המפקד.','איתך, קודקוד.'])}]);
  if(go)l.push(go);if(!g.gate&&g.t>0&&g.t<96&&Math.hypot(x-MASS_STAGE[0],y-MASS_STAGE[1])<22&&['patrol','yasam','magav'].includes(k))l.push(['לפתוח את הגדר בצד. לתת להם אוויר',()=>{g.gate=1;lift(g,'crush',5,6);lift(g,'cardiac',2,3);calm(-.02);setTimeout(()=>{if(nowGame())note('הגדר בצד נפתחה. הלחץ מול הבמה יורד',3800)},2600);return 'פותחים. יוצאים לפה, לאט, בלי לחץ.'}]);for(const q of specialTalk(i))if(l.length<3)l.push(q);if(l.length<3)l.push(['מה המצב כאן?',()=>groundWord(i)])
 }
 ask_(said3(['כן, קודקוד.','קודקוד. מה אתה צריך?','שומע, קודקוד.']),l)
}
// what a team knows about the place it stands in. If something is about to start there, it knows that too
function groundWord(i){
 const g=game,s=Math.max(0,sectorOf(g.force[i].at)),h=g.heat?.[s]??.2,q=soonIn(s,20);
 if(q&&!g.seen?.includes(q[1])){(g.seen||(g.seen=[])).push(q[1]);return 'משהו מתבשל. '+cases[q[1]].sign}
 return h<.34?'שקט. אנשים מדברים איתנו, מצטלמים.':h<.6?'צפוף, ויש כמה שמחפשים ויכוח.':'לחוץ. דוחפים, זורקים בקבוקים. כדאי עוד כוח.'
}
const soonIn=(s,t)=>game.queue.find(q=>q[0]-game.t<t&&cases[q[1]].sign&&(s===undefined||sectorOf(postOf(cases[q[1]].at))===s));
// your radio operator keeps an ear on the net: ask him what matters most right now
function aideTalk(i,p){
 const g=game,[name]=AIDES[i];talk11={seed:p.seed,x:p.x,y:p.y,from:clock,until:clock+5};const tell=l=>speakUp(name,l,4600,[p.x,p.y]);
 if(!i){tell(said3(['אני עליך, קודקוד.','הכול בסדר מסביב. ממשיך להסתכל.','תישאר קרוב, קודקוד.']));return}
 const word=()=>{const e=g.open.filter(e=>lacking(e).length).sort((a,b)=>a.end-b.end)[0],hot=(g.heat||[]).map((h,s)=>[h,s]).sort((a,b)=>b[0]-a[0])[0],res=reserve();
 return g.ask?askOf(g.ask.id).from+' מחכים לתשובה שלך.':e?inName(eventPos(e).name)+' עדיין חסר '+named(lacking(e).map(k=>KINDS[k].name))+'. '+timeLeft(e.end-g.t)+' שניות.':hot&&hot[0]>.55?'הכי חם עכשיו בגזרת '+sectors[hot[1]].name+'. '+(res.length?units[res[0]][0]+' פנוי בעתודה.':'אין עתודה. אפשר לבקש תגבור מהמחוז.'):g.t>25&&micOnce(g,'more')&&!res.length?'נגמרה העתודה. כדאי לבקש תגבור מהמחוז.':'הרשת שקטה. זה הזמן לדבר עם הגזרות.'};
 // he carries the megaphone, and keeps an ear on the net
 if(stagedAt||chat11||!g.brief)return tell(word());const key='aide'+Math.floor(clock);talk11.until=clock+11;chat11={key,x,y,until:clock+10,far:6};speakUp(name,'כן, קודקוד. המגפון אצלי.',9000,[p.x,p.y]);
 offer(key,['תן לי את המגפון','מה הכי דחוף עכשיו?'],i=>{chat11=null;talk11.until=clock+4;nearEl.classList.remove('on');if(!i){horn11.show();return}speakUp('אתה','מה הכי דחוף עכשיו?',1200);setTimeout(()=>{if(nowGame())tell(word())},900)},true)
}
