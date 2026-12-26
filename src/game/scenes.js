// Face to face: what a call looks like when you get there, who speaks to you, and what your answer does.
const talking11=()=>!!(stagedAt||chat11||atTable()&&(sayEl.dataset.for||'').startsWith('table'));
let stagedAt=null,leaving=[],hailed={};
const seedOf=(id,i)=>150+(Object.keys(scenes).indexOf(id)*7+i)%100;
// a spot on the ground of a call: metres to the right and onwards
const spotOf=(p,r,f)=>[p.u+Math.cos(p.d)*r+Math.sin(p.d)*f,p.v-Math.sin(p.d)*r+Math.cos(p.d)*f];
function stageScene(id,over){
 const s=scenes[id],p=points[cases[id].at];if(!s||Math.hypot(p.u-x,p.v-y)>120)return;
 const e_=!over&&cases[id].crowd&&game.open.find(e=>e.id===id),v_=e_?giveOf(e_):null,shut=v_?.shut||0,front=shut?(areaOf(id)>0?2.35:Math.max(2.4,(s.crowd||6)-2.9))+v_.line+.68:0;
 const d=Math.hypot(p.u-x,p.v-y),home=Math.atan2(-Math.cos(p.d),-Math.sin(p.d)),speaker=stagedAt?.id===id&&stagedAt.who;
 s.people.forEach(([body,r,f,turn,clip,held,o={}],i)=>{
  // the line closes: whoever stood in front of it to argue is behind it now, chest to shield
  const behind=shut&&body[0]!=='p'&&!o.on&&!o.up&&f<front;if(behind){f+=(front-f-.17*surge(r)*shut)*shut*shut*(3-2*shut);r*=1+.35*shut}
  const [a,b]=spotOf(p,r,f),h=floorAt(a,b,p.w),c=Number.isFinite(h)?h:p.w;let way=home+turn,act=clip;if(behind){if(shut>.7&&held!==1)act=i%2?'push':'angry';if(Math.hypot(a-x,b-y)<14)pushers.push([a,b])}const seated=o.on;if(o.up){if(over)return;crowd.add(crowd.ids.indexOf(body),a,b,c+o.up,way+.1*Math.sin(clock*.4+i),clip,clock+i*2.7,seedOf(id,i),held);return}
  if(!seated){
   if(over){act=over.ok?['clap','talk','idle2','listen'][(i+id.length)%4]:['hips','angry2','idle','hips'][i%4];held=0}
   else if(i===s.hail[0]&&d>7&&d<46){act='wave';held=0}
   else if(act==='wave')act='talk';
   if(i===s.hail[0]||d<4.7&&i<2&&!over){const to=Math.atan2(y-b,x-a);way+=Math.atan2(Math.sin(to-way),Math.cos(to-way))*.85}
  }
  crowd.add(crowd.ids.indexOf(body),a,b,c+(seated?o.on==='wheel'?.03:-.02:0),way+.05*Math.sin(clock*.4+i*2),act,clock+i*2.7+id.length,seedOf(id,i),held,o.size||0,o.top)
 })
}
// furniture of the scenes, for the pass that draws things
function sceneThings(put){
 if(!nowGame())return;careThings(put);for(const id of new Set([...game.open.map(e=>e.id),...leaving.map(l=>l.id)])){
  const s=scenes[id],p=points[cases[id].at];if(!s)continue;const home=Math.atan2(-Math.cos(p.d),-Math.sin(p.d));
  s.people.forEach(([,r,f,turn,,,o])=>{if(o?.on){const [a,b]=spotOf(p,r,f);put(o.on,a,b,p.w,home+turn)}});
  if(s.water){const [a,b]=spotOf(p,...s.water);put('water',a,b,p.w,home+.4)}
  if(s.bag){const [a,b]=spotOf(p,...s.bag);put('bag',a,b,p.w,home+.4)}
  if(s.cordon){const e=game.open.find(e=>e.id===id);if(e)for(const q of tapeOf(e))put('tape',...q)}
  if(s.car){const [a,b]=spotOf(p,s.car[0],s.car[1]);put('car',a,b,p.w,home+1.5708+s.car[2])}
  for(const [kind,r,f,t] of s.cars||[]){const [a,b]=spotOf(p,r,f);put(kind,a,b,p.w,home+1.5708+t)}
  if(s.truck&&game.open.some(e=>e.id===id)){const [a,b]=spotOf(p,s.truck[0],s.truck[1]);put('truck',a,b,p.w,home+1.5708+s.truck[2])}
 }
}
function castScenes(){
 if(!nowGame())return;leaving=leaving.filter(l=>clock-l.at<75&&Math.hypot(points[cases[l.id].at].u-x,points[cases[l.id].at].v-y)<34&&!game.open.some(e=>cases[e.id].at===cases[l.id].at));
 for(const e of game.open)stageScene(e.id);for(const l of leaving)stageScene(l.id,l);castWall()
}
const calm=d=>{game.mood=clamp((game.mood??.2)+d,.04,1)},moodWord=m=>m<.30?['רגוע','var(--teal)']:m<.55?['דרוך','var(--amber)']:['מתוח','var(--red)'];
// face to face: they speak first, you pick what to answer
const sayEl=$('say');
function speakUp(who,line,ms,at){nearby(who,line,ms);streetVoice(who,line,at||[x+Math.sin(yaw)*2.2,y+Math.cos(yaw)*2.2])}
function hideSay(){sayEl.hidden=true;sayEl.dataset.for=''}
function offer(key,pair,pick,asIs=false){if(sayEl.dataset.for===key)return;sayEl.dataset.for=key;const order=pair.map((t,i)=>i);if(!asIs&&pair.length===2&&([...key].reduce((n,c)=>n*31+c.charCodeAt(0)|0,game.seed)>>3&1))order.reverse();sayEl.replaceChildren(...order.map(i=>{const t=pair[i];const b=document.createElement('button');b.textContent=t;b.onclick=ev=>{ev.stopPropagation();hideSay();pick(i)};return b}));sayEl.classList.toggle('three',pair.length>2);sayEl.classList.remove('radio');sayEl.hidden=false}
function meetScene(){
 if(chat11&&(clock>chat11.until||Math.hypot(x-chat11.x,y-chat11.y)>(chat11.far||4))){if(sayEl.dataset.for===chat11.key)hideSay();chat11=null}
 if(tablet.up||handset.open||horn11.open||fading)return;if(atTable())return;if(travel||ride){if(stagedAt){stagedAt=null;hideSay()}if(!ride?.dark)offerAsk();return}
 if(atLiaison()){if(stagedAt?.id!=='meet'){stagedAt={id:'meet'};speakUp(liaison.who,liaison.open,6e5);offer('meet',liaison.say.map(q=>q[0]),agree)}return}if(stagedAt?.id==='meet'){stagedAt=null;hideSay();nearEl.classList.remove('on')}
 const e=game.open.find(q=>scenes[q.id]&&!q.talked&&dist(q)<(stagedAt?.id===q.id?5.6:4.3));
 if(!e){if(stagedAt){stagedAt=null;hideSay();nearEl.classList.remove('on')}if(!chat11&&offerAsk())return;
  const c=game.open.find(q=>scenes[q.id]&&!q.talked&&dist(q)<24&&dist(q)>6);if(c&&!hailed[c.id]){hailed[c.id]=1;speakUp(scenes[c.id].hail[1],scenes[c.id].hail[2],3400,[eventPos(c).u,eventPos(c).v])}return}
 if(stagedAt?.id===e.id)return;const s=scenes[e.id];chat11=null;stagedAt={id:e.id,who:s.open[0]};focus=e.id;hailed[e.id]=1;speakUp(s.open[1],s.open[2],6e5);
 offer('scene'+e.id,s.say.map(q=>q[0]),i=>answer(e,i))
}
function answer(e,i){
 const [line,who,reply,fx,lesson]=scenes[e.id].say[i];stagedAt=null;if(!game?.open.includes(e))return;
 e.talked=true;e.reply=i;e.lesson=lesson;game.help++;const right=i===0;e.work+=(fx.work||0)*(present(e)[0]?.62:.42);e.end+=right?5:2;e.span+=right?5:2;game.score[1]=clamp(game.score[1]+(fx.trust||0)*(right?1:1),0,100);if(!right)hurt(game,(fx.work||0)<=2?2.5:1,0,0);calm((fx.mood||0)+(right?-.01:.03));
 speakUp('אתה',line,1700);setTimeout(()=>{if(nowGame())speakUp(who,reply,4200)},1500);setTimeout(()=>{if(nowGame())note(lesson,3200)},4300);signal(right?1:0);cache();refresh()
}
// anybody in the crowd can be spoken to; some of them ask for something
let chat11=null;const asked=new Set,chats=[
 ['איך מגיעים מפה לרכבת?',['ישר ואז ימינה, חמש דקות','תשאל את הסדרן'],['תודה! זה ממש עזר.','טוב, אני אחפש אותו.'],[-.015,0]],
 ['למה יש פה כל כך הרבה שוטרים?',['כדי שתוכלו להפגין בביטחון','זה הנוהל'],['טוב לשמוע. תודה.','אהה. בסדר.'],[-.02,.01]],
 ['אפשר לעמוד פה עם הדגל?',['בטח. רק תשאיר מעבר','עדיף שתזוז'],['אין בעיה, אני זז לצד.','אבל אני לא מפריע לאף אחד.'],[-.02,.02]],
 ['אתה יודע עד מתי זה הערב?',['עד חצות בערך. אתם בסדר?','לא יודע'],['בסדר גמור, תודה ששאלת.','טוב, נחכה ונראה.'],[-.02,0]],
 ['יש פה מישהו שצועק עליי.',['בוא איתי, נתרחק קצת','תתעלם ממנו'],['תודה. כבר יותר טוב.','קל להגיד.'],[-.03,.02]],
 ['אתם איתנו או נגדנו?',['אנחנו פה בשביל כולם','אני לא עונה על זה'],['בסדר. את זה אני מכבד.','הבנתי.'],[-.02,.005]]];
function streetChat(p){
 const key='chat'+p.seed,c=chats[(p.seed*5+3)%chats.length];if(!nowGame()||asked.has(p.seed)||p.seed%5>2||stagedAt)return false;
 asked.add(p.seed);talk11={seed:p.seed,x:p.x,y:p.y,from:clock,until:clock+14};chat11={key,x:p.x,y:p.y,until:clock+13};speakUp('מפגין',c[0],13000);
 offer(key,c[1],i=>{chat11=null;calm(c[3][i]);speakUp('אתה',c[1][i],1400);talk11.until=clock+6;setTimeout(()=>{if(nowGame())speakUp('מפגין',c[2][i],3600)},1250)});return true
}
