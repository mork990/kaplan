// Field glasses, and the people you look for with them. A detective describes somebody, you find him in the crowd and point him out;
// whoever is taken aside quietly does not throw the first flare.
let scope11=false,scopeAt=0,skipSeed=-9;
const LENS11=.29,scopeEl=$('scope'),seekEl=$('seek');
function scope(on){
 if(on&&(!nowGame()||!game.brief||tablet.up||ride||stagedAt||handset.open||idx===4))return;if(on===scope11)return;scope11=on;scopeAt=performance.now();document.body.classList.toggle('scope',on);if(on){cutScope();hideSay();travel=null;mx=my=0;tablet.learn('zoom')}seek();dirty=true
}
// the two round holes you look through; whatever is touched outside them puts the glasses down
const holes=()=>{const R=Math.min(.485*innerHeight,.37*innerWidth);return [R,.74*R]};
function offScope(a,b){const [R,d]=holes(),u=a-innerWidth/2,v=b-innerHeight/2;return Math.hypot(u-d,v)>R&&Math.hypot(u+d,v)>R}
function cutScope(){const [R,d]=holes(),g=s=>`radial-gradient(circle at calc(50% ${s} ${d}px) 50%,#0000 ${R*.94}px,#000a ${R*.975}px,#000 ${R}px)`,m=g('-')+','+g('+');scopeEl.style.webkitMaskImage=scopeEl.style.maskImage=m}
const TELLS=[['חולצה כתומה',[184,92,38]],['חולצה ורודה',[190,104,140]],['חולצה ירוקה בהירה',[116,152,88]],['חולצת טורקיז',[52,134,138]]];
// when a search begins, and which call it takes the sting out of
const HUNTS=[[26,'arrest'],[62,'breach_s'],[112,'stones'],[134,'bridge'],[166,'car_mob']];
const HUNT_FOR=36;
// what you are looking for, written under the picture as long as you look
function seek(){const H=nowGame()&&game.hunt,on=scope11&&H&&H.got===undefined;seekEl.classList.toggle('on',!!on);if(on)seekEl.textContent='מחפשים: '+H.tell[0]+' ואבוקה ביד, '+whereIs(H.a,H.b)}
// a place among the people that can be seen from where you stand; if there is no crowd near, somewhere in front of the stage
function huntPlace(seed){
 const t=game.t,l=mass?mass.list.filter(m=>!m.area&&t>m.from+2&&t+HUNT_FOR<m.to&&m.held===0&&!fixtures(m.a,m.b)):[];if(!l.length)return null;
 const near=l.map(m=>[Math.abs(Math.hypot(m.a-x,m.b-y)-22),m]).filter(q=>q[0]<9),from=near.length>6?near.map(q=>q[1]):l.filter(m=>Math.hypot(m.a-MASS_STAGE[0],m.b-MASS_STAGE[1])<26);
 // of those, one whom nobody stands in front of, or as few as possible
 const some=(from.length?from:l).slice(0,160),here=mass.list.filter(m=>!m.area&&t>m.from&&t<m.to),hid=m=>{const u=m.a-x,v=m.b-y,d=Math.hypot(u,v);for(let s=1.5;s<d-1;s+=.9){const a=x+u*s/d,b=y+v*s/d;if(fixtures(a,b)||carAt(a,b)||thingsInfo.cars.some(q=>Math.hypot(q[0]-a,q[1]-b)<2))return 99}let n=crowd.between(x,y,m.a,m.b);for(const q of here){const a=q.a-x,b=q.b-y,s=(a*u+b*v)/d;if(s>10&&s<d-.4&&Math.abs(a*v-b*u)/d<.36)n+=q.held===1?.6:1}return n},rank=some.map(m=>[hid(m),m]).sort((p,q)=>p[0]-q[0]),best=rank.filter(q=>q[0]<=rank[0][0]+.7);
 return best[Math.floor(seed*997)%best.length][1]
}
const whereIs=(a,b)=>{const [d,i]=points.map((p,i)=>[Math.hypot(p.u-a,p.v-b),i]).sort((p,q)=>p[0]-q[0])[0];return Math.hypot(a-MASS_STAGE[0],b-MASS_STAGE[1])<24?'מול הבמה':d<30?(points[i].name.startsWith('מול')?'':'ליד ')+points[i].name:'בצומת'};
function huntStep(){
 const g=game,H=g.hunt;if(scope11||seekEl.classList.contains('on'))seek();
 if(!H){const n=g.hunts||0,h=HUNTS[n];if(!h||g.t<h[0])return;const due=g.queue.find(q=>q[1]===h[1]);if(!due||g.t>due[0]-13){g.hunts=n+1;return}if(g.ask||!isFree(15)||g.open.some(e=>!e.own&&lacking(e).length))return;
  const m=huntPlace((g.seed*13+n*37)%89/89);if(!m)return;const tell=TELLS[(g.seed+n)%TELLS.length];g.hunts=n+1;
  g.hunt={id:h[1],m:m.seed,a:m.a,b:m.b,z:m.z,yaw:m.yaw,tell,end:Math.min(g.t+HUNT_FOR,due[0]-1),seed:4+((g.seed*7+n*11)%40)};
  tx10('בילוש','קודקוד מבילוש. גבר עם '+tell[0]+' הדליק אבוקה, '+whereIs(m.a,m.b)+'. אין לנו קשר עין. תסתכל במשקפת.','hunt'+n,1);tablet.update(true);setTimeout(()=>!tablet.up&&tablet.hint('zoom'),5200);return}
 if(H.got!==undefined){if(clock-H.got>24)g.hunt=null;return}
 if(g.t>H.end){g.hunt=null;scope(false);lift(g,H.id,-2,-3);tx10('בילוש','קודקוד מבילוש. איבדנו אותו בתוך הקהל. ממשיכים לחפש.','lost'+g.hunts)}
}
// you point somebody out
function markBody(p){
 const g=game,H=g?.hunt;if(!H||H.got!==undefined)return false;const right=Math.hypot(p.x-H.a,p.y-H.b)<.9&&p.seed===H.seed;
 if(!right){if(!scope11)return false;H.end-=2;if(!H.no||clock-H.no>5){H.no=clock;hurt(g,0,.6,0);tx10('בילוש','שלילי, קודקוד. זה לא הוא. '+H.tell[0]+', אבוקה ביד.','no'+Math.floor(g.t),1)}return true}
 H.got=clock;g.spotted=(g.spotted||0)+1;g.help++;signal(1);try{navigator.vibrate?.([18,40,18])}catch{}
 tx10('קודקוד','בילוש מקודקוד. רואה אותו, '+whereIs(H.a,H.b)+'. '+H.tell[0]+'.','mark'+g.hunts);tx10('בילוש',['קיבלתי, רואים. ניגשים אליו בשקט.','מעולה. עליו, שניים משלנו.','יש קשר עין. לוקחים אותו הצידה.'][g.hunts%3],'take'+g.hunts,1);
 setTimeout(()=>{if(!nowGame()||game!==g)return;g.toll.held++;calm(-.03);const gone=H.id!=='breach_s'&&H.id!=='bridge'?g.queue.findIndex(q=>q[1]===H.id):-1;
  if(gone>=0){g.queue.splice(gone,1);g.quiet=(g.quiet||0)+1}else lift(g,H.id,6,7);
  tx10('בילוש','הוא אצלנו, קודקוד. שתי אבוקות ובקבוק בתיק. אף אחד מסביב לא שם לב.','held'+g.hunts);note(gone>=0?'נתפס בשקט. אירוע אחד פחות הלילה':'נתפס בשקט. הקבוצה שלו תתחיל עם פחות אנשים',4200);cache();scope(false)},9000);
 cache();return true
}
// the man himself, and the two who come for him
function castHunt(){
 const H=nowGame()&&game.hunt;skipSeed=-9;if(!H||castMode!==1)return;skipSeed=H.m;const t=H.got===undefined?-1:clock-H.got,gone=t>13,to=[-44,-4],d=Math.hypot(to[0]-H.a,to[1]-H.b),walk=gone?(t-13)*1.35:0,k=Math.min(1,walk/d);if(walk>24)return;
 const dx=(to[0]-H.a)/d,dy=(to[1]-H.b)/d,a=H.a+dx*walk,b=H.b+dy*walk,f=floorAt(a,b,H.z),h=Number.isFinite(f)?f:H.z,along=Math.atan2(dy,dx),calm_=t>7;pushers.push([a,b]);
 crowd.add(crowd.men[(H.seed*5+3)%crowd.men.length],a,b,h,gone?along:H.yaw,gone?'walk':t>6?'hips':t>2.5?'idle2':huntBurn(H)>.05?'flag':['idle2','listen'][Math.floor(clock/6)%2],gone?walk:clock+3,H.seed,t<2.5?(huntBurn(H)>.05?6:5):0,0,H.tell[1]);
 if(t<0)return;for(const s of [0,1]){const r=(s?1:-1)*(gone?.62:.72),sx=-Math.sin(along)*r,sy=Math.cos(along)*r,u=Math.max(0,1-t/6.2)*8.5,A=a+sx-dx*0+dx*u*(s?.7:1)-dy*u*(s?.7:-.5),B=b+sy+dy*u+dx*u*(s?.7:-.5),q=floorAt(A,B,h),go=u>.02||gone;pushers.push([A,B]);
  crowd.add(crowd.men[(s*7+11)%crowd.men.length],A,B,Number.isFinite(q)?q:h,go?(gone?along:Math.atan2(b-B,a-A)):Math.atan2(b-B,a-A),go?'walk':s?'talk':'listen',go?(gone?walk:-u*1.2)+s:clock+s*4,233+s*9,0,0,PLAIN)}
}
