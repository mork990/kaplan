let around=1,warmAt=0;
function feelHeat(now){warmAt=now;try{const m=/heat (\d) ([\d.]+)/.exec(window.KaplanAudio?.phone?.()||'');if(m){pace60.heat(+m[1],+m[2],now);meter11.heat=m[2]}}catch{}}
// behind a raised tablet, and before a shift, the street is a backdrop
const resting=()=>mode==='home'||mode==='result'||paused()||tablet.up&&!gear?.state.moving;
function step(now){
 requestAnimationFrame(step);pace60.tick(now);if(bench11.busy)return;
 // nothing is worked out for a beat of the screen that gets no picture; the page of a raised tablet is still kept fresh
 if(!still&&!(resting()?now-previous>=13.2:pace60.due(now,false)))return;
 deskStep(now);listen();listen10();let dt=Math.min(.085,(now-previous)/1000);previous=now;
 updateGame(dt,now);airMove(paused()?0:dt);motion(dt);rideStep(dt);
 // with the tablet up you stand still or keep to the path you already chose; the street never stops
 if(!(mode==='home'||mode==='result'||paused())&&!tablet.up&&!ride){if(scope11&&(mx||my||k.KeyW||k.KeyS||k.KeyA||k.KeyD))scope(false);
 const a=mx+(k.KeyD||0)-(k.KeyA||0),b=my*(opt.reverseWalk?-1:1)+(k.KeyW||0)-(k.KeyS||0);
 if(a||b||k.ArrowRight||k.ArrowLeft||k.ArrowUp||k.ArrowDown){
 yaw+=1.7*dt*((k.ArrowRight||0)-(k.ArrowLeft||0));pitch=Math.max(-1.2,Math.min(1.3,pitch+dt*((k.ArrowUp||0)-(k.ArrowDown||0))));
 const l=Math.hypot(a,b),r=dt*(k.ShiftLeft||l>.96&&stick!==null?4.6:2.9)*Math.min(1,l)/Math.max(.001,l),dx=(b*Math.sin(yaw)+a*Math.cos(yaw))*r,dy=(b*Math.cos(yaw)-a*Math.sin(yaw))*r;
 const free=(a,b)=>{const g=horseGap(a,b);return ground(a,b)&&(g>=1||g>horseGap(x,y))&&(!nowGame()||!carAt(a,b)||carAt(x,y))};
 // a table or a kerb in the way is walked around, not stopped at
 for(let m=0;m<4;m++){const X=x,Y=y;if(free(x+dx/4,y))x+=dx/4;if(free(x,y+dy/4))y+=dy/4;const want=(dx*dx+dy*dy)/16;if(want>1e-9&&(x-X)*dx/4+(y-Y)*dy/4<want*.55){for(const q of [.5,-.5,.95,-.95,1.35,-1.35,1.6,-1.6]){const a=q*around,c=Math.cos(a),s=Math.sin(a),u=X+(dx*c-dy*s)/4,v=Y+(dx*s+dy*c)/4;if(free(u,v)){x=u;y=v;if(q<0)around=-around;break}}}}
 z+=(eyeLevel(x,y)-z)*Math.min(1,dt*22);dirty=true}
 }
 if(Math.abs(eyeLevel(x,y)-z)>.002){z+=(eyeLevel(x,y)-z)*Math.min(1,dt*21);dirty=true}
 if(opt.animate&&!still&&!document.hidden){clock+=dt;dirty=true}
 {const want=scope11?LENS11:nowGame()&&!tablet.up&&!ride&&(stagedAt||atLiaison()&&!mx&&!my&&!travel)?.74:1;if(Math.abs(want-zoom11)>.002){zoom11+=(want-zoom11)*Math.min(1,dt*(scope11||zoom11<.62?8:3.4));dirty=true}else zoom11=want}
 document.body.classList.toggle('talking',!sayEl.hidden&&!sayEl.classList.contains('radio'));
 if(gear?.state.moving)dirty=true;
 const rest=resting();if(now-warmAt>15000)feelHeat(now);
 if(dirty&&(still||pace60.due(now,rest))){refreshSpot();const t=performance.now();card.begin();draw();card.end();lastDraw=now;const d=pace60.drew(now,rest||document.hidden);if(mode!=='home')meter11.frame(d,performance.now()-t,rest)}tablet.frame()}
 function reset(){stick=look=null;mx=my=0;k={};touch11.stick=touch11.tap=null}
 window.onkeydown=e=>{if(e.repeat&&e.code!=='Tab')return;if(e.code==='Tab'||e.code==='KeyM'){e.preventDefault();tablet.up?tablet.lower():tablet.raise();return}if(e.code==='Escape'){if(!window.androidBack()&&tablet.up)tablet.lower();return}if(paused()||tablet.up)return;if(e.code==='KeyR'){handset.open?handset.hide():handset.show();return}if(e.code==='KeyB'){scope(!scope11);return}if(e.code==='KeyG'){horn11.open?horn11.hide():horn11.show();return}k[e.code]=1};window.onkeyup=e=>k[e.code]=0;window.onblur=reset;window.onresize=size;cv.onwebglcontextlost=e=>{e.preventDefault()};cv.onwebglcontextrestored=()=>location.reload();
try{night11=await createNight();gear=await createGear()}catch(e){console.warn('night renderer unavailable',e)}
 pace60.start(1);shadowPass();home();draw();await bench11.first();tablet.frame();$('load').remove();requestAnimationFrame(step);console.log('ready',count/3,gl.getError())
}
boot().catch(e=>{console.error(e,e.stack);$('load').textContent='לא ניתן לטעון את המפה. '+e.message})
