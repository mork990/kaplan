// The forces of the night: who they are, where they stand, and how they get from one post to another.
// Posts are the places of levelsNav: 2 is the reserve at the command post, 3 the junction, 4-6 the bases by the highway and the bridge, 7 and up are points[0], points[1]...
const KINDS={
 yasam:{name:'יס״מ',men:40,ink:'#2f7fd6',go:9.75,foot:8,holds:1},
 magav:{name:'מג״ב',men:40,ink:'#4f9b57',go:9.75,foot:8,holds:1},
 patrol:{name:'סיור',men:45,ink:'#5a86c4',go:9.75,foot:4,holds:.7},
 traffic:{name:'תנועה',men:16,ink:'#c79a35',go:17,foot:2,car:'patrol',lamps:1},
 horse:{name:'פרשים',men:12,ink:'#9a6b45',go:13,foot:0,holds:.6},
 talk:{name:'הידברות',men:8,ink:'#8a72cf',go:9.75,foot:3},
 detect:{name:'בילוש',men:14,ink:'#6d7883',go:9.75,foot:3},
 cannon:{name:'מכת״זית',men:5,ink:'#3f5f86',go:11,foot:0,car:'cannon',lamps:1,holds:.4},
 sapper:{name:'חבלה',men:3,ink:'#a8793b',go:16,foot:1,car:'patrol',lamps:1},
 medic:{name:'מד״א',men:6,ink:'#d9523f',go:17,foot:2,car:'rescue',lamps:1},
 fire:{name:'כיבוי',men:7,ink:'#d8622b',go:15,foot:2,car:'engine',lamps:1},
 tow:{name:'נתיבי איילון',men:5,ink:'#d98a22',go:14,foot:2,car:'truck'},
 moto:{name:'אופנוענים',men:4,ink:'#2b63b8',go:24,foot:2,car:'moto',lamps:1,holds:.35},
 medbike:{name:'אופנוע מד״א',men:2,ink:'#e2683c',go:25,foot:2,car:'moto',lamps:1},
 volunteer:{name:'מתנדבים',men:12,ink:'#9aa82c',go:8.6,foot:4,holds:.3},
 docu:{name:'תיעוד',men:3,ink:'#5d6f9c',go:9.75,foot:2},
 transport:{name:'ניידת עצורים',men:4,ink:'#3c4f7a',go:14,foot:2,car:'transport',lamps:1}
};
// call sign, kind, the post it opens the evening at
const units=[['ברק 1','yasam',10],['ברק 2','yasam',11],['ברק 3','yasam',2],['ברק 4','yasam',2],['סלע 1','magav',11],['סלע 2','magav',12],['סלע 3','magav',2],['סיור 1','patrol',10],['סיור 2','patrol',8],['סיור 3','patrol',16],['סיור 4','patrol',15],
 ['תנועה 1','traffic',16],['תנועה 2','traffic',17],['פרשים','horse',7],['הידברות','talk',10],['בילוש','detect',7],['מכת״זית','cannon',2],['חבלה','sapper',2],['מד״א 1','medic',7],['מד״א 2','medic',15],['כיבוי','fire',15],['נתיבי איילון','tow',4],
 // of another city: they come only when the district sends them
 ['ברק 5','yasam',8],['סלע 4','magav',8],
 // the fast, the many and the special: two pairs on motorcycles, a medic on one, volunteers in yellow, those who film, the van for detainees
 ['אופנוענים 1','moto',2],['אופנוענים 2','moto',15],['אופנוע מד״א','medbike',10],['מתנדבים 1','volunteer',8],['מתנדבים 2','volunteer',17],['תיעוד','docu',2],['ניידת עצורים','transport',2],['ברק 6','yasam',12],['סלע 5','magav',14]];
