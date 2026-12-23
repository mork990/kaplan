const openingPlan=[
 ['משפחות בקהל','נקים נקודת מפגש למשפחות שנפרדו בקהל.','family','איש הקשר של המשפחות כבר מחכה לסדרן.'],
 ['מעבר נגיש','נמנה סדרנית שתלווה מבקרים שזקוקים לעזרה במעבר.','access','הסדרנית כבר בקשר עם המשפחה.'],
 ['סיוע למי שמרגיש רע','נחבר את המתנדבים לצוות הרפואה לפני שהרחוב יתמלא.','medical','המתנדבים מדווחים ישירות לצוות הרפואה.']
];
function atLiaison(){
 return nowGame()&&game.brief&&game.t<0&&game.prep===undefined&&Math.hypot(x+47.51,y-6.47)<4.55
}
function meet(){
 if(!atLiaison())return;
 stopWalk();refresh();
 sheet('רחוב קפלן  /  שיחה עם מיכל, נציגת המארגנים','<h2>יש לנו עוד שני מתנדבים פנויים</h2><p>עוד מעט יגיעו שאר המשפחות. במה כדאי להשקיע את הזמן שנשאר לנו עד תחילת העצרת?</p>'+openingPlan.map(([title,detail],i)=>'<button class="decision" id="plan'+i+'">'+title+'<small>'+detail+'</small></button>').join('')+'<p class="thin">תיאום מראש יקצר את זמן הטיפול בקריאה שקשורה לבחירה שלך.</p>','meet');
 openingPlan.forEach(([title,detail],i)=>$('plan'+i).onclick=()=>{
  game.prep=i;closeRadio();cache();refresh();say('מיכל · '+detail,1);speak(detail)
 })
}
$('liaison').onclick=meet;
let lean=0,stride=0,walkX,walkY;
function motion(dt){
 let len=Math.hypot(x-walkX,y-walkY);walkX=x;walkY=y;
 let step=Number.isFinite(len)&&len<1.4&&nowGame()&&opt.animate?len:0;
 stride+=step*4.16;
 lean+=(clamp(step/Math.max(.01,dt*2.85))-lean)*clamp(9*dt);
}
let resScale=1,pressure=0;
function budget(ms){
 if(!nowGame()||paused()||still||!opt.quality||document.hidden||ms>300||ms<4)return;
 pressure=clamp(pressure+(ms>46?1:ms<28?-.4:0),-34,26);
 if(pressure>=26&&resScale>.681){resScale=Math.max(.68,resScale-.105);pressure=0;size()}
 if(pressure<=-34&&resScale<1){resScale=Math.min(1,resScale+.05);pressure=0;size()}
}
