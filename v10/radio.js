const netNames=['רפואה','קהילה','סיור','סיוע בדרכים','ליווי','תחבורה'];
function initRadio(){
 if(air)air.reset();
 let rx=document.getElementById('v10Tx');
 if(!rx){
  rx=document.createElement('button');rx.id='v10Tx';rx.dir='rtl';
  rx.style.cssText='position:absolute;bottom:24%;right:2%;max-width:min(360px,54vw);color:#f2f8ff;text-align:right;background:#0b192af2;border:1px solid #40717b;border-radius:12px;padding:9px 13px;z-index:5;pointer-events:auto;font:14px Arial;display:none';
  $('hud').append(rx);
  let logBtn=document.createElement('button');logBtn.textContent='יומן קשר';logBtn.id='rxlog10';$('tools8').append(logBtn);
  logBtn.onclick=rx.onclick=()=>{
   sheet('קשר  /  תמליל המשמרת','<h2>שידורים אחרונים</h2><div id="allRx10"></div><button class="main" id="endRx10">חזרה למשמרת</button>','log');
   for(let m of air.log.slice(-32).reverse()){
    let a=document.createElement('p');a.textContent=m.at+'  ·  '+m.who+'  /  '+m.line;$('allRx10').append(a)
   }
   $('endRx10').onclick=closeRadio
  }
 }
 air=createNet({
  log:game.netLog||(game.netLog=[]),
  show(m){
   rx.style.display=m?'block':'none';if(!m)return;
   rx.replaceChildren();let header=document.createElement('b');header.style.cssText='display:block;color:#80d8c8;font-size:12px;margin-bottom:4px';header.textContent='▮▮▮  '+m.who+'  ·  '+m.at;
   rx.append(header,document.createTextNode(m.line))
  },
  click(on){if(opt.sound)rxClick(soundCtx,master,on)},
  talk(m){
   if(!opt.sound||!read('voice',true))return;
   try{if(window.KaplanAudio?.ready?.())window.KaplanAudio.say(m.line);else webVoice(m)}catch{}
  },
  speaking(){return !!window.speechSynthesis?.speaking},
  stop(){window.speechSynthesis?.cancel?.()}
 })
}
function tx10(who,line,tag='',urgent=0){
 if(!nowGame())return;if(!air)initRadio();
 air.send(who,line,minutes(game.t),tag,urgent)
}
function listen10(){
 if(!nowGame()||document.hidden)return;
 if(air)air.step(performance.now());
 if(!opt.sound||!soundCtx||paused())return;
 let n=Math.floor(clock*4);
 if(n===beatId)return;beatId=n;
 let [a,b]=pathHorse(n%3,clock),dist=Math.hypot(a-x,b-y);
 hoofBeat(soundCtx,master,Math.exp(-dist*.18),Math.sin(Math.atan2(a-x,b-y)-yaw),n%4)
}
function j10Report(e){
 let p=eventPos(e).name;
 let rows={
 family:'סדרן עם ילד ליד מעבר החצייה. האבא מחפש אותו. מי פנוי לעזור?',
 access:'אישה בכיסא גלגלים לא מצליחה לצאת מהרחבה. מבקשת ליווי.',
 faint:'יש פה בחור שמרגיש לא טוב. חברים שלו איתו ומחכים לצוות רפואי.',
 water:'שתי נשים מדווחות על חולשה. המתנדבים ביקשו עזרה.',
 press:'צוות צילום מדווח על דחיפות. אני בודקת אם מישהו נפגע.',
 driver:'נהג ביקש עזרה ליד הרכב שלו. יש דיווח על שמשה שבורה.',
 march:'המארגנים מבקשים לדבר איתך לפני היציאה לצעדה.',
 ramp:'הגיע דיווח על אנשים ליד נתיב נסיעה. עדיין מחכים לאימות.',
 road:'יש דיווח על חסימה. כמה נהגים פונים אלינו במקביל.',
 rumor:'אנשים חוזרים לאחור. שמעו שהעצרת בוטלה. צריך אישור מהמארגנים.',
 queue:'בכניסה לתחנה מצטבר תור. אנשים שואלים איך חוזרים הביתה.',
 north:'כמה משפחות מבקשות לצאת מהצפיפות. יש ויכוח עם נהגים בסמוך.',
 traffic:'התנועה עומדת. אחד הנציגים מבקש לדבר איתנו.',
 injured:'דיווח על אדם שנפל. אזרחים איתו, מבקשים צוות רפואי.',
 last:'המארגנים מתקפלים. יש כאן כמה אנשים שלא מוצאים את החברים שלהם.',
 smoke:'רואים עשן בסביבה. ממתינים לעדכון מהמקום.'
 };
 tx10('יעל · חפ״ק','מפקד, כאן יעל. דיווח מאזור '+p+'. '+(rows[e.id]||cases[e.id][2]+'. מי מקבל?'),'open'+e.id,['injured','faint','smoke','water','road'].includes(e.id)?1:0)
}