const EXTRA=[22,23];
// to a place and at a place, the way it is said
const toName=n=>n[0]==='ה'?'ל'+n.slice(1):n.startsWith('מול')?'אל '+n:'ל'+n,inName=n=>n[0]==='ה'?'ב'+n.slice(1):n.startsWith('מול')?n:'ב'+n;
const kindOf=i=>units[i][1],KIND=i=>KINDS[units[i][1]];
// six sectors, each with an officer who runs it and only calls when he cannot manage alone
const sectors=[
 {name:'הצומת',boss:'גזרת הצומת',at:3,posts:[3,10,7,20]},
 {name:'קפלן',boss:'גזרת קפלן',at:1,posts:[1,2,8]},
 {name:'בגין',boss:'גזרת בגין',at:9,posts:[9,16]},
 {name:'איילון דרום',boss:'גזרת איילון דרום',at:4,posts:[4,11,13]},
 {name:'איילון צפון',boss:'גזרת איילון צפון',at:5,posts:[5,12,14]},
 {name:'השלום',boss:'גזרת השלום',at:8,posts:[6,15,17,18,19]}];
const postOf=i=>7+i,sectorOf=post=>sectors.findIndex(s=>s.posts.includes(post)),sectorPost=s=>postOf(sectors[s].at);
// what the opening order changes: [team, post]
const openings=[
 ['דגש על הירידות לאיילון','ברק 3 וסלע 3 לירידות. עתודה אחת אצלך.',[[2,12],[6,11]]],
 ['דגש על הצומת והבמה','ברק 3 וסלע 3 לצומת. איילון רחוק מהם.',[[2,10],[6,10]]],
 ['עתודה גדולה בחפ״ק','שלושה צוותים אצלך, מוכנים לכל גזרה.',[]]];
