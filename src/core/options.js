 let opt={quality:true,smooth:true,wet:false,gather:true,animate:true,padRight:false,reverseWalk:false,reverseLook:false};
 try{const kept=JSON.parse(localStorage.getItem('kaplanControls2')||'{}');if(kept.look!==3)delete kept.wet;Object.assign(opt,kept)}catch{}opt.look=3;      // the dry road is new: a choice stored before it does not count
 opt.sound=false;function options(){
 $('sound').textContent='צלילי רחוב  ·  '+(opt.sound?'פעילים':'כבויים');
 $('quality').textContent='איכות  ·  '+(opt.quality?'גבוהה':'חסכונית');
 $('smooth').textContent='תנועה  ·  '+(opt.smooth?'חלקה (60)':'חוסכת סוללה (30)');pace60.smooth=opt.smooth;pace60.fine=opt.quality;
 $('weather').textContent='כביש  ·  '+(opt.wet?'אחרי הגשם':'יבש');
 $('gather').textContent='קהל ברחבה  ·  '+(opt.gather?'מוצג':'מוסתר');
 $('motion').textContent='הנפשה  ·  '+(opt.animate?'פעילה':'עצורה');
 $('hand').textContent='אגודל ההליכה  ·  '+(opt.padRight?'ימין':'שמאל');
 $('revwalk').textContent='כיוון ההליכה  ·  '+(opt.reverseWalk?'הפוך':'רגיל');
 $('revlook').textContent='כיוון המבט  ·  '+(opt.reverseLook?'הפוך':'רגיל');
 try{localStorage.setItem('kaplanControls2',JSON.stringify(opt))}catch{}
 }
 options();for(let [id,key] of Object.entries({quality:'quality',smooth:'smooth',weather:"wet",gather:'gather',motion:'animate',hand:'padRight',revwalk:'reverseWalk',revlook:'reverseLook'}))$(id).onclick=()=>{opt[key]=!opt[key];options();if(id==="gather")shadowPass();if(id==="quality")size();dirty=true};
let x,y,z,yaw,pitch,idx=0,night=0,look=null,stick=null,mx=0,my=0,k={},dirty=true,previous=0,history=null;
 let aerial=false,zoom11=1;const zoomNow=()=>Math.min(1,zoom11);const lens11=asp=>Math.max(.581,Math.min(.94,.885/asp))*zoom11;      // the view narrows a little when somebody talks to you
 function choose(i){
  if(nowGame()&&game.loc&&i!==game.loc[5])return;for(const [j,b] of [...$('opts').children].entries())b.classList.toggle('active',j===i);
  idx=i;[x,y,z,yaw,pitch]=views[i];z=eyeLevel(x,y);$('menu').close();dirty=true;reset()}
 names.forEach((s,i)=>{const b=document.createElement('button');b.textContent=s;b.hidden=i===4;b.onclick=()=>{choose(i);tablet.lower()};$('opts').appendChild(b)});
 async function toggleFull(){try{if(document.fullscreenElement)await document.exitFullscreen();else{await document.documentElement.requestFullscreen();await screen.orientation?.lock?.('landscape')}}catch{}}
 // the page keeps its size while you look at the street; the picture inside it may get lighter without a flicker, and the page follows when nobody looks
 function size(){
  const far=!!night11&&night>.3&&opt.quality,shape=innerWidth+'x'+innerHeight+far+opt.quality,looks=mode!=='home'&&mode!=='result'&&!tablet?.up&&!paused();if(!pageScale||shape!==pageShape||!looks||!far)pageScale=resScale;pageShape=shape;
  const fit=k=>Math.min(3,devicePixelRatio,Math.sqrt((opt.quality?1370000*k*k:570000)/(innerWidth*innerHeight))),dpi=fit(pageScale),d=fit(resScale),W=Math.round(innerWidth*dpi),H=Math.round(innerHeight*dpi);picW=Math.round(innerWidth*d);picH=Math.round(innerHeight*d);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}gl.viewport(0,0,cv.width,cv.height);dirty=true}
