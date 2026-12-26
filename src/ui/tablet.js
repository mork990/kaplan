// What runs on the tablet, how it is raised and lowered, and how touch works without buttons on the glass.
const mapPhoto="data:image/webp;base64,@@b64:assets/gear/map.webp@@";
const MAP={x0:-230,y1:270,k:3,w:1980,h:1980},cityCams=[[0,'קפלן · חפ״ק'],[2,'בגין · צומת'],[7,'רחבת הקריה'],[10,'גשר השלום'],[12,'איילון דרום'],[13,'איילון צפון']];
const tablet=(()=>{
 const el=$('tab'),main=$('tabMain'),card=$('card'),cvs=$('tmap'),mc=cvs.getContext('2d');let app='pMap',map=null,inv=null,W=680,H=425,auto=false,up=false,last=0,feedAt=0,sel=null,cam={city:0},flat={lift:0,k:0};
 const view={u:-10,v:-4,z:1.15,own:0},T={get up(){return up},get app(){return app}};
 // rain on the glass: drops that gather while it rains, and are wiped off when the tablet is lifted again
 let glass=null,dropsAt=0;T.wet=k=>{if(!glass){if(!k)return;glass=document.createElement('canvas');glass.id='rainGlass';glass.width=720;glass.height=450;el.appendChild(glass)}const now=performance.now();glass.hidden=!k&&now-dropsAt>9000;if(!k||!up||now-dropsAt<90)return;dropsAt=now;const c=glass.getContext('2d'),R=Math.random;
  for(let i=0;i<1+k*2;i++){const a=R()*720,b=R()*450,r=1.6+R()*R()*6;c.clearRect(a-r-1,b-r-1,r*2+2,r*2+2);const g=c.createRadialGradient(a-r*.3,b-r*.4,r*.1,a,b,r);g.addColorStop(0,'rgba(255,255,255,.34)');g.addColorStop(.35,'rgba(190,210,230,.10)');g.addColorStop(.8,'rgba(0,0,0,.22)');g.addColorStop(1,'rgba(230,240,255,.20)');c.fillStyle=g;c.beginPath();c.ellipse(a,b,r*(.8+.3*R()),r,0,0,7);c.fill();if(r>6.4){for(let j=0;j<60;j+=3){c.clearRect(a-r*.6,b+j,r*1.2,4)}c.fillStyle='rgba(210,225,240,.16)';c.beginPath();c.ellipse(a,b+62,r*.7,r,0,0,7);c.fill()}}};
 img(mapPhoto).then(pic=>{map=document.createElement('canvas');map.width=MAP.w;map.height=MAP.h;const c=map.getContext('2d');c.drawImage(pic,0,0);c.globalCompositeOperation='saturation';c.fillStyle='#000';c.globalAlpha=.45;c.fillRect(0,0,MAP.w,MAP.h);c.globalCompositeOperation='multiply';c.globalAlpha=1;c.fillStyle='#a3b0c6';c.fillRect(0,0,MAP.w,MAP.h);
  const h=$('homeMap').getContext('2d');h.drawImage(map,412,480,900,563,0,0,800,500)});
 // ---- laying the page on the glass
 function lay(){
  const s=gear?.state.quad?gear.state:board(),tall=s.portrait;if((W<H)!==tall){W=tall?425:680;H=tall?680:425;el.classList.toggle('tall',tall);sized()}
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=s.quad,dx1=x1-x2,dx2=x3-x2,dy1=y1-y2,dy2=y3-y2,sx=x0-x1+x2-x3,sy=y0-y1+y2-y3,q=dx1*dy2-dx2*dy1,g=(sx*dy2-dx2*sy)/q,h=(dx1*sy-sx*dy1)/q,a=x1-x0+g*x1,b=x3-x0+h*x3,d=y1-y0+g*y1,e=y3-y0+h*y3;
  const m=[a/W,b/H,x0,d/W,e/H,y0,g/W,h/H,1];inv=invert(m);el.style.transform=`matrix3d(${m[0]},${m[3]},0,${m[6]},${m[1]},${m[4]},0,${m[7]},0,0,1,0,${m[2]},${m[5]},0,1)`;
  el.style.setProperty('--gx',(30+(yaw*38%60+60)%60)+'%');el.style.setProperty('--gy',(-20-pitch*90)+'%');const k=s.k;{const l=k<(T.up?.12:.45);el.classList.toggle('low',l);if(l)low()}
 }
 // without the 3D hands (old phones) the page is simply a board that slides in
 function board(){
  flat.lift+=((up?1:0)-flat.lift)*.2;const w=innerWidth,h=innerHeight,t=w/h<.85,r=t?.625:1.6,bw=Math.min(w*.94,h*.92*r),bh=bw/r,X=(w-bw)/2,Y=(h-bh)/2+(1-flat.lift)*(h-(h-bh)/2-h*.13);
  flat.k=flat.lift;flat.portrait=t;flat.quad=[[X,Y],[X+bw,Y],[X+bw,Y+bh],[X,Y+bh]];return flat}
 function invert(m){const [a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,D=a*A+b*B+c*C;return [A/D,(c*h-b*i)/D,(b*f-c*e)/D,B/D,(a*i-c*g)/D,(c*d-a*f)/D,C/D,(b*g-a*h)/D,(a*e-b*d)/D]}
 const local=(px,py)=>{const m=inv,w=m[6]*px+m[7]*py+m[8];return [(m[0]*px+m[1]*py+m[2])/w,(m[3]*px+m[4]*py+m[5])/w]};
 function set(v){up=v;if(gear){gear.state.up=v;if(v)gear.state.led=0}el.classList.toggle('up',v);document.body.classList.toggle('tabup',v);reset();dirty=true}
 function raise(page){if(!up){centre();learn('raise')}if(page)open(page);else if(!up&&nowGame()&&(game.ask||game.open.some(e=>!chosen(e))))open('pMap');set(true);update(true)}
 function lower(){if(mode==='home'||mode==='result')return;auto=false;for(const d of main.querySelectorAll('.dlg[open]'))d.close();if(!up)return;set(false);autoClock=performance.now();if(!seen.walk)setTimeout(()=>!up&&hint('walk'),900)}
 function boot(on){auto=false;for(const d of main.querySelectorAll('.dlg[open]'))d.close();el.classList.toggle('boot',on);if(on){set(true);if(gear&&!gear.state.quad)gear.state.lift=1}else{open('pMap');set(false);setTimeout(()=>!up&&hint('raise'),1200)}}
 // two short lessons, each shown until it is done once
 const seen=read('hints11',{}),lessons={raise:'געת בטאבלט כדי להרים אותו',send:'גזרה מבקשת כוח. אשר מכאן, או בדוק קודם בטאבלט',walk:'אגודל שמאל הולך · אגודל ימין מסתכל',radio:'געת במכשיר הקשר שבצד ימין. אפשר לבחור משפט, או להחזיק את הכפתור האדום ולדבר',team:'געת בשוטר כדי לתת לצוות שלו הוראה',zoom:'געת במשקפת שבצד שמאל, ואז געת באדם כדי לסמן אותו'};
 // twice in an evening is enough: whoever did not need it will not need it the third time
 const told={};
 function hint(k){if(!seen[k]&&!atTable()&&(told[k]=(told[k]||0)+1)<3)note(k==='walk'&&opt.padRight&&!computer?'אגודל ימין הולך · אגודל שמאל מסתכל':lessons[k],5200)}
 function learn(k){if(!seen[k]){seen[k]=1;write('hints11',seen)}}
 // lowered, the screen is a compass to the active call
 const lowEl=$('tabLow'),[lowArrow,lowTop,lowText]=lowEl.children;
 // the arrow follows the way there, round the tables and the van, not the straight line
 let way=null;function bearing(to){const d=Math.hypot(to.u-x,to.v-y);if(d>45||d<2.5||!nowGame())return Math.atan2(to.u-x,to.v-y);const now=performance.now();if(!way||way.u!==to.u||way.v!==to.v||now-way.at>900&&Math.hypot(x-way.x,y-way.y)>.7){way={u:to.u,v:to.v,x,y,at:now,path:null};try{const h=floorAt(to.u,to.v,to.w??grade(to.u,to.v));if(Number.isFinite(h))way.path=route(myPos(),[to.u,to.v,h])}catch{}}
  if(!way.path)return Math.atan2(to.u-x,to.v-y);const q=along(way.path,Math.hypot(x-way.x,y-way.y)+2.4);return Math.hypot(q[0]-x,q[1]-y)<.5?Math.atan2(to.u-x,to.v-y):Math.atan2(q[0]-x,q[1]-y)}
 function low(){
  const g=nowGame()?game:null,a=g&&active();let to=null,top='',text='';
  if(g?.ask){top=askOf(g.ask.id).from.split(' · ')[0];text='מחכים לתשובה שלך'}
  else if(g&&atTable()){top=g.after?'תחקיר':'תדריך';const d=Math.hypot(TABLE[0]-x,TABLE[1]-y);if(d>3.5){to={u:TABLE[0],v:TABLE[1]};text='מחכים לך ליד המפה'}else text=tableNow()?.who.split(' · ')[0]||''}
  else if(a){to=eventPos(a);top=Math.round(Math.hypot(to.u-x,to.v-y))+' מ׳';text=lacking(a).length?'מבקשים כוח · '+cases[a.id].title:cases[a.id].title;if(scenes[a.id]&&!a.talked&&dist(a)<6){to=null;top='אתה בזירה';text='לדבר עם '+scenes[a.id].open[1]}}
  else if(g&&g.t<10&&g.prep===undefined){to={u:-47.51,v:6.47};top=Math.round(Math.hypot(to.u-x,to.v-y))+' מ׳';text='מיכל, מהמארגנים'}
  else{top=game?minutes(game.t):'20:30';text=g?'הגזרות מנהלות לבד':proof?'תרחיש בדיוני':'סיור'}
  lowArrow.style.display=to?'':'none';lowEl.classList.toggle('plain',!to);if(to)lowArrow.style.transform=`rotate(${bearing(to)-yaw}rad)`;lowEl.classList.toggle('calm',!!a&&chosen(a));if(lowTop.textContent!==top)lowTop.textContent=top;if(lowText.textContent!==text)lowText.textContent=text
 }
 function open(p){auto=false;app=p;for(const q of main.querySelectorAll('.page'))q.hidden=q.id!==p;for(const b of $('tabDock').children)b.classList.toggle('on',b.dataset.app===p);if(p==='pSet')settings();if(p==='pCams')cams();if(p==='pMap')sized();update(true)}
 // a call that is off the visible map brings the map to it
 function aim(id){focus=id;sel=null;const e=game?.open.find(q=>q.id===id);if(!e)return;const p=eventPos(e),[a,b]=toMap(p.u,p.v),w=cvs.clientWidth,h=cvs.clientHeight;if(a<(W>H?300:30)||a>w-40||b<(W>H?30:h*.42)||b>h-100)centre()}
 window.tabletOpened=d=>{if(!up){auto=true;raise()}el.classList.toggle('boot',d.id==='result'||mode==='home')};
 window.tabletClosed=d=>{el.classList.toggle('boot',mode==='home');if(auto&&!document.querySelector('.dlg[open]'))lower();else update(true)};
 for(const b of $('tabDock').children)b.onclick=()=>{for(const d of main.querySelectorAll('.dlg[open]'))d.close();open(b.dataset.app)};
 // ---- map
 function sized(){const w=cvs.clientWidth||728,h=cvs.clientHeight||468;cvs.width=Math.round(w*1.6);cvs.height=Math.round(h*1.6)}
 // the middle of what the card leaves free
 const mid=()=>W>H?[(cvs.clientWidth+280)/2,(cvs.clientHeight-70)/2]:[cvs.clientWidth/2,cvs.clientHeight*.62],toMap=(u,v)=>{const [a,b]=mid(),k=2*view.z;return [a+(u-view.u)*k,b-(v-view.v)*k]};
 function tag(t,a,b,ink,bg,bold=true){mc.font=(bold?'700 ':'500 ')+'13px Heebo,Arial';const w=mc.measureText(t).width+12;mc.fillStyle=bg;mc.beginPath();mc.roundRect(a-w/2,b-10,w,20,6);mc.fill();mc.fillStyle=ink;mc.fillText(t,a,b+.5)}
 function paint(){
  if(!map)return;const w=cvs.clientWidth,h=cvs.clientHeight,s=2*view.z;mc.setTransform(cvs.width/w,0,0,cvs.height/h,0,0);mc.fillStyle='#1a2029';mc.fillRect(0,0,w,h);mc.textAlign='center';mc.textBaseline='middle';mc.direction='rtl';
  const [ox,oy]=toMap(MAP.x0,MAP.y1);mc.imageSmoothingQuality='high';mc.drawImage(map,ox,oy,MAP.w*s/MAP.k,MAP.h*s/MAP.k);
  // where people are, one dot for each two of them: the junction, those who walk, those who sit on the road
  if(nowGame()&&mass&&opt.gather){const t=game.t,dot=Math.max(1.8,.5*s),shy=thinned();mc.fillStyle='#ffd9a2';mc.globalAlpha=.78;const put=(u,v)=>{const [a,b]=toMap(u,v);if(a>-3&&b>-3&&a<w+3&&b<h+3)mc.fillRect(a-dot/2,b-dot/2,dot,dot)};
   mass.list.forEach((p,i)=>{if(i&1)return;if(p.area){const W=mobWindow(p.area);if(!W||t<W[0]+p.from+3||W[1]<1e8&&t>W[1]+9)return;const v=W[2];if(v&&outOf(p.seed,v)>=1)return;const q=v&&(v.back||v.out>.04)?crowdSpot(p,v):[p.a,p.b];put(q[0],q[1])}else if(t>p.from+4&&t<p.to&&(p.seed*.4142)%1>=shy)put(p.a,p.b)});
   let n=0;flow?.each((f,p,q)=>{if(n++&1)put(q[0],q[1])});mc.globalAlpha=1}
  if(nowGame())for(const [i,q] of sectors.entries()){const h=game.heat?.[i]??.2,[word,ink]=heatWord(h);for(const n of q.posts){const l=levelsNav[n],[a,b]=toMap(l[0],l[1]),r=26*s,g=mc.createRadialGradient(a,b,0,a,b,r);g.addColorStop(0,ink+(h<.34?'38':'60'));g.addColorStop(1,ink+'00');mc.fillStyle=g;mc.fillRect(a-r,b-r,2*r,2*r)}
   const p=levelsNav[q.at+7],[a,b]=toMap(p[0],p[1]);if(view.z<1.25)tag(q.name+' · '+word,a,b-26,'#fff','#0b0f14c8')}
  if(!game||view.z>=1.25)for(const p of points){const [a,b]=toMap(p.u,p.v);if(a>-60&&b>-20&&a<w+60&&b<h+20)tag(p.name,a,b+(game?-26:0),'#cfd8df','#0b0f14a8',false)}
  if(travel){mc.strokeStyle='#ffffff';mc.setLineDash([3,6]);mc.lineWidth=2.5;mc.beginPath();travel.path.forEach((p,i)=>mc[i?'lineTo':'moveTo'](...toMap(p[0],p[1])));mc.stroke();mc.setLineDash([])}
  if(nowGame()){
   game.force.forEach((T,i)=>{if(!T.go)return;mc.strokeStyle=KIND(i).ink+(T.job?'e0':'70');mc.lineWidth=T.job?3:2;mc.beginPath();const d=goneBy(T);tail(T.go.path,d).forEach((p,i)=>mc[i?'lineTo':'moveTo'](...toMap(p[0],p[1])));mc.stroke()});
   for(const e of game.open){const p=eventPos(e),[a,b]=toMap(p.u,p.v),on=active()===e,left=clamp((e.end-game.t)/e.span),full=chosen(e),pulse=(performance.now()/1100)%1;if(!full){mc.strokeStyle=`rgba(239,106,90,${.8*(1-pulse)})`;mc.lineWidth=2;mc.beginPath();mc.arc(a,b,14+16*pulse,0,7);mc.stroke()}mc.fillStyle=full?'#4fc3b0':'#f3a93b';mc.beginPath();mc.arc(a,b,on?14:11,0,7);mc.fill();mc.strokeStyle=left<.2?'#ef6a5a':'#fff';mc.lineWidth=3;mc.beginPath();mc.arc(a,b,on?14:11,-1.571,-1.571+6.283*left);mc.stroke();mc.fillStyle='#14100a';mc.font='800 16px Arial';mc.fillText(full?'✓':'!',a,b+1)}
   // every team has its place; those that stand together are laid out in a row under the post
   const heap=new Map;units.forEach((u,i)=>{const p=unitPose(i),T=game.force[i];if(T.away)return;let [a,b]=toMap(p[0],p[1]);if(!T.go){const k=heap.get(T.at)||0;heap.set(T.at,k+1);a+=((k%4)-1.5)*25;b+=24+Math.floor(k/4)*18}else b-=0;badge(i,a,b)});
   // the eyes in the air and what they look at
   for(const [q,to,ink,name] of [[eyes.drone,eyes.aim,'#7fe3ff','רחפן'],[eyes.heli,eyes.look,'#ffe27a','מסוק']]){if(!q||!to||name==='רחפן'&&!droneUp())continue;const [a,b]=toMap(q[0],q[1]),[c,d]=toMap(to[0],to[1]),t=Math.atan2(d-b,c-a),l=Math.hypot(c-a,d-b)+10,o=.24;mc.fillStyle=ink+'2e';mc.beginPath();mc.moveTo(a,b);mc.arc(a,b,l,t-o,t+o);mc.fill();mc.save();mc.translate(a,b);mc.strokeStyle='#0b0f14';mc.fillStyle=ink;mc.lineWidth=1.5;
    if(name==='מסוק'){mc.rotate(-eyes.turn);mc.beginPath();mc.ellipse(0,0,9,4,0,0,7);mc.fill();mc.stroke();mc.fillRect(-19,-1.3,12,2.6);mc.rotate(clock*9);mc.fillRect(-15,-.9,30,1.8)}else{for(const [i,j] of [[1,1],[1,-1],[-1,1],[-1,-1]]){mc.beginPath();mc.arc(i*5,j*5,3.6,0,7);mc.fill();mc.stroke()}mc.fillRect(-3,-3,6,6)}mc.restore();tag(name,a,b-18,'#10151b',ink)}
  }
  const [a,b]=toMap(x,y);mc.save();mc.translate(a,b);mc.rotate(yaw);const g=mc.createRadialGradient(0,0,4,0,0,52);g.addColorStop(0,'#ffffff80');g.addColorStop(1,'#ffffff00');mc.fillStyle=g;mc.beginPath();mc.moveTo(0,0);mc.arc(0,0,52,-1.571-.55,-1.571+.55);mc.fill();mc.restore();mc.fillStyle='#fff';mc.beginPath();mc.arc(a,b,8.5,0,7);mc.fill();mc.fillStyle='#1d6fe0';mc.beginPath();mc.arc(a,b,6,0,7);mc.fill()
 }
 // a team on the map: its colour and two letters
 const SIGN={yasam:'יס',magav:'מג',patrol:'סי',traffic:'תנ',horse:'פר',talk:'הי',detect:'בל',cannon:'מכ',sapper:'חב',medic:'מד',fire:'כב',tow:'גר',moto:'אפ',medbike:'מא',volunteer:'מת',docu:'תע',transport:'נע'};
 function badge(i,a,b){const busy=!!game.force[i].job;mc.fillStyle=KIND(i).ink;mc.strokeStyle=busy?'#ffd9a0':'#ffffffc0';mc.lineWidth=busy?2:1.2;mc.beginPath();mc.roundRect(a-11,b-7.5,22,15,4);mc.fill();mc.stroke();mc.fillStyle='#fff';mc.font='700 10.5px Heebo,Arial';mc.fillText(SIGN[kindOf(i)],a,b+.8)}
 const fingers=new Map();let moved=0,pinch=0;
 cvs.onpointerdown=e=>{cvs.setPointerCapture(e.pointerId);fingers.set(e.pointerId,local(e.clientX,e.clientY));moved=0;pinch=0};
 cvs.onpointermove=e=>{const p=fingers.get(e.pointerId);if(!p)return;const q=local(e.clientX,e.clientY),k=2*view.z;if(fingers.size===1){view.u-=(q[0]-p[0])/k;view.v+=(q[1]-p[1])/k;moved+=Math.hypot(q[0]-p[0],q[1]-p[1])}else{const o=[...fingers.entries()].find(f=>f[0]!==e.pointerId)[1],n=Math.hypot(q[0]-o[0],q[1]-o[1]);if(pinch)view.z=clamp(view.z*n/pinch,.55,5);pinch=n;moved=99}fingers.set(e.pointerId,q);view.u=clamp(view.u,-120,420);view.v=clamp(view.v,-380,262);paint()};
 cvs.onpointerup=cvs.onpointercancel=e=>{const p=fingers.get(e.pointerId);fingers.delete(e.pointerId);if(!p||moved>9||e.type==='pointercancel')return;tapMap(p[0],p[1]-32)};
 cvs.onwheel=e=>{view.z=clamp(view.z*(e.deltaY<0?1.15:.87),.55,5);paint()};
 function hitEvent(a,b,r=30){let best=null,d0=r;for(const e of game?.open||[]){const p=eventPos(e),[u,v]=toMap(p.u,p.v),d=Math.hypot(u-a,v-b);if(d<d0){d0=d;best=e}}return best}
 function tapMap(a,b){
  const e=nowGame()&&hitEvent(a,b);if(e){aim(e.id);update(true);return}
  let near=null,d0=38;for(const p of points){const [u,v]=toMap(p.u,p.v),d=Math.hypot(u-a,v-10-b);if(d<d0){d0=d;near=p}}
  sel=near;update(true)
 }
 // ---- the incident card and the squad strip
 const secs=t=>timeLeft(t)+' שנ׳',list3=n=>n.length>1?n.slice(0,-1).join(', ')+' ו'+n.at(-1):n[0]||'';
 const teamState=i=>{const g=game,T=g.force[i];if(T.away)return {busy:true,text:g.extra?'בדרך מהשרון':'בעיר אחרת'};const e=g.open.find(e=>e.crew.some(q=>q.n===i)),q=e?.crew.find(q=>q.n===i),a=active();
  if(e)return {busy:e!==a,text:q.landed?'בזירה':'בדרך · '+secs(q.at-g.t),mine:e===a};if(T.busy>9000)return {busy:true,text:'בעיר אחרת'};if(T.busy>g.t)return {busy:true,text:'מסיימים · '+secs(T.busy-g.t)};if(!a||!g.brief)return {text:sectors[sectorOf(T.at)]?.name||'עתודה'};
  const t=eta(i,eventPost(a)),need=wanted(a,kindOf(i));return {text:secs(t),can:t<a.end-g.t,best:need,busy:t>=a.end-g.t}};
 // what a call takes, kind by kind: on the ground, on the way, or missing
 const chips=e=>{const {o,left}=slots(e),by=new Map;for(const s of o){const l=by.get(s.k)||[];l.push(s.q);by.set(s.k,l)}return [...by].map(([k,l])=>{const w=l.length,got=l.filter(Boolean),on=got.filter(q=>q.landed).length,swap=got.find(q=>kindOf(q.n)!==k);return `<span class="${on>=w?'in':got.length>=w?'way':'no'}">${KINDS[k].name}${w>1?' '+got.length+'/'+w:''}<small>${on>=w?'בזירה':got.length>=w?secs(Math.max(...got.map(q=>q.at))-game.t):'חסר'}${swap?' · '+units[swap.n][0]:''}</small></span>`}).join('')+(left.length?`<span class="in">+${left.length}<small>תגבור</small></span>`:'')};
 const watchLine=s=>{const w=watched(s);return w==='heli'?'המסוק מעל':w==='drone'?'הרחפן מעל':''};
 let cardKey='',stripKey='',chipKey='';
 function incidents(){
  const g=nowGame()?game:null,q=g?.ask,t=!q&&g&&atTable()?tableNow():null,a=!q&&!t&&!sel&&g?.brief&&active();let h='',plan=null;
  if(!g)h=proof||mode==='tour'?`<h5>${proof?'קפלן, מוצ״ש':'סיור חופשי'}</h5><p>${sel?'':'גרור את המפה, או געת בשם של מקום כדי לעבור אליו.'}</p>`:'';
  if(q){const s=askOf(q.id);h=`<div class="where radioed">${s.from}<span id="askLeft"></span></div><div class="bar"><i id="askBar"></i></div><h5 class="said">${s.line}</h5><div class="card5">${s.say.map((o,i)=>`<button data-ask="${i}">${o[0]}</button>`).join('')}</div>`}
  else if(t)h=`<div class="where radioed">${t.who}<span>${g.after?'':((g.step??0)+1)+' מתוך '+PLAN.length}</span></div><h5 class="said">${t.line}</h5><div class="card5">${t.say.map((o,i)=>`<button data-open="${i}">${o[0]}${g.after?'':`<small>${o[1]}</small>`}</button>`).join('')}${sameAgain()?`<button data-open="${t.say.length}">כמו בפעם הקודמת</button>`:''}</div><div class="go"><button data-do="${g.after?'report':'order'}" class="soft">${g.after?'לדלג לדוח המסכם':'פקודת המבצע'}</button></div>`;
  else if(a){const c=cases[a.id],p=eventPos(a);plan=lacking(a).length?suggest(a):null;const names=plan?.map(q=>units[q[0]][0]),full=plan&&plan.length===lacking(a).length;
   h=(g.open.length>1?'<div class="more">'+g.open.map(e=>`<button data-ev="${e.id}" class="${e===a?'on':''} ${chosen(e)?'ok':''}">${eventPos(e).name}</button>`).join('')+'</div>':'')+`<div class="where"><b>${p.name}</b><span id="cLeft"></span></div><div class="bar"><i id="cBar"></i></div><h5>${c.title}${c.crowd?`<small class="grade g${conduct(a)}">מדרג ${GRADE[conduct(a)]}</small>`:''}</h5>${plan||!c.crowd?`<p>${c.text}</p>`:''}<div class="chips" id="cChips"></div>`
   +(plan?`<div class="go"><button data-do="send" ${names.length?'':'disabled'}>${names.length?(full?'לאשר: ':'לשלוח בינתיים: ')+list3(names):'אין כוח פנוי מתאים'}<small id="cEta"></small></button></div>`:c.crowd?'':`<p id="cWork"></p>`)
   +(c.crowd&&(!plan||a.crew.length)?`<div class="modes ${c.sit?'seven':'six'}">${(c.sit?[0,1,5,6,2,3,4]:[0,1,5,2,3,4]).map(i=>`<button data-mode="${i}" class="${a.mode===i?'on':''} ${a.next?.m===i?'soon':''} ${i===1&&a.warned?'done':''}">${MODES[i].name}</button>`).join('')}</div>${a.next?`<div class="wait"><span id="cWait"></span><button data-do="now">להתקדם עכשיו</button></div>`:a.mode===5&&a.hold?`<div class="wait"><span id="cWait"></span>${a.hold.long?'':'<button data-do="long">חצי שעה</button>'}</div>`:`<p class="hint">${conduct(a)<2&&a.mode<2?'הם מפגינים כחוק. כוח כאן רק יפגע באמון':MODES[a.mode]?.note||''}</p>`}<div class="prep">${CHECKS.map(([k,n,,w])=>`<button data-check="${k}" aria-label="${n}" class="${checked(a,k)?'in':pending(a,k)?'way':''}">${w}</button>`).join('')}</div>`:'')
   +`<div class="go"><button data-do="go" class="soft"></button><button data-do="cam">תמונה</button></div>`}
  else if(g&&!sel)h=g.t<10&&g.prep===undefined?'<h5>הקהל מתאסף</h5><p>הצוותים בדרך לעמדות. מיכל מהמארגנים עומדת ליד היציאה מהחפ״ק, וכדאי לדבר איתה.</p>':'<h5>הגזרות מנהלות לבד</h5><p>אין בקשות פתוחות. זה הזמן לבדוק את העתודה, ולהעביר את הרחפן לגזרה הבאה.</p>';
  if(sel){const s=sel.sector??(g?sectorOf(postOf(points.indexOf(sel))):-1),p=sel.sector===undefined?sel:points[sectors[s].at];
   if(g&&s>=0){const [w,ink]=heatWord(g.heat?.[s]??.2),free=reserve();h=`<div class="where"><b>גזרת ${sectors[s].name}</b><span style="color:${ink}">${w}</span></div><p>${strength(s)} שוטרים בגזרה${watchLine(s)?', '+watchLine(s):''}. ${sel.sector===undefined?p.name+', ':''}${Math.round(Math.hypot(p.u-x,p.v-y))} מטר ממך.<br><b>מי מפקד שם:</b> ${deputyIn(s)?'הסגן שלך':STYLES[STYLE[s]]}${onOwn(s)?', ופועל על דעתו':''}.</p><div class="go"><button data-do="deputy" class="soft ${deputyIn(s)?'on':''}">${deputyIn(s)?'להחזיר את הסגן':g.deputy?'להעביר את הסגן':'לשלוח את הסגן'}</button><button data-do="free" class="soft ${onOwn(s)?'on':''}">${onOwn(s)?'הכול דרכי':'על דעתו'}</button></div><div class="go"><button data-do="drone">רחפן לשם</button>${heliOn()?'<button data-do="heli">מסוק לשם</button>':''}</div><div class="go"><button data-do="boost" class="soft" ${free.length?'':'disabled'}>${free.length?'לתגבר: '+units[free[0]][0]:'אין עתודה'}</button><button data-do="walk" class="soft">לנסוע לשם</button></div><div class="go"><button data-do="nosel" class="soft">חזרה</button></div>`}
   else h=`<h5>${p.name}</h5><p>${Math.round(Math.hypot(p.u-x,p.v-y))} מטר ממך.</p><div class="go"><button data-do="walk">לעבור לשם</button><button data-do="nosel">חזרה</button></div>`}
  const key=h;if(key!==cardKey){cardKey=key;chipKey='';card.innerHTML=h;card.hidden=!h;card.classList.toggle('ask',!!q||!!t)}
  if(q){$('askLeft').textContent=secs(q.until-g.t);$('askBar').style.width=100*clamp((q.until-g.t)/ASK_FOR)+'%'}
  if(a){$('cLeft').textContent=secs(a.end-g.t);const f=clamp((a.end-g.t)/a.span),w=Math.floor(100*a.work/a.need),k=chips(a)+(cases[a.id].crowd&&a.work>0?`<span class="pct">${w}%</span>`:'');$('cBar').style.cssText=`width:${100*f}%;background:${f<.2?'var(--red)':'var(--amber)'}`;if(k!==chipKey){chipKey=k;$('cChips').innerHTML=k}
   if($('cEta'))$('cEta').textContent=plan?.length?'מגיעים בתוך '+secs(Math.max(...plan.map(q=>q[1]))):'שחרר צוות מאירוע אחר, או בחר צוות מלמטה';if($('cWork'))$('cWork').textContent=present(a)[0]>=1?(a.lesson?a.lesson+'. ':'')+'טיפול בזירה: '+w+'%':'הכוח בדרך. '+(a.own?'מפקד הגזרה מנהל.':'');
   if($('cWait'))$('cWait').textContent=a.next?'הוכרז · עוד '+minsOf(a.next.at-g.t)+' דק׳ לצאת':'מכילים. עוד '+minsOf(holdLeft(a))+' דק׳';const d=dist(a),b=card.querySelector('[data-do=go]');if(b){const t=travel?'לעצור':d<4.65?'לחזור לרחוב':d>RIDE_FROM?'באופנוע · '+secs(rideCost(eventPos(a))):'ללכת · '+Math.round(d)+' מ׳';if(b.textContent!==t)b.textContent=t}}
  // the strip: whoever can help this call, the needed ones first; on a quiet minute, the six sectors
  let strip='';if(g&&g.brief){if(a){const l=units.map((u,i)=>[i,teamState(i)]).filter(([i,s])=>!g.force[i].away&&!s.mine&&(s.best||KIND(i).holds||s.can)).map(([i,s])=>[i,s,(s.best?0:200)+(s.busy?400:0)+(KIND(i).holds?0:120)+(isFree(i)?eta(i,eventPost(a)):90)]).sort((p,q)=>p[2]-q[2]).slice(0,W>H?6:6);strip=l.map(([i,s])=>`<button data-team="${i}" class="${s.best?'best':''} ${s.busy?'busy':''}"><b style="background:${KIND(i).ink}"></b>${units[i][0]}<small>${s.text}</small></button>`).join('')}
   else strip=sectors.map((q,i)=>{const [w,ink]=heatWord(g.heat?.[i]??.2);return `<button data-sector="${i}" class="${sel?.sector===i?'best':''}"><b style="background:${ink}"></b>${q.name}<small>${w} · ${strength(i)}</small></button>`}).join('')}
  if(strip!==stripKey&&!drag){stripKey=strip;$('squad').innerHTML=strip;$('squad').hidden=!strip}
 }
 card.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.ask){reply(game.ask?.id,Number(b.dataset.ask));return}if(b.dataset.open){tablePick(Number(b.dataset.open));update(true);return}if(b.dataset.ev){aim(b.dataset.ev);update(true);return}if(b.dataset.mode){setMode(active(),Number(b.dataset.mode));update(true);return}if(b.dataset.check){readyUp(active(),b.dataset.check);update(true);return}
  const d=b.dataset.do,at=()=>sel.sector===undefined?points.indexOf(sel):sectors[sel.sector].at;if(d==='order')orderSheet();if(d==='report'){game.after.done=true;return}if(d==='now'){const a=active();setMode(a,a.next.m,true);update(true)}if(d==='long'){const a=active();if(a.hold&&!a.hold.long){a.hold.until+=10;a.hold.long=1;a.end+=9.4;a.span+=9.4;tx10('קודקוד','קצין הקו מקודקוד. להמשיך להכיל, עד חצי שעה.','long'+a.id)}update(true)}if(d==='deputy'){const s=sel.sector??sectorOf(postOf(points.indexOf(sel)));sendDeputy(deputyIn(s)?-1:s);update(true)}if(d==='free'){const s=sel.sector??sectorOf(postOf(points.indexOf(sel)));setFree(s,!onOwn(s));update(true)}if(d==='nosel'){sel=null;update(true)}if(d==='cam'){const p=cases[active().id].at;if(heliOn()&&game.heli.p===p)cam={eye:'heli'};else if(droneUp()&&(game.drone.p===p||flat2(eyes.drone,airSpot(p))<150)){if(game.drone.p!==p)flyDrone(p);cam={eye:'drone'}}else cam={spot:active().id};open('pCams')}
  if(d==='send'){const a=active(),l=suggest(a).map(q=>q[0]);dispatch(a.id,...l);update(true)}
  if(d==='drone'){if(flyDrone(at())){cam={eye:'drone'};sel=null;open('pCams')}}if(d==='heli'){flyHeli(at());cam={eye:'heli'};sel=null;open('pCams')}
  if(d==='boost'){const s=sel.sector??sectorOf(postOf(points.indexOf(sel))),i=reserve()[0];if(i!==undefined){deploy(i,s);note(units[i][0]+' בדרך לגזרת '+sectors[s].name)}update(true)}
  if(d==='walk'){const p=sel.sector===undefined?sel:points[sectors[sel.sector].at];sel=null;if(nowGame()){if(Math.hypot(p.u-x,p.v-y)>RIDE_FROM){rideTo(p);return}walkTo(destination(p),p.name,'sector')}else{x=p.u;y=p.v;yaw=p.d+3.1416;z=eyeLevel(x,y)}lower()}
  if(d==='go'){const a=active();if(travel){stopWalk('עצרת');update(true)}else if(dist(a)>RIDE_FROM)rideTo(eventPos(a),a.id);else if(dist(a)>=4.65){toSite(a.id);lower()}else lower()}};
 // teams can be tapped, or dragged onto a point of the map
 let drag=null;const ghost=$('ghost');
 $('squad').onpointerdown=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.sector){const s=Number(b.dataset.sector);sel=sel?.sector===s?null:{sector:s};if(sel){const p=points[sectors[s].at];view.u=p.u;view.v=p.v;view.z=Math.min(view.z,1.2)}update(true);return}const p=local(e.clientX,e.clientY);drag={i:Number(b.dataset.team),p,on:false,id:e.pointerId};$('squad').setPointerCapture(e.pointerId)};
 $('squad').onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;const q=local(e.clientX,e.clientY);if(!drag.on&&Math.hypot(q[0]-drag.p[0],q[1]-drag.p[1])>14&&isFree(drag.i)){drag.on=true;ghost.hidden=false;ghost.textContent=units[drag.i][0]}if(drag.on){ghost.style.left=q[0]+'px';ghost.style.top=q[1]+'px';const h=hitEvent(q[0],q[1]-32,46);if(h&&h.id!==focus){focus=h.id;incidents()}}};
 $('squad').onpointerup=$('squad').onpointercancel=e=>{const d=drag;drag=null;ghost.hidden=true;if(!d)return;const q=local(e.clientX,e.clientY);if(d.on){const t=hitEvent(q[0],q[1]-32,46);if(t)send(t.id,d.i);else update(true);return}const a=active();if(a)send(a.id,d.i)};
 let twice=null;function send(id,i){focus=id;const s=teamState(i),from=game.open.find(e=>e.id!==id&&e.crew.some(q=>q.n===i)),now=performance.now();if(s.can)dispatch(id,i);
  else if(from&&twice?.i===i&&twice.id===id&&now-twice.at<6000){twice=null;pull(i,id)}else if(from){twice={i,id,at:now};note(units[i][0]+' עובדים עכשיו '+inName(eventPos(from).name)+'. געת שוב כדי לקחת אותם משם',5200)}
  else say(units[i][0]+' · '+s.text);update(true)}
 // ---- radio, teams, cameras, settings
 const safe=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));let radioLen=-1;
 function radioPage(){const l=air?.log||[];if(l.length===radioLen)return;radioLen=l.length;$('pRadio').innerHTML='<h4>רשת קפלן</h4>'+(l.slice(-40).reverse().map(m=>`<div class="talk ${m.who==='קודקוד'?'me':''}"><b><bdi>${safe(m.who)}</bdi> <small><bdi dir="ltr">${m.at}</bdi></small></b>${safe(m.line)}</div>`).join('')||'<p>הרשת שקטה.</p>')}
 // the order of battle: sector by sector, who stands there. Tap a team, then a sector, to move it for good
 let moving=null,teamsKey='';
 function teamsPage(){
  const g=nowGame()?game:null;if(!g){if(teamsKey!=='-'){teamsKey='-';$('pTeams').innerHTML='<h4>כוחות</h4><p>אין משמרת פעילה.</p>'}return}
  const where=i=>{const T=g.force[i];return T.away?-9:T.follow?-2:T.home===2&&!T.job&&!T.go?-1:sectorOf(T.job?eventPost(g.open.find(e=>e.id===T.job)||{id:'cars'}):T.go?T.go.to:T.at)},rows=[...(tailTeams().length?[-2]:[]),...sectors.map((q,s)=>s),-1].map(s=>{const l=units.map((u,i)=>i).filter(i=>where(i)===s),[w,ink]=s<0?['','#9fadb8']:heatWord(g.heat?.[s]??.2);
   return `<div class="sect"><div class="head"><b>${s===-2?'איתך ברחוב':s<0?'עתודה בחפ״ק':sectors[s].name}</b><span style="color:${ink}">${w}</span><span>${l.reduce((n,i)=>n+KIND(i).men,0)} איש</span>${s!==-2&&moving!==null&&where(moving)!==s?`<button data-to="${s}">${units[moving][0]} לכאן</button>`:''}</div><div class="crew">${l.map(i=>{const T=g.force[i],st=teamState(i);return `<button data-move="${i}" class="${moving===i?'on':''} ${isFree(i)?'':'busy'}"><i style="background:${KIND(i).ink}"></i>${units[i][0]}<small>${T.job?st.text:T.busy>g.t?st.text:T.go?'בתנועה':'פנוי'}</small>${KIND(i).holds>.5?`<u class="${T.tired>.6?'bad':T.tired>.35?'mid':''}" style="--w:${Math.round(20*(1-(T.tired||0)))*5}%"></u>`:''}</button>`}).join('')||'<small>אין כוח</small>'}</div></div>`}).join('');
  const T=g.toll,h=`<h4>כוחות</h4><p class="lead">${moving===null?'געת בצוות פנוי כדי להעביר אותו לגזרה אחרת.':'לאיזו גזרה להעביר את '+units[moving][0]+'?'}</p>${rows}<p class="lead">שוטרים פצועים ${T.cop} · אזרחים פצועים ${T.civ} · עצורים ${T.held} · איילון חסום ${hours(T.road)}</p>`;if(h===teamsKey)return;teamsKey=h;$('pTeams').innerHTML=h
 }
 $('pTeams').onclick=e=>{const b=e.target.closest('button');if(!b||!nowGame())return;if(b.dataset.move){const i=Number(b.dataset.move);if(!isFree(i)){note(units[i][0]+' · '+teamState(i).text);return}moving=moving===i?null:i}else if(b.dataset.to){const s=Number(b.dataset.to),i=moving;moving=null;if(s<0?recall(i):deploy(i,s))note(units[i][0]+(s<0?' חוזרים לחפ״ק':' עוברים לגזרת '+sectors[s].name));cache()}teamsPage()};
 // ---- the air page: the drone you steer, the helicopter, and the cameras of the city and of the teams
 function cams(){
  const g=nowGame(),l=[];if(g){l.push(`<button data-e="drone" class="${cam.eye==='drone'?'on':''}">רחפן</button>`,`<button data-e="heli" class="${cam.eye==='heli'?'on':''}">מסוק</button>`)}
  cityCams.forEach(([v,n],i)=>l.push(`<button data-c="${i}" class="${cam.city===i?'on':''}">${n}</button>`));if(g){const busy=units.map((u,i)=>i).filter(i=>game.force[i].job&&KIND(i).foot),rest=[0,4,7].filter(i=>!busy.includes(i));for(const i of [...busy,...rest].slice(0,8))l.push(`<button data-b="${i}" class="${cam.body===i?'on':''}">גוף · ${units[i][0]}</button>`)}const h=l.join('');if($('camList').innerHTML!==h)$('camList').innerHTML=h;steer()
 }
 // where to send the eye, and what else it can do
 let steerKey='';function steer(){
  const g=nowGame()?game:null,k=cam.eye;let h='';if(g&&k==='heli'&&!heliOn())h=g.heli?'<p>המסוק בדרך אליך.</p>':'<p>המסוק בבסיס. מהזנקה ועד שהוא מעל הצומת עוברות כמה דקות, והדלק מספיק עד סוף הערב.</p><button data-heli="1" class="main">להזניק את המסוק</button>';
  else if(g&&k){const p=k==='heli'?g.heli.p:g.drone.p??3,open_=g.open.map(e=>cases[e.id].at),l=[...new Set([...open_,...sectors.map(q=>q.at)])].slice(0,9);h=(k==='heli'?`<div class="act"><button data-lamp="1" class="${g.heli.lamp?'on':''}">זרקור</button><button data-loud="1" ${g.t<(g.heli.loud??-99)+12?'disabled':''}>כריזה מהאוויר</button></div>`:rainNow()>=.4?'<p>גשם חזק. הרחפן על הקרקע עד שיירגע.</p>':g.drone.swap!==undefined?'<p>מחליפים סוללה. חוזר לאוויר מייד.</p>':'')+`<div class="spots">${l.map(i=>`<button data-spot="${i}" class="${i===p?'on':''} ${open_.includes(i)?'hot':''}">${points[i].name}</button>`).join('')}</div><p class="tip_">מסגרת אדומה היא אבוקה או זיקוקים ביד של מישהו. נגיעה בה שולחת אליו בילוש.</p>`}
  if(h!==steerKey){steerKey=h;$('camSteer').innerHTML=h}
 }
 $('camSteer').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled||!nowGame())return;if(b.dataset.heli)callHeli(false);if(b.dataset.lamp){game.heli.lamp=!game.heli.lamp;note(game.heli.lamp?'הזרקור דולק':'הזרקור כבוי')}if(b.dataset.loud)heliLoud();if(b.dataset.spot)(cam.eye==='heli'?flyHeli:flyDrone)(Number(b.dataset.spot));steer()};
 $('camList').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;cam=d.e?{eye:d.e}:d.c!==undefined?{city:Number(d.c)}:{body:Number(d.b)};cams();feedAt=0};
 function lens(){
  if(cam.eye&&nowGame()){const v=airView(cam.eye);if(v&&(cam.eye==='heli'?heliOn():droneUp()))return {name:cam.eye==='heli'?'מסוק משטרתי':'רחפן חפ״ק',v:v.v,wide:v.wide,warm:v.warm,eye:cam.eye,far:v.far}}
  if(cam.spot&&game?.open.some(e=>e.id===cam.spot)){const p=eventPos(game.open.find(e=>e.id===cam.spot)),a=p.d,X=p.u-Math.sin(a)*9,Y=p.v-Math.cos(a)*9;return {name:'זירה · '+p.name,v:[X,Y,p.w+4.6,a,-.30]}}
  if(cam.body!==undefined&&nowGame()){const p=unitPose(cam.body),t=game.open.find(e=>e.crew.some(q=>q.n===cam.body&&q.landed)),a=t?eventPos(t).d:1.571-p[3],w=Math.sin(clock*6)*(p[5]?.05:.008);return {name:'מצלמת גוף · '+units[cam.body][0],v:[p[0]+Math.sin(a)*.4,p[1]+Math.cos(a)*.4,p[2]+1.36+Math.abs(w)*.4,a+w*.5+.12*Math.sin(clock*.4),-.03+w*.3]}}
  const [v,n]=cityCams[cam.city||0],q=views[v];return {name:n,v:[q[0],q[1],q[2]+(q[2]<30?3.6:0),q[3]+.22*Math.sin(clock*.16),-.16]}
 }
 $('camBox').addEventListener('click',e=>{const l=lens(),r=$('cam').getBoundingClientRect();if(l.eye&&markFromAir(l,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height))feedAt=0});
 let people=[0,-9,-1];
 function feed(){if(!night11)return;const l=lens(),box=$('camBox');night11.feed(l.v,$('cam'),l.wide,l.warm);$('camName').textContent=l.name;box.className=l.eye?'air '+l.eye:'';
  if(l.eye){const p=l.eye==='heli'?game.heli.p:game.drone.p??3;if(people[2]!==p||game.t-people[1]>4)people=[headCount(p),game.t,p];const q=l.eye==='heli'?eyes.heli:eyes.drone;$('camHud').innerHTML=`<i></i><span class="a">גובה ${Math.round(q[2]-points[p].w)} מ׳<br>טווח ${Math.round(l.far)} מ׳</span><span class="b">${l.eye==='heli'?'IR · חם לבן':'סוללה '+Math.max(0,Math.round(game.drone.bat*100))+'%'}<br>${Math.round((l.v[3]*180/Math.PI%360+360)%360)}°</span><span class="c">${points[p].name} · כ־${people[0].toLocaleString('he')} איש</span>`+framed(l).map(q=>`<b style="left:${(q.u*100).toFixed(1)}%;top:${(q.v*100).toFixed(1)}%"></b>`).join('')}else $('camHud').innerHTML=''}
 function settings(){
  const g=nowGame();$('pSet').innerHTML='<h4>הגדרות</h4><div id="setGrid" style="display:grid;grid-template-columns:1fr 1fr;gap:8px"></div><p id="benchLine" style="font:13px/1.5 monospace;color:#9fadb8;direction:ltr;text-align:left;white-space:pre-line;margin:14px 0 8px"></p>';
  const add=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.style.cssText='min-height:50px;border-radius:10px;border:1px solid var(--line);background:#1a222b;font-weight:600;font-size:16px';b.onclick=()=>f(b);$('setGrid').append(b)};
  add('תצוגה, קול ושליטה',()=>{voiceState();$('prefs').showModal()});add('פקודת המבצע',orderSheet);add('איך משחקים',guide);add('מקורות ומידע',()=>$('info').showModal());
  // the first tap tests, the second copies: a browser lets a page copy only right after a touch
  let tested=false;add('בדיקת ביצועים',async b=>{if(bench11.busy)return;if(!tested){await bench11.run(s=>b.textContent=s+'…');tested=true;b.textContent='הבדיקה מוכנה. לחיצה מעתיקה';b.style.background='#1f5a48';return}
   const t=meter11.line();try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove()}b.textContent='הועתק. אפשר להדביק בצ׳אט'});
  if(document.fullscreenEnabled)add('מסך מלא',toggleFull);if(mode==='tour'&&!proof){if(night11)add('קהל צפוף מקרוב',startProof);add(night>.3?'מעבר ליום':'מעבר ללילה',()=>{night=night>.3?0:1;dirty=true;settings()});add('נקודות תצפית',()=>$('menu').showModal())}add(g?'שמירה ויציאה':'חזרה לפתיחה',()=>{if(g)cache();home()})
 }
 // ---- once in a while, and once per frame
 function update(force){
  const now=performance.now();if(!force&&now-last<(T.up?85:400))return;last=now;
  $('tabTime').textContent=game?minutes(game.t):'20:30';{const g=nowGame(),[w,c]=moodWord(game?.mood??.2),t=g?'הקהל '+w:'מפקד 01';if($('tabName').textContent!==t){$('tabName').textContent=t;$('tabName').style.color=g?c:''}}const m=air?.current;$('tabRx').innerHTML=m?`<i>${safe(m.who)}</i>${safe(m.line)}`:'';
  const n=nowGame()?game.open.filter(e=>!chosen(e)).length+(game.ask?1:0):0;$('tabDock').children[0].querySelector('em').textContent=n||'';
  $('tabDock').children[3].hidden=!night11||night<=.3;
  if(app==='pMap'){incidents();paint()}if(app==='pRadio')radioPage();if(app==='pTeams')teamsPage();
  if(app==='pCams'&&T.up&&!document.querySelector('.dlg[open]')&&now-feedAt>(cam.eye?150:240)){feedAt=now;cams();feed();$('camTime').textContent='12.12.26 '+(game?minutes(game.t):'20:30')+':'+String(Math.floor(clock)%60).padStart(2,'0')}
  if(app==='pSet'&&$('benchLine')){$('benchLine').textContent=meter11.line().split(' | ').slice(1,-2).join('\n')}
 }
 function frame(){lay();update()}
 // the map opens on what matters now
 function centre(){const a=nowGame()&&active(),p=a?eventPos(a):null;if(p){view.u=(x+p.u)/2;view.v=(y+p.v)/2-6;view.z=clamp(230/Math.max(60,Math.hypot(x-p.u,y-p.v)*1.5),.55,1.5)}else{view.u=x+8;view.v=y;view.z=1.3}}
 const quadHit=(px,py)=>{if(!inv||up)return false;const [a,b]=local(px,py);return a>-60&&b>-70&&a<W+60&&b<H+400};
 return Object.assign(T,{teach:l=>Object.assign(lessons,l),aim,toMap,raise,lower,open,boot,frame,update,quadHit,learn,hint,knows:k=>!!seen[k]||told[k]>1,fresh(){for(const k in told)delete told[k]},call(id){gear?.buzz();if(up&&focus===id)aim(id);update(true);if(!up&&!seen.send)setTimeout(()=>!up&&hint('send'),2600)}})
})();
// ---- hands on the world: left thumb walks, right thumb looks, a touch talks
const touch11={tap:null,stick:null,look:null,hold:0};
function castRay(px,py){const asp=cv.width/cv.height,h=lens11(asp),a=(px/innerWidth*2-1)*h*asp,b=(1-py/innerHeight*2)*h,cs=Math.cos(yaw),sn=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),d=[sn*cp+cs*a-sn*sp*b,cs*cp-sn*a-cs*sp*b,sp+cp*b],n=Math.hypot(...d);return d.map(v=>v/n)}
const smallTalk=['הכול בסדר, תודה ששאלת.','באנו להפגין בשקט, עם המשפחה.','אתה יודע עד מתי זה הערב?','יש דרך לצאת לכיוון הרכבת?','תודה שאתם פה.','רק שיהיה רגוע הערב.'],copTalk=['הכול שקט אצלי, מפקד.','הקהל רגוע בקטע הזה.','אני שומר על המעבר פתוח.','ראיתי. ממשיך להסתכל.'];
function touchWorld(px,py){
 if(tablet.quadHit(px,py)){tablet.raise();return}
 if(handset.open){handset.hide();return}if(horn11.open){if(!micEl.hidden)horn11.hide();return}if(gear?.radioHit(px,py)){handset.show();return}if(!scope11&&gear?.glassHit(px,py)){scope(true);return}
 const p=night>.3&&crowd?.touch([x,y,z],castRay(px,py),scope11?64:9,scope11?LENS11:1);if(scope11&&offScope(px,py)){scope(false);return}if(!p)return;if(markBody(p)||pickOut(p)||scope11)return;const team=nowGame()&&!stagedAt?bodyTeam.get(p.i):undefined;if(team>=0){teamTalk(team,p);return}if(team<0){aideTalk(-1-team,p);return}const cop=crowd.police.includes(p.v),l=cop?copTalk:smallTalk;talk11={seed:p.seed,x:p.x,y:p.y,from:clock,until:clock+4.6};
 if(!cop&&streetChat(p))return;
 nearby(cop?'שוטר':'מפגין',l[(p.seed*7+Math.floor(clock))%l.length],3600)
}
const [noteEl,nearEl,subEl]=$('subs').children;let nearTimer=0,noteTimer=0;
const speech=(el,who,line)=>{el.classList.toggle('on',!!who);el.dataset.ask='';if(!who)return;const b=document.createElement('b');b.textContent=who+': ';el.replaceChildren(b,line)};
// the radio has its own line; whoever stands next to you speaks above it
function subtitle(who,line=''){speech(subEl,who,line)}
function nearby(who,line,ms){clearTimeout(nearTimer);speech(nearEl,who,line);nearTimer=setTimeout(()=>nearEl.classList.remove('on'),ms)}
function note(line,ms=3700){noteEl.classList.toggle('on',!!line);clearTimeout(noteTimer);if(!line)return;noteEl.textContent=line;noteTimer=setTimeout(()=>noteEl.classList.remove('on'),ms)}
cv.onpointerdown=e=>{
 if(document.pointerLockElement)return;if(tablet.up){tablet.lower();return}
 cv.setPointerCapture(e.pointerId);touch11.tap=[e.pointerId,e.clientX,e.clientY,performance.now()];
 const left=opt.padRight?e.clientX>innerWidth*.58:e.clientX<innerWidth*.42;
 if(e.pointerType!=='mouse'&&left&&!scope11&&touch11.stick===null&&!tablet.quadHit(e.clientX,e.clientY)){touch11.stick=[e.pointerId,e.clientX,e.clientY];stick=e.pointerId;if(ride)touch11.stick=null}
 else if(!look)look=[e.pointerId,e.clientX,e.clientY]
};
cv.onpointermove=e=>{
 const t=touch11.tap;if(t&&t[0]===e.pointerId&&Math.hypot(e.clientX-t[1],e.clientY-t[2])>11)touch11.tap=null;
 const s=touch11.stick;if(s&&s[0]===e.pointerId){const R=Math.min(74,innerWidth*.11),dx=(e.clientX-s[1])/R,dy=(e.clientY-s[2])/R,l=Math.max(1,Math.hypot(dx,dy));mx=Math.abs(dx/l)<.12?0:dx/l;my=Math.abs(dy/l)<.10?0:-dy/l;tablet.learn('walk');thumb(s,dx/l,dy/l,R);return}
 if(!look||look[0]!==e.pointerId)return;const speed=(opt.reverseLook?-1:1)*2.4/Math.max(520,innerWidth)*zoomNow();yaw+=(e.clientX-look[1])*speed;pitch=Math.max(-1.2,Math.min(1.3,pitch-(e.clientY-look[2])*speed));look=[e.pointerId,e.clientX,e.clientY];dirty=true
};
cv.onpointerup=e=>{const t=touch11.tap;touch11.tap=null;if(t&&t[0]===e.pointerId&&performance.now()-t[3]<330)touchWorld(e.clientX,e.clientY)};
const thumbEl=$('thumb');function thumb(s,a,b,R){if(!s){thumbEl.classList.remove('on');return}thumbEl.style.cssText=`left:${s[1]}px;top:${s[2]}px;width:${R*2}px;height:${R*2}px;--a:${a*R*.72}px;--b:${b*R*.72}px`;thumbEl.classList.add('on')}
cv.onlostpointercapture=e=>{if(touch11.stick?.[0]===e.pointerId){thumb();touch11.stick=null;stick=null;mx=my=0}if(look&&e.pointerId===look[0])look=null};
