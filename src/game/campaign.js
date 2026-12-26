const sites=[
 ['קפלן',-48,-12,1.30,2.4,0],['קפלן מערב',-76,-10,1.30,4.4,1],['רחבת הקריה',5,94,-1.2,1.2,7],['צומת בגין',-6,-2,1.0,1.8,2],['הירידה דרומה',210.64,-90.1,-.02,0,11],['הירידה צפונה',344.2,-30.9,3.10,.6,14],['איילון דרום',226.7,-309.1,.04,-9.17,12],['איילון צפון',350.5,204.8,3.4316,-9.17,13],['גשר השלום',263,-51,1.,1.3,10],['בגין צפון',10,82,-.5,1.2,3],['דרך השלום',41,-10,1.5,1.0,17],['תחנת השלום',247,-72,1.9,1.3,10],['יגאל אלון',372,-118,1.9,1.3,10],['מול הבמה',6.5,-9,2.97,1.5,2]];
const points=sites.map(([name,a,b,d,h,view])=>{
 let u=a+Math.sin(d)*7.1,v=b+Math.cos(d)*7.1,w=floorAt(u,v,h-1.675);
 return {name,a,b,d,h,view,u,v,w:Number.isFinite(w)?w:h-1.675}
});
const stages=['התכנסות','העצרת','הצעדה','לילה באיילון','פיזור'];
const stageAt=t=>t<0?0:t<46?0:t<96?1:t<144?2:t<213?3:4;
const maxTime=252,clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
const book='kaplan10.',read=(k,def)=>{try{return JSON.parse(localStorage.getItem(book+k))??def}catch{return def}},write=(k,v)=>{try{localStorage.setItem(book+k,JSON.stringify(v))}catch{}};
let career=read('career',{plays:0,best:0,merit:0}),save=read('shift19',null),game=null,mode='home',focus=null,uiTime=0,lastSave=0,autoClock=0,toastSeq=0,escorts=[],scramble=false;
// the plan of the night, moved a little from shift to shift; now and then an event stays away
const MAYBE=['rogue','convoy','crew','generator','spread','counter','cardiac','runner','van_mob'],scenarios=seed=>{const skip=[0,2,5,7].map(k=>MAYBE[(seed*4+k)%9]);return nightPlan.filter(q=>!skip.includes(q[1])).map(([t,id],i)=>[t+(i?((seed*13+i*5)%7)-3:0),id])};
const nowGame=()=>game&&mode==='play';
const minutes=t=>{const a=Math.floor(20*60+30+(t<0?5*t/3:380*t/maxTime));return String(Math.floor(a/60)%24).padStart(2,'0')+':'+String(a%60).padStart(2,'0')};
const eventPos=e=>points[cases[e.id].at],eventPost=e=>postOf(cases[e.id].at),dist=e=>{let p=eventPos(e);return Math.hypot(x-p.u,y-p.v,z-p.w-1.675)};
const active=()=>game?.open.find(i=>i.id===focus)||game?.open[0];
// who fills which need. Riot officers and border police can stand in for each other, a medic on a motorcycle for an ambulance,
// motorcycles for traffic police, and volunteers for a patrol where nobody throws anything
const STANDIN={yasam:['magav'],magav:['yasam'],medic:['medbike'],traffic:['moto'],patrol:['volunteer']},mild=e=>!cases[e.id].crowd&&!cases[e.id].burn&&e.id!=='runner',standIns=(e,k)=>k==='patrol'&&!mild(e)?[]:STANDIN[k]||[],fills=(e,need,k)=>need===k||standIns(e,need).includes(k),wanted=(e,k)=>lacking(e).some(q=>fills(e,q,k));
function slots(e){const left=e.crew.slice(),o=[],take=k=>{const i=left.findIndex(q=>kindOf(q.n)===k);return i<0?null:left.splice(i,1)[0]};for(const [k,n] of Object.entries(e.want))for(let i=0;i<n;i++)o.push({k,q:take(k)});for(const s of o)for(const k of standIns(e,s.k))if(!s.q)s.q=take(k);return {o,left}}
const lacking=e=>slots(e).o.filter(s=>!s.q).map(s=>s.k),chosen=e=>!!e&&!lacking(e).length;
const present=e=>{const {o,left}=slots(e);return [o.length?o.filter(s=>s.q?.landed).length/o.length:1,Math.min(2,left.filter(q=>q.landed&&KIND(q.n).holds).length)]};
// the teams that would cover what is missing soonest
function suggest(e){const used=new Set,o=[];for(const k of lacking(e)){let best=-1,at=1e9;for(const kind of [k,...standIns(e,k)]){if(best>=0&&!['medic','traffic'].includes(k))continue;units.forEach((u,i)=>{if(u[1]!==kind||used.has(i)||!isFree(i))return;const t=eta(i,eventPost(e))+(kind!==k?9:0)+4*Math.max(0,(game.force[i].tired||0)-.4)*(KIND(i).holds?3:0);if(t<at){at=t;best=i}})}if(best>=0){used.add(best);o.push([best,eta(best,eventPost(e))])}}return o}
const goalList=['לסיים בלי פרשים ובלי מכת״זית','איילון חסום פחות משעתיים ורבע','פחות משמונה שוטרים פצועים','לטפל בכל האירועים בזמן'];
const goalWon=g=>[!g.toll.used[3]&&!g.toll.used[4],g.toll.road<135,g.toll.cop<8,g.log.every(q=>q.ok)][g.goal];
// the hours a shift can also begin at: the teams are out, the crowd is there, and the first call is moments away
const hoursList=[[-18,'הערב מתחיל','תדריך, פריסה ואלף איש ראשונים. משמרת שלמה, כ־11 דקות'],[90,'אחרי הנאום המרכזי','מאות רצים לירידות לאיילון. כ־7 דקות'],[138,'איילון נחסם','מדורות על הכביש, מסוק באוויר והרבה כוחות בשטח. כ־5 דקות']];
function joinShift(from){
 newShift(false);if(from<0)return;const g=game,k=stageAt(from);g.from=from;g.t=from;g.brief=true;g.opening=2;g.prep=0;g.mood=from>130?.5:.36;g.queue=g.queue.filter(q=>q[0]>from+1);g.asks=Object.fromEntries(Object.keys(asks).filter(k=>asks[k].t<from).map(k=>[k,-2]));
 g.sit=sitreps.findIndex(q=>q[0]>from);g.chat=chatter.findIndex(q=>q[0]>from);g.heat=sectors.map((_,s)=>HEAT[s][k]);if(from>86)g.heli={t:from-20,p:from>130?6:3,lamp:true,said:true};if(from>130)for(const i of [2,6]){g.force[i].home=g.force[i].at=11}
 night=.81+.19*clamp(from/105);eyes.drone=eyes.heli=eyes.mid=null;if(air)air.clear?.();speak(from>130?'קודקוד מחפ״ק. הקבוצות על הירידות, ובגזרת איילון מדווחים שהן כבר על הכביש. המסוק מעל, התמונה אצלך.':'קודקוד מחפ״ק. הנאום המרכזי נגמר. מודיעין אומר שהקבוצות זזות מזרחה, לירידות. כל הגזרות מוכנות.');cache();refresh()
}
function newShift(hard){
 const seed=career.plays*5+2+(career.plays>>1);tablet.fresh();
 leaving=[];hailed={};asked.clear();game={v:19,t:-18,mood:.14,brief:false,force:newForce(),seed,goal:career.plays%4,hard,queue:scenarios(seed),open:[],log:[],score:[100,78,100],toll:{cop:0,civ:0,held:0,road:0,used:[0,0,0,0,0,0,0]},help:0,combo:0,highest:0,focus:null,drone:{s:0,bat:1},heli:null,sky:career.rained?[0,1,0,2][seed%4]:1};career.rained=1;
 game.perk=career.perk;perkOn(game);if(hard)for(const i of [3,6])game.force[i].busy=9999;      // two of the reserve teams were sent to another city
 focus=null;launch(false)
}
function launch(resume){
 lastRoster='';mode='play';$('home').hidden=true;$('hud').hidden=false;tablet.boot(false);night=.86;escorts=[];reset();
 if(resume){game=save;{const f=newForce();while(game.force.length<units.length)game.force.push(f[game.force.length]);for(const T of game.force)T.follow=0}focus=game.focus;choose(game.loc[5]);[x,y,z,yaw,pitch]=game.loc}
 else{choose(0);if(game.brief||game.from){x=hq[0];y=hq[1];z=hq[2]+1.675;yaw=1.241;pitch=-.071}else sitAtTable()}
 travel=null;night=game.t<0?.58+.23*clamp(1+game.t/18):.81+.19*clamp(game.t/105);
 if(!opt.sound&&read('audio',true))try{toggleSound()}catch{}
 meetVoices().catch(()=>{});
 // a browser without a Hebrew voice says so once, so that the silence is not a riddle
 if(!window.KaplanAudio&&!read('mute11',0))setTimeout(()=>{if(nowGame()&&opt.sound&&read('voice',true)&&!webVoices().length){write('mute11',1);note('בדפדפן הזה אין קול עברי, ולכן הקשר מופיע בכתב בלבד',7000)}},9000);
 initRadio();autoClock=performance.now();follow(0);advance(0);refresh();cache();dirty=true
}
function cache(){
 if(!nowGame())return;game.focus=focus;if(idx!==4)game.loc=[x,y,z,yaw,pitch,idx];
 if(game.loc){write('shift19',game);save=game}
}
function signal(type){
 if(!soundCtx||!opt.sound)return;
 let ctx=soundCtx,tm=ctx.currentTime;for(let [i,n] of (type===1?[612,920]:type===2?[415,280]:[880,680]).entries()){
 let note=ctx.createOscillator(),g=ctx.createGain();note.frequency.value=n;let st=tm+i*.105;
 g.gain.setValueAtTime(.001,st);g.gain.exponentialRampToValueAtTime(.065,st+.016);g.gain.exponentialRampToValueAtTime(.001,st+.093);
 note.connect(g).connect(master);note.start(st);note.stop(st+.111)}
}
function say(t,type=0){signal(type);note(t)}
function openCase(id){
 const c=cases[id],up=game.boost?.[id]||[0,0],hot=game.heat?.[sectorOf(postOf(c.at))]??.3,seen=game.seen?.includes(id);
 const span=(c.span*(game.hard?.84:1))*(1.02-.26*(game.mood??.2))+up[1]+(seen?7:0);
 const e={id,start:game.t,end:game.t+span,span,work:Math.max(0,up[0]+(seen?3:0)),need:c.work*(.90+.50*hot)*(game.hard?1.1:1),want:{...c.need,...game.wants?.[id]},crew:[],mode:0,harm:0};
 game.open.push(e);(game.when||(game.when={}))[id]=[game.t];
 // whoever already stands in the sector and is free goes at once
 const alone_=onOwn(sectorOf(eventPost(e)))||deputyAt(e);for(const [i,t] of suggest(e))if(alone_||sectorOf(game.force[i].at)===sectorOf(eventPost(e)))assign(e,i);
 if(c.crowd&&game.perk==='medic')readyUp(e,'medic',true);if(game.kids&&e.id==='breach_s')(e.done||(e.done={})).kids=game.t;
 e.own=chosen(e);const lack=lacking(e);
 if(!active()||!focus||!game.open.some(a=>a.id===focus)||chosen(active())&&!e.own)focus=id;
 say((e.own?'הגזרה מטפלת · ':eventPos(e).name+' · ')+c.title);dirty=true;
 tx10(c.from,(c.from==='יעל · חפ״ק'?'קודקוד מחפ״ק. ':'קודקוד מ'+c.from.replace(/^יעל · /,'')+'. ')+(e.own?c.own:c.call),'open'+id,c.urgent&&!e.own?1:0);if(!e.own)tablet.call(id);return lack
}
function assign(e,i){const t=sendTeam(i,eventPost(e),e.id);e.crew.push({n:i,at:game.t+t})}
// your order: one team, or everybody the sector asked for
function dispatch(id,...teams){
 const e=game.open.find(a=>a.id===id);if(!e)return;const go=teams.filter(i=>isFree(i)&&!e.crew.some(c=>c.n===i));if(!go.length)return;
 let far=0;for(const i of go){assign(e,i);far=Math.max(far,e.crew.at(-1).at-game.t)}
 const names=go.map(i=>units[i][0]);e.own=false;tx10('קודקוד',(names.length>1?names.slice(0,-1).join(', ')+' ו'+names.at(-1):names[0])+' '+toName(eventPos(e).name)+'. צאו.','cmd'+id+go.join('-'));tx10(names[0],['קיבלתי, בתנועה.','רות, יוצאים.','קיבלתי. בדרך.'][(go[0]+e.crew.length)%3],'ok'+id+go.join('-'));
 tablet.learn('send');focus=id;say(names.join(' + ')+' · '+eventPos(e).name+' · '+timeLeft(far)+' שנ׳');cache();refresh()
}
// taken from one call to another: it leaves a hole where it stood
function pull(i,id){
 const g=game,from=g.open.find(e=>e.crew.some(q=>q.n===i)),to=g.open.find(e=>e.id===id);if(!from||!to||from===to)return false;from.crew=from.crew.filter(q=>q.n!==i);const T=g.force[i];T.job=null;T.busy=g.t;T.go=null;T.swap=undefined;from.own=false;
 tx10('קודקוד',units[i][0]+', לעזוב את '+(eventPos(from).name.startsWith('מול')?'האזור ש':'')+eventPos(from).name+' ולעבור '+toName(eventPos(to).name)+'.','pull'+i+Math.floor(g.t));tx10(units[i][0],'קיבלתי. משאירים כאן פחות אנשים, עוברים.','pulled'+i+Math.floor(g.t));assign(to,i);to.own=false;focus=id;cache();refresh();return true
}
function release(e){for(const q of e.crew){const T=game.force[q.n];T.job=null;T.busy=game.t+(game.hard?6:3);if(T.go&&!q.landed)T.busy=game.t}}
// how the crowd is moved: a choice of the commander, with a price
const violent=e=>['stones','bridge','cannon','breach_s','arrest','car_mob','van_mob'].includes(e.id),helps=(e,k)=>e.crew.some(q=>q.landed&&kindOf(q.n)===k);
function setMode(e,m,now){
 if(!cases[e.id].crowd||e.mode===m&&!e.next)return;if(m===5){contain(e);return}if(m===4&&e.id==='cannon'){note('המכת״זית עצמה מוקפת. קודם מחלצים אותה');return}const M=MODES[m],g=game;if(m===6&&!cases[e.id].sit){note('כאן אף אחד לא יושב על הכביש');return}
 if(m===1&&!e.warned){e.warned=g.t;e.end+=2;announce(['breach_s','breach_n'].includes(e.id)?'exit':'road',eventPos(e))}
 if(M.kind&&!e.crew.some(q=>M.kind.includes(kindOf(q.n)))){const i=units.map((u,i)=>i).filter(i=>M.kind.includes(kindOf(i))&&isFree(i)).sort((a,b)=>eta(a,eventPost(e))-eta(b,eventPost(e)))[0];if(i===undefined){note('אין '+M.name+' פנויים כרגע');return}assign(e,i)}
 // force comes after a formal order and a reasonable time to leave. Where life is in danger it is said and done at once
 if(m>1&&conduct(e)<3&&!gaveTime(e)){
  if(!now){if(e.order===undefined)declare(e);e.next={m,at:e.order+GRACE};cache();refresh();say('הוכרז · '+M.name+' בעוד '+minsOf(e.next.at-g.t)+' דק׳');return}
  if(!e.rash){e.rash=true;hurt(g,0,e.order===undefined?4:2,0);note(e.order===undefined?'כוח בלי כריזה פוגע באמון, ויותר אנשים נפצעים':'לא נתת להם זמן לצאת. זה פוגע באמון',3800)}
 }
 if(m>1&&e.order===undefined)declare(e);if(e.hold&&m>1)e.held=(e.held||0)+.5;e.next=0;e.hold=0;
 if(m===4&&!e.told){e.told=1;tx10('קודקוד','מחוז מקודקוד. מפעיל מכת״זית '+inName(eventPos(e).name)+', מדרג ב׳.','ask4'+e.id);tx10('המחוז','קיבלנו. רק לרגליים, ולא ליד ילדים. דוח שימוש עד הבוקר.','leave'+e.id)}
 e.mode=m;cache();refresh();say(M.name+' · '+eventPos(e).name)
}
// what is really being done now: riders and water count only once they are there
function acting(e){let m=e.mode;if(m===5)return 5;if(m===4&&!e.crew.some(q=>q.landed&&kindOf(q.n)==='cannon'))m=2;if(m===3&&!e.crew.some(q=>q.landed&&kindOf(q.n)==='horse'))m=2;if((m===2||m===6)&&!e.crew.some(q=>q.landed&&['yasam','magav'].includes(kindOf(q.n))))m=e.warned?1:0;return m}
function crowdStep(e,dt){
 const g=game,m=acting(e),M=MODES[m];
 if(e.next&&g.t>=e.next.at){const n=e.next.m;e.next=0;e.mode=-1;setMode(e,n);if(e.mode<0)e.mode=2;const no=undone(e)[0];tx10('קצין הקו','הזמן עבר, והם עדיין כאן. מתחילים.'+(no?' '+no[2]+'.':''),'go'+e.id+Math.floor(g.t),1);return crowdStep(e,dt)}
 if(e.hold&&g.t>=e.hold.until)holdOver(e);
 if(e.fell&&(!e.fell.done||e.fell.halt>g.t))return .22;
 if(!present(e)[0])return 1;const [soft,quick]=doctrineOf(e,m),force=m>=2&&m<5;
 if(m===5&&cases[e.id].road)hurt(g,0,0,dt*(g.cover!==undefined?.05:.11));if(force&&conduct(e)<2)hurt(g,0,.45*dt,0);
 calm(M.heat*dt*4);if(M.trust)hurt(g,0,M.trust*dt*.4*(filmed(e)?.4:1)*(e.held?.6:1),0);g.toll.used[m]=(g.toll.used[m]||0)+dt;
 const me=onLine(e),pose=g.posture||0;if(me&&!g.metLine){g.metLine=1;note('אתה על הקו. כשהמפקד שם יש פחות נפגעים, וזה הולך מהר יותר',4200)}
 e.harm+=dt*M.harm*soft*(.7+1.3*(g.mood??.2))*(e.rash?1.35:1)*(me?.68:1)*(e.soft?.8:1)*(e.shield?.62:1)*(pose<0?.85:pose>0?1.08:1);if(e.harm>=1){e.harm-=1;const cop=(g.toll.cop+g.toll.civ)%3===0;g.toll[cop?'cop':'civ']++;(e.hits||(e.hits=[0,0]))[cop?0:1]++;hurtCall(e,cop);hurt(g,1.3*(force&&!checked(e,'medic')?1.7:1),(m===3||m===4?1.2:.4)+(!cop&&force&&!checked(e,'kids')?1.4:0),0)}
 return quick*(me?1.12:1)*(e.soft?.95:1)*(e.shield?1.05:1)*(helps(e,'transport')?1.14:1)*(helps(e,'moto')?1.05:1)*(pose<0?.95:pose>0?1.06:1)*M.rate*(m===0?(e.crew.some(q=>q.landed&&kindOf(q.n)==='talk')?1.4:1)*(violent(e)?.72:1):1)
}
function complete(e,ok){
 const c=cases[e.id],g=game,ratio=clamp((e.end-g.t)/e.span),late=ok&&ratio<.12,loss=ok?(late?.18:0):1;
 calm(ok?(late?.01:c.big?-.035:-.016):c.big?.16:.09);{const k=areaOf(e.id),v=c.crowd?giveOf(e):null;if(v){v.walk=0;v.line=Math.max(v.line,0);if(k>0&&!ok){if(k<3)v.stay=1;else if(!game.block||game.block!==e.id)v.run=1}}leaving.push({id:e.id,ok,at:clock,give:k>0?null:v,sat:e.sat,t:game.t})}const penalty=c.hurt.map(v=>Math.round(v*loss));g.score=g.score.map((v,i)=>Math.max(0,v-penalty[i]));
 c.toll[ok?0:1].forEach((n,i)=>g.toll[['cop','civ','held'][i]]+=n);if(ok)hurt(g,.9*(c.toll[0][0]+c.toll[0][1]),0,0);release(e);
 if(c.toll[ok?0:1][2])leadAway(e,c.toll[ok?0:1][2]);if(ok){g.combo++;g.highest=Math.max(g.highest,g.combo)}else g.combo=0;
 tx10(c.from,(c.from==='יעל · חפ״ק'?'קודקוד מחפ״ק. ':'')+(ok?c.ok:c.fail),'close'+e.id,ok?0:1);g.log.push({id:e.id,ok,penalty,late,assist:!!e.talked,lesson:e.lesson,reply:e.reply,mode:c.crowd?e.mode:undefined,rash:e.rash,first:e.first,order:e.order,mine:e.mine,held:e.held,hits:e.hits,filmed:c.crowd&&filmed(e),long:Math.round((g.t-e.start)*380/maxTime),at:minutes(g.t),crew:e.crew.map(q=>q.n)});
 g.open.splice(g.open.indexOf(e),1);if(g.when?.[e.id])g.when[e.id]=[g.when[e.id][0],g.t,ok];if(focus===e.id)focus=g.open.find(a=>!chosen(a))?.id||g.open[0]?.id||null;
 // one thing leads to another
 const pull=(id,t)=>{const q=g.queue.find(q=>q[1]===id);if(q){q[0]=Math.min(q[0],t);g.queue.sort((a,b)=>a[0]-b[0])}},want=(id,w)=>{(g.wants||(g.wants={}))[id]=w};
 if(e.id==='breach_s'){if(ok){want('block_s',{yasam:1});lift(g,'block_s',5,6)}else{pull('block_s',g.t+5);lift(g,'block_s',-5,0)}}
 if(e.id==='breach_n'){if(ok){want('block_n',{magav:0});lift(g,'block_n',5,6)}else{pull('block_n',g.t+7);lift(g,'block_n',-4,0)}}
 if(e.id==='block_s'){if(ok){g.queue.push([g.t+5,'reopen']);g.queue.sort((a,b)=>a[0]-b[0])}else g.shut=true}
 if(e.id==='block_n'&&!ok)g.shutN=true;if(e.id==='reopen'&&!ok)g.shut=true;if(e.id==='tracks')g.rail=!ok;
 say((late?'ברגע האחרון · ':'')+(ok?c.ok:c.fail),ok?1:2);cache();dirty=true
}
function advance(dt){
 if(!nowGame())return;const g=game;
 if(!g.brief)return;if(g.after){if(g.after.done)finish();return}
 g.t+=dt;updateTeams();doctrineStep(dt);heatStep(dt);airStep(dt);handsetStep();
 if(g.t<0){night=.58+.23*clamp(1+g.t/18);checkIn();
  if(g.t>=-11&&!g.lead){g.lead=true;speak('קודקוד מחפ״ק. הרחפן באוויר, התמונה אצלך בטאבלט. כאלף איש בצומת ומתמלא.')}
  if(g.t-lastSave>1.5||g.t<lastSave){cache();lastSave=g.t}return
 }
 commandStep();
 while(g.queue.length&&g.t>=g.queue[0][0]){openCase(g.queue.shift()[1])}
 // the crowd remembers: calls that wait make it restless, quiet minutes settle it
 {const rise=clamp((g.t-78)/42)*(1-clamp((g.t-200)/34));calm(dt*((.17+.05*clamp(g.t/60)+.30*rise-(g.mood??.2))*.021+g.open.filter(e=>!chosen(e)).length*.0008))}
 if(g.early||g.shut||g.shutN||g.open.some(e=>cases[e.id].road||e.id==='reopen'))g.toll.road+=dt*380/maxTime;
 for(let e of [...g.open]){
  const [f,more]=present(e),c=cases[e.id];let speed=f>=1?1+.22*more:f*.5;
  if(c.crowd)speed*=crowdStep(e,dt);
  e.work+=dt*speed;
  if(e.work>=e.need)complete(e,true);else if(e.end<=g.t)complete(e,false)
 }
 if(!g.queue.length&&!g.open.length&&!g.ask&&g.t>=217){finish();return}
 night=.81+.19*clamp(g.t/105);if(g.t-lastSave>2||lastSave>g.t){cache();lastSave=g.t}
}
function toSite(id){
 let e=game.open.find(q=>q.id===id);if(!e)return;focus=id;
 walkTo(jobPoint(e),eventPos(e).name,id)
}
const hours=m=>m<1?'לא נחסם':m<60?Math.round(m)+' דקות':Math.floor(m/60)+':'+String(Math.round(m%60)).padStart(2,'0')+' שעות';
function finish(){
 const g=game;if(!g.after){debrief();return}travel=null;mode='result';hideSay();reset();save=null;write('shift19',null);
 const cleared=g.log.filter(q=>q.ok).length,total=g.log.length;
 const result=Math.round(.48*g.score[0]+.20*g.score[1]+.18*g.score[2]+14*cleared/total);
 let prev=career.best;if(!g.from){career.best=Math.max(prev,result);career.plays++}career.merit+=cleared*10+g.help*5+g.highest*2+(goalWon(g)?40:0);write('career',career);
 $('hud').hidden=true;note('');
 const bar=(n,v)=>`<div class="meter"><span>${n}</span><i><u style="width:${v}%;background:${v>=80?'var(--teal)':v>=55?'var(--amber)':'var(--red)'}"></u></i><b>${Math.round(v)}</b></div>`,T=g.toll,cell=(n,v)=>`<div><b>${v}</b><span>${n}</span></div>`;
 const hint=g.log.some(q=>!q.ok&&!q.crew.length)?'היו אירועים בלי אף צוות. כשגזרה מבקשת תגבור, "לאשר" שולח את הקרובים מייד.':g.log.some(q=>q.rash)?'פעלת בכוח לפני שנתת זמן לצאת. תשע דקות של המתנה חוסכות פצועים ואמון.':g.log.some(q=>q.first?.no.length>2)?'הקו זז בלי יציאה, בלי חובש או בלי תיעוד. ארבע הנורות בכרטיס האירוע מסדרות את זה לפני שזזים.':T.used[3]+T.used[4]>8?'פרשים ומכת״זית מהירים, אבל רוב הפצועים הגיעו משם.':g.log.some(q=>!q.ok)?'שווה להחזיק עתודה קרוב לירידות לפני הנאום המרכזי, ולשלוח את הסגן לגזרה הכי חמה.':'אירוע מאוזן. נסה את רמת האתגר, עם שני צוותי עתודה פחות.';
 $('result').innerHTML='<div class="cap">תחקיר סיום אירוע · '+minutes(g.t)+'</div><h2>'+(result>85?'האירוע הסתיים בשליטה':result>=62?'האירוע הסתיים':'לילה קשה בעיר')+'</h2><div class="finalgrid"><strong>'+result+'<small> / 100</small></strong><div class="meters">'+bar('שלום הציבור',g.score[0])+bar('אמון',g.score[1])+bar('צירים ורכוש',g.score[2])+'</div></div><div class="toll">'+cell('שוטרים פצועים',T.cop)+cell('אזרחים פצועים',T.civ)+cell('עצורים',T.held)+cell('איילון חסום',hours(T.road))+'</div><p>'+cleared+' מתוך '+total+' אירועים נסגרו בזמן'+(g.from?' · משמרת קצרה, לא נספרת לשיא':result>prev&&prev?' · <b class="good">שיא חדש</b>':prev?' · שיא '+career.best:'')+'</p><p class="thin">'+(goalWon(g)?'יעד הבונוס הושג, 40 נקודות ניסיון':'יעד הבונוס לא הושג: '+goalList[g.goal])+'. '+hint+'</p>'+([[g.spotted,'חשודים שסימנת'],[g.led,'צוותים שהובלת לאירוע'],[g.calls,'פקודות בקשר']].some(q=>q[0])?'<p class="thin">'+[[g.spotted,'חשודים שסימנת'],[g.led,'צוותים שהובלת לאירוע'],[g.calls,'פקודות בקשר']].filter(q=>q[0]).map(q=>q[1]+' '+q[0]).join(' · ')+'</p>':'')+'<div class="results">'+g.log.map(q=>'<div><span dir=ltr>'+q.at+'</span> '+cases[q.id].title+' <small>'+(q.crew.map(i=>units[i][0]).join(' + ')||'בלי צוות')+(q.mode!==undefined?' · '+MODES[q.mode].name:'')+(q.lesson?' · '+q.lesson:'')+'</small><br><b class="'+(q.ok&&!q.late?'good':'bad')+'">'+(q.late?'ברגע האחרון · ':'')+cases[q.id][q.ok?'ok':'fail']+'</b></div>').join('')+'</div>'+meansReport(g)+(g.lesson?'<h3>נכנס לפקודה הבאה</h3><p>'+PERKS[g.lesson][0]+'. '+PERKS[g.lesson][1]+'.</p>':'')+(g.lessons?.length?'<h3>ההחלטות שלך</h3><div class="results">'+g.lessons.map(([at,who,line,lesson,i])=>'<div><span dir=ltr>'+at+'</span> '+who+' <small>„'+line+'”</small><br><b class="'+(i?'bad':'good')+'">'+lesson+'</b></div>').join('')+'</div>':'')+'<button class="main" id="replay">למשמרת הבאה</button>';
 $('replay').onclick=()=>{$('result').close();home()};$('result').showModal();signal(1)
}
