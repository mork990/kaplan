'use strict';
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replaceAll('\r\n','\n');
const kaplanPatch='\n'+['models','movement','audio','street','radio'].map(f=>read(f+'.js')).join('');
const horseGLSL=read('horse.glsl').trimEnd();
function updateKaplan9(source){
 let code=source;
 function one(needle,replacement){
  const i=code.indexOf(needle);
  if(i<0)throw Error('חסר רכיב בגרסה 9 · '+needle.slice(0,40));
  code=code.slice(0,i)+replacement+code.slice(i+needle.length)
 }
 if(!code.includes("kaplan09.")||code.includes("function j10Report("))throw Error('יש לבחור את גרסת הדפדפן המקורית של גרסה 9');
 one('if(walkPose.y<0.){',horseGLSL);
 one('function step(now){listen();',kaplanPatch+'\nfunction step(now){listen();listen10();');
 one('if(nowGame()&&idx!==4&&g.busyGuard<=g.t)escorts.forEach','extraStreet(visible,tf,pv,ps,axl,squad);extraPublic(visible,squad);if(nowGame()&&idx!==4&&g.busyGuard<=g.t)escorts.forEach');
 one("if(!game.brief)speak(", "initRadio();if(!game.brief)speak(");
 one('speak(eventPos(e).name+". "+c[2])','j10Report(e)');
 one('game.busy[i]=9999;',"game.busy[i]=9999;tx10('מפקד',netNames[i]+', קיבלתם את הפנייה באזור '+eventPos(e).name+'?','cmd'+id+i);tx10(netNames[i], 'קיבלנו, בדרך ל'+eventPos(e).name+'. נעדכן כשנגיע.','ok'+id+i);");
 one("say(msg,1);speak(msg);","say(msg,1);tx10(netNames[q.n],'כאן צוות '+netNames[q.n]+'. הגענו ל'+eventPos(e).name+', בודקים עם האנשים במקום.','on'+e.id+q.n);");
 one('g.log.push({id:e.id,',"tx10(e.crew.length?netNames[e.crew[0].n]:'יעל · חפ״ק',(ok?'עדכון מ':'מפקד, עדכון מ')+eventPos(e).name+'. '+c[ok?5:6],'close'+e.id);g.log.push({id:e.id,");
 let a=code.indexOf('function speak(line){'),b=code.indexOf('function voiceState(){',a);
 if(a<0||b<a)throw Error('ממשק הקשר שונה');
 code=code.slice(0,a)+"function speak(line){tx10(line.includes('מתנדבים')||line.includes('אפשר רגע')?'מיכל':'יעל · חפ״ק',line)}\n"+code.slice(b);
 one("function home(){","function home(){if(air){air.reset();air=null}");
 one('function fixtures(a,b){','function fixtures(a,b){if(a>-36.73&&a< -28.2&&b> -5.36&&b< -2.28)return true;');
 one('return r||roadPath(a,b)',"if(r&&r.some((p,i)=>i&&((Math.max(p[0],r[i-1][0])>-36.73&&Math.min(p[0],r[i-1][0])< -28.2&&Math.max(p[1],r[i-1][1])>-5.36&&Math.min(p[1],r[i-1][1])< -2.28)&&!Number.isFinite(pass(r[i-1],p)))))r=null;return r||roadPath(a,b)");
 one('kaplan09.','kaplan10.');
 one("const ok=window.KaplanAudio?.ready?.();","const ok=window.KaplanAudio?.ready?.()||window.speechSynthesis?.getVoices?.().some(v=>/^(he|iw)(-|$)/i.test(v.lang)&&v.localService);");
 one("function voiceState(){","window.speechSynthesis?.addEventListener?.('voiceschanged',voiceState);function voiceState(){");
 one("float flash=pow(max(0.,sin(tick*3.35)),6.);",`
    vec2 q10=P.xy-vec2(-32.5,-3.83);
    float flash=pow(max(0.,sin(tick*3.35)),6.);
    if(road||T==2.){
      vec2 edge10=max(abs(q10)-vec2(3.68,1.07),vec2(0.));
      col*=1.-.79*exp(-dot(edge10,edge10)*2.98);
      vec2 beam10=vec2(q10.x+6.1,(abs(q10.y)-.9)*2.15);
      col+=vec3(.41,.35,.245)*exp(-dot(beam10,beam10)*.135)*night;
    }
    vec3 blue10=P-vec3(-35.62,-3.83,3.9);
    col+=vec3(.061,.213,.59)*(.17+.83*flash)*exp(-dot(blue10,blue10)*.115)*night;
 `);
 one('</style>',`#v10Tx{line-height:1.34!important}
 @media(orientation:portrait){#v10Tx{bottom:262px!important;max-width:89vw!important}}
 body.shift.right #v10Tx{left:2%;right:auto!important}
 @media(max-height:430px){#v10Tx{bottom:27%!important;max-width:46vw!important;font-size:12px!important;padding:6px 10px!important}}
 </style>`);
 return code.replace('KAPLAN <b>09','KAPLAN <b>10').replace('לילה בקפלן • מפקד האירוע','לילה בקפלן • 10');
}


module.exports=updateKaplan9;
if(require.main===module){
 const html=updateKaplan9(fs.readFileSync(process.argv[2],'utf8'));
 fs.writeFileSync(process.argv[3],html);
}
