const decisions={
 press:['הצלמת מבקשת להמשיך לשדר','הסדרנים מבקשים לדבר איתך על המשך הסיקור. איך תסייע לצוות?',['תיאום ליווי דרך הקשר','הפמליה עסוקה ל־15 שניות. הסיכון המיידי קטן.'],['תיאום משותף עם הסדרנים','נוסף זמן לטיפול. האמון יעלה אם האירוע ייפתר.']],
 march:['הקהל מתחיל לנוע','המארגנים מציעים להישאר איתך בקשר לאורך הצעדה. במקביל מתקבלות פניות ממשפחות שמבקשות לצאת.',['לתאם ליווי למשפחות','הפמליה עסוקה ל־15 שניות. הקריאה הנוכחית מתקדמת מהר.'],['לשמור על קשר עם המארגנים','נוסף זמן להידברות ולקריאות הבאות בירידות.']],
 road:['שתי פניות בקשר','נציגי הנהגים והמארגנים מבקשים שתשמע את שניהם. הדיווחים משני הכיוונים מצטברים.',['לעלות לשיחה בקשר','הפמליה עסוקה ל־15 שניות. הסיכוי לסיים את העימות כאן גדל.'],['לשתף את נציגי שתי הקבוצות','הטיפול המקומי יתארך, אך יתווסף זמן לאירוע הבא בצפון.']]
};
function choice(e){
 let d=decisions[e.id];
 sheet('החלטת מפקד  /  '+eventPos(e).name,'<h2>'+d[0]+'</h2><p>'+d[1]+'</p>'+[0,1].map(i=>'<button class="decision" id="path'+i+'">'+d[2+i][0]+'<small>'+d[2+i][1]+'</small></button>').join('')+'<p class="thin">השעון עצור · עדיין אפשר לשלוח צוותים לאחר הבחירה.</p>','choice');
 $('closeSheet').hidden=true;
 for(let i=0;i<2;i++)$('path'+i).onclick=()=>{
  e.path=i;game.decisions.push([e.id,i]);
  if(i===0){e.work+=12;e.assisted=true;game.busyGuard=game.t+15*pace;game.support=(game.support||0)+1}
  else{e.end+=9;e.span+=9;if(e.id!=='press')game.bridge+=5;else e.goodwill=true}
  closeRadio();cache();refresh();say(i===0?'הפמליה מלווה את הפנייה':'התיאום אושר. נוסף זמן לטיפול',1)
 }
}
function speak(line){
 if(opt.sound&&read('voice',true)&&window.KaplanAudio)try{window.KaplanAudio.say(line)}catch{}
}
function voiceState(){
 const ok=window.KaplanAudio?.ready?.();
 $('voice').textContent='הקראה בעברית · '+(ok?(read('voice',true)?'פעילה':'כבויה'):'אין קול מקומי');
 $('voice').disabled=!ok
}
$('voice').onclick=()=>{write('voice',!read('voice',true));voiceState()};
$('settings').addEventListener('click',voiceState);
panel.oncancel=e=>{if(panel.dataset.page==='choice')e.preventDefault()};
function smoke(){
 const el=$('smokeFx'),e=game.open.find(t=>t.id==='smoke');
 if(!e||dist(e)>55){el.hidden=true;return}
 let p=eventPos(e),sx=p.u+1-x,sy=p.v-y,sz=p.w-z,F=sx*Math.sin(yaw)+sy*Math.cos(yaw),B=F*Math.cos(pitch)+sz*Math.sin(pitch);
 el.hidden=B<.2;if(el.hidden)return;
 let h=Math.max(.581,Math.min(.94,.885/(cv.width/cv.height)));
 el.style.left=innerWidth/2+innerHeight*(sx*Math.cos(yaw)-sy*Math.sin(yaw))/(2*h*B)+'px';
 el.style.top=innerHeight*(.5-(sz*Math.cos(pitch)-F*Math.sin(pitch))/(2*h*B))+'px';el.style.width=clamp(innerHeight/B*1.8,22,222)+'px'
}
