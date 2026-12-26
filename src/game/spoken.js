// The radio in your own voice. You hold the button, say it the way you would say it, and let go: who should go where, how a line should move,
// a word to the drone or to the organisers, an answer to what you were asked. The phone's own speech service turns it into words; here they become orders.
const FINALS={'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'},NUMS={אחת:'1',אחד:'1',ראשון:'1',שתיים:'2',שתים:'2',שניים:'2',שנים:'2',שני:'2',שתי:'2',שלוש:'3',שלושה:'3',ארבע:'4',ארבעה:'4',חמש:'5',חמישה:'5',שש:'6',שישה:'6'};
const plain=s=>s.replace(/[\u0591-\u05C7]/g,'').replace(/[״"'׳`]/g,'').replace(/[^\u05D0-\u05EA0-9]+/g,' ').trim().replace(/[ךםןףץ]/g,c=>FINALS[c]).replace(/([\u05D0-\u05EA])(\d)/g,'$1 $2');
const NUM_=Object.fromEntries(Object.entries(NUMS).map(([k,v])=>[plain(k),v])),words=s=>plain(s).split(' ').filter(Boolean).map(w=>NUM_[w]||w);
// one word against another: the little words that Hebrew glues to the front do not count, nor does one wrong letter in a long word
const bare=w=>{const l=[w];let q=w;while(q.length>3&&'והלבמשכ'.includes(q[0])){q=q.slice(1);l.push(q)}return l},slip=(a,b)=>{if(Math.abs(a.length-b.length)>1)return 9;let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[b.length]};
const alike=(a,b)=>{if(a===b)return 1;if(/\d/.test(a+b))return 0;let k=0;for(const p of bare(a))for(const q of bare(b)){if(p===q&&p.length>1)return 1;if(Math.min(p.length,q.length)>=3&&(p.startsWith(q)||q.startsWith(p)))k=Math.max(k,Math.abs(p.length-q.length)<3?.85:.5);if(p.length>4&&q.length>4&&slip(p,q)<2)k=Math.max(k,.75)}return k};
const LITTLE=new Set(words('קודקוד מקודקוד את של על עם אני אתה אתם הם זה יש לא כן גם כל עכשיו רגע בבקשה תודה שלי שלך אנחנו עוד קצת מה איך אל לי לך או כי אם אז פה שם'));
const has=(l,...w)=>w.some(q=>{const p=words(q);return p.every(a=>l.some(b=>alike(a,b)>=.8))}),overlap=(l,line)=>{const t=[...new Set(words(line))].filter(w=>!LITTLE.has(w)&&w.length>1);if(!t.length)return 0;let n=0;for(const w of t)n+=Math.max(0,...l.map(q=>alike(w,q)));return n/Math.sqrt(t.length*Math.max(1.5,l.filter(w=>!LITTLE.has(w)).length))};
// ---- who
const CALLED=[['yasam','יסמ','יסמניקים'],['magav','מגב','מגבניקים'],['horse','פרשים','סוסים'],['cannon','מכתזית','זרנוק'],['moto','אופנוענים','אופנועים'],['medic','אמבולנס','מדא','חובשים'],['fire','כיבוי','כבאים','כבאית'],['detect','בילוש','בלשים'],['talk','הידברות'],['sapper','חבלה','חבלן'],['volunteer','מתנדבים'],['docu','תיעוד','צלם'],['transport','ניידת עצורים'],['tow','נתיבי איילון','גרר'],['patrol','סיור'],['traffic','תנועה']];
function calledTeams(l,near=null){
 const out=[],used=new Set,far=i=>near===null?0:eta(i,near);
 for(let i=0;i<l.length;i++)for(const base of ['ברק','סלע','סיור','תנועה','מדא','אופנוענים','מתנדבים'])if(!used.has(i)&&alike(words(base)[0],l[i])>=.85){
  const all=units.map((u,n)=>n).filter(n=>words(units[n][0])[0]===words(base)[0]&&!game.force[n].away),nums=[];let j=i+1;while(j<l.length&&nums.length<3&&(/^\d$/.test(l[j])||/^ו\d$/.test(l[j]))){nums.push(l[j].replace('ו',''));used.add(j);j++}
  const pick=nums.map(k=>all.find(n=>words(units[n][0])[1]===k)).filter(n=>n!==undefined);if(nums.length)out.push(...pick);else{const n=all.filter(isFree).sort((a,b)=>far(a)-far(b))[0]??all[0];if(n!==undefined)out.push(n)}used.add(i)}
 for(const [kind,...names] of CALLED)if(!out.some(n=>kindOf(n)===kind)&&names.some(q=>has(l,q))){const all=units.map((u,n)=>n).filter(n=>kindOf(n)===kind&&!game.force[n].away),n=all.filter(isFree).sort((a,b)=>far(a)-far(b))[0]??all[0];if(n!==undefined)out.push(n)}
 return [...new Set(out)]
}
// ---- where: a place by its name, a sector, a call by what happens there, or here
let rare_=null;
function calledPlace(l){
 if(has(l,'אליי','אלי','לכאן','לפה','איתי','אחריי','אחרי')||l.some(w=>w==='פה'||w==='כאנ'))return {here:true};
 rare_||(rare_=Object.fromEntries(Object.keys(cases).map(id=>[id,words(cases[id].title).filter(w=>w.length>3&&!LITTLE.has(w)&&!['איילונ','דרומ','צפונ','השוטרימ','לעבר','ירידה','לירידה','דרומה','צפונה'].includes(w)&&Object.keys(cases).filter(k=>words(cases[k].title).some(q=>alike(q,w)>=.85)).length===1)])));
 for(const e of game.open)if(!has(l,'מצב')&&rare_[e.id].some(w=>l.some(q=>alike(w,q)>=.85)))return {e,p:cases[e.id].at}
 let best=null;const see=(name,p,extra=0)=>{const t=words(name).filter(w=>w.length>1);let n=0;for(const w of t)n+=Math.max(0,...l.map(q=>alike(w,q)));const k=n/t.length;if(k>=.8&&(!best||n+extra>best.n))best={p,n:n+extra}};
 points.forEach((p,i)=>see(p.name,i,.1));see('הצומת',3);see('הבמה',13);see('הרכבת',11);see('הירידה לאיילון דרום',4,.3);see('הירידה לאיילון צפון',5,.3);see('הגשר',8);see('הקריה',2);
 if(!best&&l.some(w=>alike(w,'איילונ')>=.85)){const e=game.open.find(e=>cases[e.id].road)||game.open.find(e=>[3,4].includes(sectorOf(eventPost(e))));if(e)return {e,p:cases[e.id].at}}
 if(!best)return null;const e=game.open.find(e=>cases[e.id].at===best.p)||game.open.find(e=>sectorOf(eventPost(e))===sectorOf(postOf(best.p)));return {p:best.p,e}
}
const lineHere=()=>game.open.filter(e=>cases[e.id].crowd).sort((a,b)=>dist(a)-dist(b))[0],WAYS=[[6,'לשאת','נשיאה','לגרור','אחד אחד','לסחוב'],[5,'להכיל','הכלה','לא לגעת','לחכות להם'],[4,'מכתזית','מים','התזה'],[3,'פרשים','סוסים'],[2,'לדחוף','דחיקה','להתקדם','תתקדמו','לפנות','קדימה'],[0,'הידברות','לדבר איתם','תדברו'],[1,'להכריז','כריזה','תכריזו','אזהרה']];
// what was said, as something that can be done: [how sure, what it does, what to write if it says nothing itself]
function understand(text){
 const g=game,l=words(text),out=[],add=(k,fn,own)=>out.push([k,fn,own]);if(!l.length)return null;
 const yes=has(l,'מאושר','מאשר','תאשר','חיובי','אישור'),no=has(l,'שלילי','לא מאושר','לא מאשר'),pl=calledPlace(l),near=pl&&!pl.here?postOf(pl.p):null,T=calledTeams(l,near);
 if(g.ask){const say=askOf(g.ask.id).say,k=say.map((o,i)=>overlap(l,o[0])+(yes&&/^מאושר/.test(o[0])||no&&/^שלילי/.test(o[0])?1:0));let i=k.indexOf(Math.max(...k));const id=g.ask.id;if(k[i]<.5&&(yes||no)&&!T.length&&!say.some(o=>/^(מאושר|שלילי)/.test(o[0]))){i=yes?0:say.length-1;k[i]=.8}if(k[i]>=.42)add(.9+k[i],()=>reply(id,i))}
 // the air
 if(has(l,'רחפן')&&!has(l,'מה רואים')&&pl)add(1.6,()=>pl.here?flyDrone(nearPoint()):flyDrone(pl.p));
 if(has(l,'מסוק')){if(!g.heli&&has(l,'להמריא','תמריא','בוא','צריך','לעלות לאוויר'))add(1.6,()=>callHeli(true),1);else if(heliOn()){if(has(l,'זרקור','אור','תאיר'))add(1.7,()=>{const p=pl&&!pl.here?pl.p:nearPoint();g.heli.p=p;g.heli.lamp=!has(l,'לכבות','כבה');answer11('מסוק',g.heli.lamp?'קיבלתי. זרקור '+inName(points[p].name)+'.':'קיבלתי. מכבה זרקור.','lampv')},1);else if(has(l,'כריזה','להכריז','תכריז'))add(1.65,()=>{heliLoud()||answer11('מסוק','עוד רגע, קודקוד. רק עכשיו הכרזתי.','loudv')},1);else if(has(l,'לעלות','תעלה','לגובה','גבוה')&&!pl)add(1.5,()=>{if(g.open.some(e=>e.id==='fireworks'))g.high=g.t;answer11('מסוק','קיבלתי. עולה, ועדיין רואה הכול.','highv')},1);else if(pl)add(1.6,()=>flyHeli(pl.here?nearPoint():pl.p))}}
 // teams
 if(T.length&&!(has(l,'מה מצב','מה קורה','דווח')&&!pl)){
  const go=()=>{
   const free=T.filter(isFree),busy=T.filter(i=>!isFree(i));if(pl?.here){for(const i of free)if(canWalk(i)&&Math.hypot(unitPose(i)[0]-x,unitPose(i)[1]-y)<70&&tailTeams().length<FOLLOW_MAX){followMe(i);answer11(units[i][0],'איתך, קודקוד.','mev'+i)}else{game.force[i].home=nearNav();sendTeam(i,nearNav());answer11(units[i][0],'קיבלתי. אליך, '+timeLeft(eta(i,nearNav()))+' שניות.','tov'+i)}}
   else if(pl){const e=pl.e;if(e){const w=free.filter(i=>!e.crew.some(q=>q.n===i)),in_=T.find(i=>e.crew.some(q=>q.n===i));if(w.length)dispatch(e.id,...w);else if(in_!==undefined)answer11(units[in_][0],game.force[in_].go?'כבר בדרך לשם, קודקוד.':'אנחנו כבר שם, קודקוד. עובדים על זה.','inv'+in_);for(const i of busy)if(!e.crew.some(q=>q.n===i))pull(i,e.id)||answer11(units[i][0],'קודקוד, אנחנו באמצע אירוע. לא יכולים לעזוב.','nov'+i)}
    else{for(const i of free){g.force[i].home=postOf(pl.p);sendTeam(i,postOf(pl.p))}if(free.length)answer11(units[free[0]][0],'קיבלתי. '+(free.length>1?'כולנו ':'')+'בתנועה '+toName(points[pl.p].name)+'.','gov'+free.join());for(const i of busy)answer11(units[i][0],'קודקוד, אנחנו באמצע אירוע. לא יכולים לעזוב.','nov'+i)}}
   else if(has(l,'לחזור','תחזור','לחפק','עתודה','לנוח')){for(const i of free){g.force[i].home=2;sendTeam(i,2)}if(free.length)answer11(units[free[0]][0],'קיבלתי. יורדים לחפ״ק.','bkv'+free.join())}
   else answer11(units[T[0]][0],'שומע, קודקוד. לאן?','whv'+T[0]);
   cache();refresh();tablet.update(true)};
  add(pl?1.5+.1*T.length:has(l,'לחזור','תחזור','לחפק','עתודה','לנוח')?1.4:.55,go,!(pl&&pl.e&&T.some(isFree)))}
 else if(l.some((w,i)=>['ברק','סלע'].some(b=>alike(words(b)[0],w)>=.85)&&/^\d$/.test(l[i+1]||'')))add(1,()=>answer11('יעל · חפ״ק','קודקוד, הצוות הזה לא איתנו כרגע. אפשר לבקש תגבור מהמחוז.','awayv'),1);
 // how a line should work
 const e=pl?.e&&cases[pl.e.id].crowd?pl.e:lineHere();if(e&&!has(l,'רחפן','מסוק','מיכל'))for(const [m,...w] of WAYS){const hit=w.filter(q=>has(l,q));if(hit.length){if(m===6&&!cases[e.id].sit)continue;add((T.length&&pl?.9:1.25)+.05*hit.length,()=>{const q=g.open.find(q=>q.id===e.id);if(!q)return;focus=q.id;m===5?contain(q):setMode(q,m);if(m<5)answer11('קצין הקו',['קיבלתי. מדברים איתם.','קיבלתי. מכריזים.','קיבלתי. קו, להתכונן.','קיבלתי. פרשים מתכוננים.','קיבלתי. מכת״זית עולה לקו.'][m],'wayv'+m);if(m===6)answer11('קצין הקו','קיבלתי. שניים על כל אחד, בזהירות.','wayv6')},1);break}}
 // lines that the radio knows already
 for(const c of CHANNELS)for(const q of c.lines){const when=q[3](g)&&(micOnce(g,q[0])||q[2]>0&&g.t>=g.said[q[0]]+q[2]);const k=overlap(l,q[1]);if(!when){if(k>.62&&!micOnce(g,q[0]))add(.45+k,()=>answer11(['יעל · חפ״ק','מיכל','רחפן','המחוז','יעל · חפ״ק'][CHANNELS.indexOf(c)],'כבר דיברנו על זה, קודקוד. זה בטיפול.','againv'+q[0]),1);continue}if(k>.45)add(.55+k,()=>{(g.said||(g.said={}))[q[0]]=g.t;q[4](g)},1)}
 if(has(l,'מה מצב','מה קורה','דווח','סטטוס')){const s=pl&&!pl.here?sectorOf(postOf(pl.p)):-1;if(T.length&&!pl)add(1.3,()=>{const i=T[0],q=g.force[i],e=q.job&&g.open.find(e=>e.id===q.job);answer11(units[i][0],e?'קודקוד, מטפלים ב'+cases[e.id].title+'. '+(e.work/e.need>.6?'עוד רגע נגמר.':'ייקח עוד זמן.'):q.go?'בתנועה, קודקוד.':'שקט אצלנו, קודקוד. פנויים.','stv'+i)},1);else if(s>=0)add(1.45,()=>answer11(sectors[s].boss,'קודקוד מ'+sectors[s].boss+'. '+sectorWord(s),'ssv'+s),1)}
 if(yes&&!g.ask){const q=g.open.find(q=>!q.own&&lacking(q).length);if(q)add(1.2,()=>dispatch(q.id,...suggest(q).map(t=>t[0])))}
 out.sort((a,b)=>b[0]-a[0]);return out[0]||null
}
// ---- the ear: the phone's speech service in the app, the browser's own in a browser
const ear=(()=>{
 const S={on:false,text:'',state:'',bad:false};let rec=null,wait=0;const app=window.KaplanAudio,Web=window.SpeechRecognition||window.webkitSpeechRecognition;
 const can=()=>{try{return !S.bad&&(app?!!app.canHear&&app.canHear():!!Web&&window.isSecureContext)}catch{return false}};
 const quiet=v=>{if(master&&soundCtx)master.gain.setTargetAtTime(v?.05:opt.sound?.67:0,soundCtx.currentTime,.06);if(v)try{app?.hush?.()}catch{}};
 function press(){
  if(S.on||!can()||!nowGame()||!game.brief||paused())return;S.on=true;S.text='';S.state='שומע…';quiet(true);if(soundCtx&&opt.sound)rxClick(soundCtx,master,true);try{navigator.vibrate?.(24)}catch{}show();
  if(app){app.hear(true);return}
  try{rec=new Web();rec.lang='he-IL';rec.interimResults=true;rec.maxAlternatives=4;rec.continuous=true;const all=[];rec.onresult=e=>{let s='';for(let i=0;i<e.results.length;i++){s+=e.results[i][0].transcript+' ';all[i]=[...e.results[i]].map(a=>a.transcript)}S.text=s.trim();S.list=all.reduce((p,q)=>q.map((t,i)=>((p[i]??p[0]??'')+' '+t).trim()),['']);show()};rec.onerror=e=>{if(['not-allowed','service-not-allowed','language-not-supported'].includes(e.error)){S.bad=true;S.state=e.error[0]==='l'?'אין כאן זיהוי דיבור בעברית':'אין אישור למיקרופון. אפשר להמשיך בנגיעות'}else if(e.error==='network')S.state='אין חיבור לשירות הדיבור'};rec.onend=()=>{rec=null;finish(S.list||[S.text])};rec.start()}catch{S.bad=true;S.state='הדפדפן לא מאפשר מיקרופון כאן';finish([])}
 }
 function release(){if(!S.on)return;S.state='רגע…';show();clearTimeout(wait);wait=setTimeout(()=>finish(S.list||[S.text]),2600);if(app)app.hear(false);else rec?.stop()}
 function finish(list){
  if(!S.on)return;clearTimeout(wait);S.on=false;S.list=null;quiet(false);const l=(list||[]).filter(Boolean);if(!nowGame())return;
  if(!l.length){if(!S.bad&&S.state==='רגע…')S.state='לא שמעתי. להחזיק, לדבר, ואז לשחרר';show();setTimeout(show,2600,true);return}
  obey(l);S.state='';S.text='';handset.hide();show()
 }
 // of everything the service thinks you said, the one that makes most sense
 function obey(l){
  const g=game,q=l.map(t=>[t,understand(t)]).filter(a=>a[1]).sort((a,b)=>b[1][0]-a[1][0])[0];g.calls=(g.calls||0)+1;g.spoke=(g.spoke||0)+1;
  if(!q){tx10('קודקוד',l[0]+'.','own'+Math.floor(g.t*9));answer11('אורי · קשר','קודקוד, לא הבינו אותך. תגיד שוב, קצר: מי, ולאן.','huh');return false}
  if(q[1][2])tx10('קודקוד',q[0]+'.','own'+Math.floor(g.t*9));q[1][1]();cache();refresh();return true
 }
 function show(clear){let b=micEl.querySelector('.talk');if(clear===true)S.state='';if(!handset.open||!can()&&!S.state){b?.remove();return}
  if(!b){b=document.createElement('button');b.className='talk';b.innerHTML='<i></i><span></span>';const up=e=>{e.preventDefault();release()};b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId)}catch{}press()});b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('contextmenu',e=>e.preventDefault());micEl.append(b)}
  b.classList.toggle('on',S.on);b.lastChild.textContent=S.on?S.text||S.state:S.state||'להחזיק ולדבר בקול שלך'}
 window.kaplanHeard=(kind,data)=>{if(kind==='part'){if(S.on){S.text=data;show()}}else if(kind==='final')finish(data?.length?data:[S.text]);else if(kind==='allowed'){S.on=false;quiet(false);S.state='המיקרופון מוכן. להחזיק ולדבר';show()}else if(kind==='denied'){S.on=false;quiet(false);S.bad=true;S.state='אין אישור למיקרופון. אפשר להמשיך בנגיעות';show()}else if(kind==='error'){if(data)S.state=data;finish(S.text?[S.text]:[])}};
 window.addEventListener('keydown',e=>{if(e.code==='KeyV'&&!e.repeat&&!inApp&&can()&&nowGame()&&!tablet.up){e.preventDefault();if(!handset.open)handset.show();press()}},true);window.addEventListener('keyup',e=>{if(e.code==='KeyV')release()},true);
 return Object.assign(S,{can,press,release,show,obey,finish})
})();
