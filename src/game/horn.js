// The megaphone. The commander says it himself: who he is, what is allowed, where the way out is, and how long they have.
// Uri carries it; you take it from him, or the line officer hands it to you in front of the crowd.
const HORN_REACH=30,hornCase=()=>nowGame()?game.open.filter(e=>cases[e.id].crowd&&dist(e)<HORN_REACH).sort((a,b)=>dist(a)-dist(b))[0]:undefined;
const hornOnce=k=>(game.spoke||(game.spoke={}))[k]===undefined;
// [key, what you say, when it can be said, what it does]
const HORN=[
 ['easy',()=>'ערב טוב. מדבר מפקד האירוע. מותר לכם להפגין, ואנחנו כאן בשבילכם. אני מבקש בלי לדחוף ובלי לזרוק.',e=>hornOnce('easy'+(e?.id||sectorOf(nearNav()))),(g,e)=>{const hot=(g.mood??.2)>.62;calm(hot?-.012:-.035);hurt(g,0,-1.5,0);if(e)e.work+=hot?1:2.4;return hot?'שריקות בוז, אבל השורה הראשונה הקשיבה':'הקהל שמע אותך. נהיה קצת יותר שקט'}],
 ['exit',()=>'חברים, פתחנו לכם יציאה מצד ימין. הורים עם ילדים קודם. לאט, בלי לרוץ.',e=>e&&!checked(e,'exit'),(g,e)=>{const d=e.done||(e.done={});d.exit=g.t+.8;d.kids=Math.min(d.kids??1e9,g.t+2);e.warned??=g.t;calm(-.015);return 'משפחות יוצאות קודם. לקהל יש לאן ללכת'}],
 ['order',e=>'מדבר ניצב משנה שגב, מפקד האירוע. '+(cases[e.id].road?'אתם חוסמים כביש מהיר ומסכנים חיים. ':'אתם דוחפים את הגדרות ומסכנים את מי שלידכם. ')+'זו התקהלות אסורה. יש לכם תשע דקות לצאת. אחר כך נפנה אתכם.',e=>e&&e.order===undefined&&conduct(e)>1,(g,e)=>{declare(e,true);e.work+=2.6;return 'הכרזת בעצמך: שם, דרגה, סיבה וזמן. מעכשיו מותר להשתמש בכוח סביר, אחרי שיעברו תשע דקות'}],
 ['calmdown',()=>'אני מבקש מכולם לקחת שלושה צעדים אחורה. יש פה אנשים שנלחצים על הגדר.',e=>!!e&&hornOnce('back'+e.id)&&e.warned!==undefined,(g,e)=>{g.spoke['back'+e.id]=g.t;e.work+=2;calm(-.012);return 'השורות הראשונות זזו אחורה'}],
 ['home',()=>'העצרת הסתיימה. תודה לכם. הרכבת והאוטובוסים מחכים בדרך השלום. סעו הביתה בשלום.',e=>game.t>150&&hornOnce('home'),(g,e)=>{g.spoke.home=g.t;lift(g,'spread',2,3);lift(g,'missing',1,2);calm(-.025);if(e)e.work+=1.5;return 'אנשים מתחילים ללכת לכיוון התחנה'}]];
const horn11=(()=>{
 const S={open:false,voice:0,k:0};let shown='',timer=0;
 function draw(){
  if(!S.open)return;const e=hornCase(),l=HORN.filter(q=>q[2](e)).slice(0,3),key=(e?.id||'')+l.map(q=>q[0]).join();if(key===shown)return;shown=key;
  const box=document.createElement('div');box.className='lines';box.append(...l.map(q=>{const b=document.createElement('button');b.textContent=q[1](e);b.dataset.horn=q[0];b.onclick=ev=>{ev.stopPropagation();say_(q,hornCase())};return b}));
  if(!l.length){const p=document.createElement('p');p.textContent='כבר אמרת להם הכול. עכשיו צריך לתת לזה זמן.';box.append(p)}
  const off=document.createElement('button');off.className='down';off.textContent='להוריד את המגפון';off.onclick=ev=>{ev.stopPropagation();close()};micEl.replaceChildren(box,off)
 }
 function say_(q,e){
  const g=game,line=q[1](e);if(q[0]==='easy')g.spoke['easy'+(e?.id||sectorOf(nearNav()))]=g.t;else hornOnce(q[0]);S.voice=clock+3.2+line.length*.055;micEl.hidden=true;shown='';loudspeaker(line,[x+Math.sin(yaw)*.6,y+Math.cos(yaw)*.6]);note('אתה, במגפון: '+line,Math.max(4200,line.length*62));
  const back=q[3](g,e);g.help++;(g.said||(g.said={})).horn=g.t;cache();clearTimeout(timer);const wait=1000*(1.6+line.length*.055);if(e)shout((g.mood??.2)>.62?'anger':'talk',.8,eventPos(e).u,eventPos(e).v);timer=setTimeout(()=>{if(!nowGame()||game!==g)return;note(back,4200);close()},wait)
 }
 function open(){if(S.open||!nowGame()||!game.brief||tablet.up||ride||scope11)return;if(handset.open)handset.hide();stagedAt=null;hideSay();nearEl.classList.remove('on');S.open=true;shown='';micEl.hidden=false;micEl.classList.add('horn');document.body.classList.add('mic');draw();if(soundCtx&&opt.sound)rxClick(soundCtx,master,true)}
 function close(){if(!S.open)return;S.open=false;micEl.hidden=true;micEl.classList.remove('horn');document.body.classList.remove('mic');shown=''}
 function step(){if(!S.open)return;if(!nowGame()||tablet.up||paused()||ride)close();else if(!micEl.hidden)draw()}
 return Object.assign(S,{show:open,hide:close,step})
})();
// while you speak, those in front turn to you
const hearsMe=(a,b,seed)=>horn11.voice>clock&&seed%3!==0&&Math.hypot(a-x,b-y)<19;