const newForce=()=>units.map((u,i)=>({at:u[2],home:u[2],go:null,job:null,busy:-99,...(EXTRA.includes(i)?{away:true}:null)}));
const waysOf=(a,b)=>a===b?[levelsNav[a],levelsNav[a]]:routeBank[a+','+b]||[levelsNav[a],levelsNav[b]];
const tail=(path,d)=>{const q=along(path,d);let i=0,s=0;while(i<path.length-1&&s+gap(path[i],path[i+1])<=d+.001)s+=gap(path[i],path[++i]);return [q.slice(0,3),...path.slice(i+1)]};
const goneBy=T=>Math.max(0,Math.min(T.go.len,(game.t-T.go.t0-.9)*T.go.v));
// from wherever the team is now: a team on its way goes on through the next post, or turns back, whichever is shorter
function wayTo(i,to){
 const T=game.force[i];if(T.follow||T.spot){const o=T.follow?[x,y,z-1.675]:T.spot.c[0];if(o){const w=waysOf(T.at,to);return [o.slice(),...(w.length>1&&lengthOf(w)>.5?w.slice(1):w.slice(-1))]}}if(!T.go)return waysOf(T.at,to);
 const g=T.go,d=goneBy(T),on=[...tail(g.path,d),...waysOf(g.to,to).slice(1)];if(g.from===null)return on;
 const back=[...tail(g.path.slice().reverse(),g.len-d),...waysOf(g.from,to).slice(1)];return lengthOf(back)<lengthOf(on)?back:on
}
const speedOf=i=>KIND(i).go/(kindOf(i)==='medic'?game.medic||1:1),eta=(i,to)=>.9+lengthOf(wayTo(i,to))/speedOf(i);
function sendTeam(i,to,job=null){
 const T=game.force[i],own=!!(T.follow||T.spot),path=wayTo(i,to),len=lengthOf(path);T.job=job;T.follow=0;T.spot=null;
 if(len<.5){T.go=null;T.at=to;return .1}
 T.go={from:T.go||own?null:T.at,to,path,len,t0:game.t,v:speedOf(i)};if(KIND(i).lamps&&job){const p=along(path,0);siren(p[0],p[1])}
 return .9+len/T.go.v
}
const isFree=i=>{const T=game.force[i];return !T.job&&T.busy<=game.t&&!T.away};
// a new post for good: the team goes there and comes back there after every call
function deploy(i,s,quiet){
 const T=game.force[i],to=sectorPost(s);if(!isFree(i))return false;T.home=to;sendTeam(i,to);if(!quiet)tx10('קודקוד',units[i][0]+', לעבור לגזרת '+sectors[s].name+'.');return true
}
function recall(i){const T=game.force[i];if(!isFree(i))return false;T.home=2;sendTeam(i,2);tx10('קודקוד',units[i][0]+', לחזור לחפ״ק. אתם עתודה.');return true}
// where a team is: place, height, heading, metres covered, whether it moves
function unitPose(i){
 const T=game?.force?.[i];if(!T){const n=levelsNav[units[i][2]];return [n[0],n[1],n[2],0,0,0]}
 if(T.follow)return [x-1.5*Math.sin(yaw),y-1.5*Math.cos(yaw),z-1.675,Math.PI/2-yaw,0,0];if(T.spot&&!T.go&&T.spot.c[0])return [...T.spot.c[0],T.spot.t,0,0];
 if(T.go){const d=goneBy(T);return [...along(T.go.path,d),d,d>.02&&d<T.go.len?1:0]}
 const n=levelsNav[T.at],p=points[T.at-7];return [n[0],n[1],n[2],p?Math.atan2(Math.cos(p.d),Math.sin(p.d)):-1.2,0,0]
}
function updateTeams(){
 game.force.forEach((T,i)=>{
  if(T.go&&game.t>=T.go.t0+.9+T.go.len/T.go.v){T.at=T.go.to;T.go=null}
  if(!T.job&&!T.go&&!T.follow&&!T.away&&T.busy<=game.t&&T.at!==T.home)sendTeam(i,T.home)
 });
 for(const e of game.open)for(const q of e.crew)if(!q.landed&&game.t>=q.at){q.landed=true;if(!e.crew.some(o=>o!==q&&o.landed)&&!e.own)tx10(units[q.n][0],'הגענו '+toName(points[cases[e.id].at].name)+'. מתחילים לעבוד.','on'+e.id,0,true)}
}
// how many officers a sector has on the ground right now
const strength=s=>units.reduce((n,u,i)=>{const T=game.force[i];return n+(!T.away&&sectorOf(T.go?-1:T.at)===s?KIND(i).men:0)},0);
const reserve=()=>units.map((u,i)=>i).filter(i=>isFree(i)&&game.force[i].home===2&&KIND(i).holds);
// tension of the sectors: the hour, open calls, how many officers stand there, and what happened next door
const HEAT=[[.14,.30,.40,.26,.10],[.10,.22,.22,.16,.12],[.14,.20,.22,.24,.08],[.05,.16,.56,.70,.30],[.05,.12,.48,.62,.24],[.06,.12,.36,.58,.34]];
function heatStep(dt){
 const g=game,k=stageAt(g.t);g.heat??=sectors.map((_,s)=>HEAT[s][0]);
 sectors.forEach((_,s)=>{const calls=g.open.filter(e=>sectorOf(postOf(cases[e.id].at))===s),teams=units.filter((u,i)=>KINDS[u[1]].holds&&!g.force[i].go&&!g.force[i].away&&sectorOf(g.force[i].at)===s).length,here=!ride&&sectorOf(nearNav())===s;
  const want=HEAT[s][k]+.5*((g.mood??.2)-.2)+calls.reduce((n,e)=>n+(e.crew.length?.10:.22),0)-.07*Math.min(4,teams)+(s<2&&k<2?.05*Math.max(0,teams-4):0)-(watched(s)==='heli'&&game.heli?.lamp?.07:0)-(here?.04:0)+((g.posture||0)<0?((g.mood??.2)<.45?-.05:.07):(g.posture||0)>0?((g.mood??.2)<.45?.03:-.06):0);
  g.heat[s]+=(clamp(want,.03,1)-g.heat[s])*Math.min(1,dt*.055)})
}
const heatWord=h=>h<.34?['שקט','#4fc3b0']:h<.6?['דרוך','#f3a93b']:['לחץ','#ef6a5a'];
