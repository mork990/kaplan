// The commander's hands and tablet. The picture on the screen is ordinary page content, laid exactly over the glass.
const gearInfo=@@file:assets/gear/gear.json@@,gearRaw="@@b64:assets/gear/gear.gz@@",gearHands="data:image/webp;base64,@@b64:assets/gear/hands.webp@@";
let gear=null;
async function createGear(){
 const bytes=await gunzip(gearRaw),info=gearInfo,T2=gl.TEXTURE_2D,U={hand:25,face:26};
 const prog=shader(uniforms+`@@file:src/shaders/night/gear.vert@@`,uniforms+nightLight+nightSkyGl+`@@file:src/shaders/night/gear.frag@@`);
 const L=Object.fromEntries(['eye','front','up','side','turn','off','lens','fitg','handTex','faceTex','screenRgb','lit','ldr','tick','led','expo','volA','volB','volH','farMap','skyTex','beacon[0]','beaconRgb[0]'].map(k=>[k,gl.getUniformLocation(prog,k)]));
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);const vb=info.verts*18,B=(t,d)=>{gl.bindBuffer(t,gl.createBuffer());gl.bufferData(t,d,gl.STATIC_DRAW)};
 B(gl.ARRAY_BUFFER,new Uint8Array(bytes,0,info.verts*16));gl.vertexAttribPointer(0,3,gl.SHORT,true,16,0);gl.vertexAttribPointer(1,2,gl.UNSIGNED_BYTE,false,16,6);gl.vertexAttribPointer(2,4,gl.BYTE,true,16,8);gl.vertexAttribPointer(3,2,gl.UNSIGNED_SHORT,true,16,12);for(let i=0;i<4;i++)gl.enableVertexAttribArray(i);
 B(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(bytes,info.verts*16,info.indices*4));gl.bindVertexArray(null);
 const pic=await img(gearHands),face=document.createElement('canvas');face.width=face.height=256;let lcdShown='';const fc=face.getContext('2d',{willReadFrequently:true});
 const tex=(u,src)=>{gl.activeTexture(gl.TEXTURE0+u);const q=gl.createTexture();gl.bindTexture(T2,q);gl.texImage2D(T2,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(T2);gl.texParameteri(T2,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(T2,gl.TEXTURE_MAG_FILTER,gl.LINEAR);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T2,p,gl.CLAMP_TO_EDGE);return q};
 let shown='';function clockFace(s){
  fc.fillStyle='#05070a';fc.fillRect(0,0,256,128);fc.fillStyle='#9fe8c4';fc.textAlign='center';fc.textBaseline='middle';fc.direction='ltr';fc.font='bold 74px "Courier New",monospace';fc.fillText(s,128,66,236);fc.font='bold 18px Arial';fc.fillStyle='#5b8f7c';fc.fillText('SAT 12-12',128,113);
  fc.fillStyle='#c9ccce';fc.fillRect(0,128,256,64);fc.fillStyle='#15181c';fc.font='bold 40px Arial';fc.direction='rtl';fc.fillText('חפ״ק 01',128,162)
 }
 // the small screen of the radio: channel, and who is speaking
 function lcdFace(t,sub){fc.fillStyle='#0b1410';fc.fillRect(0,192,256,64);fc.fillStyle='#b9f5cf';fc.direction='ltr';fc.textBaseline='middle';fc.textAlign='left';fc.font='bold 27px "Courier New",monospace';fc.fillText(t,12,211,232);fc.font='bold 20px Arial';fc.direction='rtl';fc.textAlign='right';fc.fillStyle='#7fcf9e';fc.fillText(sub,246,240,232)}
 clockFace('20:30');lcdFace('CH 1  NET','מוכן');tex(U.hand,pic);const faceTex=tex(U.face,face);
 gl.useProgram(prog);for(const [k,u] of [['volA',9],['volB',10],['volH',11],['farMap',30],['skyTex',2],['handTex',U.hand],['faceTex',U.face]])gl.uniform1i(L[k],u);
 // --- how it is held
 const s={hide:0,lift:0,v:0,up:false,shake:0,r:0,rv:0,rh:0,rbox:null,led:0,swayX:0,swayY:0,ly:0,lp:0,portrait:false,quad:null};
 const mul=(a,b)=>{const o=[];for(let c=0;c<3;c++)for(let r=0;r<3;r++)o[c*3+r]=a[r]*b[c*3]+a[3+r]*b[c*3+1]+a[6+r]*b[c*3+2];return o};
 function place(dt){
  const now=game?minutes(game.t):'20:30',rx=air?.current,lcd=handset.lcd()+'|'+(handset.on?'משדר':rx&&!rx.quiet&&!rx.own?rx.who.split(' · ')[0]:'מוכן');if(now!==shown||lcd!==lcdShown){shown=now;lcdShown=lcd;clockFace(now);lcdFace(...lcd.split('|'));const old=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0+U.face);gl.bindTexture(T2,faceTex);gl.texImage2D(T2,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,face);gl.generateMipmap(T2);gl.activeTexture(old)}
  const asp=cv.width/cv.height;s.portrait=asp<.85;
  const w=s.up?11:9.5,a=w*w*((s.up?1:0)-s.lift)-2*w*s.v;s.v+=a*dt;s.lift+=s.v*dt;if(Math.abs(s.v)<.002&&Math.abs((s.up?1:0)-s.lift)<.002){s.lift=s.up?1:0;s.v=0}s.moving=s.v!==0||s.shake>0;{const w=!s.up&&(ride||talking11()||handset.open||horn11.open||!sayEl.hidden&&sayEl.childElementCount>2||zoom11<.62||innerWidth<innerHeight&&nowGame()&&game.ask)?1:0;if(Math.abs(w-s.hide)>.003){s.hide+=(w-s.hide)*Math.min(1,dt*6.5);s.moving=true}else s.hide=w}      // face to face the tablet comes down
  const dy=Math.atan2(Math.sin(yaw-s.ly),Math.cos(yaw-s.ly)),dp=pitch-s.lp;s.ly=yaw;s.lp=pitch;s.swayX+=(clamp(-dy*1.1,-.05,.05)-s.swayX)*Math.min(1,dt*9);s.swayY+=(clamp(dp*.9,-.04,.04)-s.swayY)*Math.min(1,dt*9);
  s.shake=Math.max(0,s.shake-dt*1.9);
  const e=s.lift,k=e*e*(3-2*e),mix=(a,b)=>a+(b-a)*k,hw=s.portrait?info.screen[1]:info.screen[0],hh=s.portrait?info.screen[0]:info.screen[1];
  const h=Math.max(.581,Math.min(.94,.885/asp)),D=mix(s.portrait?.50:.44,.34);
  // zoom so that the lit screen fills the view when raised
  const full=Math.max(hh/(.815*.34),hw/((s.portrait?.90:.80)*.34*asp)),g=mix(h,full);
  const br=Math.sin(clock*1.25),bob=lean*Math.sin(stride*2),bob2=lean*Math.sin(stride),z_=s.shake*s.shake;
  const ox=s.swayX*mix(1,.25)+bob2*mix(.006,.0012)+z_*.0025*Math.sin(clock*88),oy=mix((s.portrait?-.285:-.228)-pitch*.17,s.portrait?-.004:-.006)+s.swayY*mix(1,.2)+bob*mix(.007,.0016)+br*mix(.0016,.0007)+z_*.0022*Math.sin(clock*97)-s.hide*(s.portrait?.42:.22);
  const tilt=mix(-.86,-.115)+br*.004+s.swayY*.4,roll=s.swayX*.5+bob2*.012*mix(1,.3)+mix(.035,.006),turnY=s.swayX*mix(1.1,.5);
  const X=[1,0,0,0,Math.cos(tilt),Math.sin(tilt),0,-Math.sin(tilt),Math.cos(tilt)],Z=[Math.cos(roll),Math.sin(roll),0,-Math.sin(roll),Math.cos(roll),0,0,0,1],Y=[Math.cos(turnY),0,-Math.sin(turnY),0,1,0,Math.sin(turnY),0,Math.cos(turnY)];
  s.turn=mul(Z,mul(Y,X));s.off=[ox,oy,D];s.lens=[g*asp,g];s.lit=[hw,hh];s.k=k;
  const at=(X_,Y_)=>{const t=s.turn,Z_=info.screen[2],a=t[0]*X_+t[3]*Y_+t[6]*Z_+ox,b=t[1]*X_+t[4]*Y_+t[7]*Z_+oy,c=D-(t[2]*X_+t[5]*Y_+t[8]*Z_);return [(a/(c*g*asp)*.5+.5)*innerWidth,(.5-b/(c*g)*.5)*innerHeight]};
  // the radio: clipped to the vest, only its head in view, until you take it in your hand
  {const on=handset.open?1:0,w2=10,a2=w2*w2*(on-s.r)-2*w2*s.rv;s.rv+=a2*dt;s.r+=s.rv*dt;if(Math.abs(s.rv)<.002&&Math.abs(on-s.r)<.002){s.r=on;s.rv=0}else s.moving=true;
   const out=s.up||mode!=='play'||!game?.brief||zoom11<.62||horn11.open||ride||!on&&(!sayEl.hidden||s.portrait&&talking11())?1:0;if(Math.abs(out-s.rh)>.003){s.rh+=(out-s.rh)*Math.min(1,dt*7);s.moving=true}else s.rh=out;
   const q=s.r*s.r*(3-2*s.r),m=(a,b)=>a+(b-a)*q,d=m(s.portrait?.42:.35,s.portrait?.30:.225),V_=h*d,U_=V_*asp,px=m(U_*(s.portrait?.885:.875),U_*(s.portrait?.42:.60))+s.swayX*.7+bob2*.004,py=m(-V_-(s.portrait?.012:.043),s.portrait?-V_*.34:-V_*.17)+s.swayY*.7+bob*.005+br*.0012-s.rh*.16-(on?0:pitch*.05);
   const t1=m(-.42,-.10)+br*.005,t2=m(-.30,-.20)+s.swayX,t3=m(-.10,.05)+bob2*.012,X1=[1,0,0,0,Math.cos(t1),Math.sin(t1),0,-Math.sin(t1),Math.cos(t1)],Z1=[Math.cos(t3),Math.sin(t3),0,-Math.sin(t3),Math.cos(t3),0,0,0,1],Y1=[Math.cos(t2),0,-Math.sin(t2),0,1,0,Math.sin(t2),0,Math.cos(t2)];
   s.rturn=mul(Z1,mul(Y1,X1));s.roff=[px,py,d];s.rlens=[h*asp,h];const sx=(px/U_*.5+.5)*innerWidth,sy=(.5-py/V_*.5)*innerHeight,u=innerHeight/(2*V_);s.rbox=s.rh>.5?null:[sx-.045*u,sy-.155*u,sx+.045*u,sy+.07*u]}
  // the field glasses hang on the other side, eyepieces up
  {const out=s.up||mode!=='play'||!game?.brief||scope11||zoom11<.62||handset.open||horn11.open||ride||!sayEl.hidden||s.portrait&&talking11()?1:0;if(Math.abs(out-(s.gh??1))>.003){s.gh=(s.gh??1)+(out-(s.gh??1))*Math.min(1,dt*7);s.moving=true}else s.gh=out;
   const d=.36,V_=h*d,U_=V_*asp,px=-U_*(s.portrait?.86:.885)+s.swayX*.7+bob2*.005,py=-V_-.012+s.swayY*.7+bob*.006+br*.0012-s.gh*.15-pitch*.05,t1=-1.12+.05*s.swayY+br*.006,t2=.22+s.swayX,t3=-.10+bob2*.03,X1=[1,0,0,0,Math.cos(t1),Math.sin(t1),0,-Math.sin(t1),Math.cos(t1)],Z1=[Math.cos(t3),Math.sin(t3),0,-Math.sin(t3),Math.cos(t3),0,0,0,1],Y1=[Math.cos(t2),0,-Math.sin(t2),0,1,0,Math.sin(t2),0,Math.cos(t2)];
   s.gturn=mul(Y1,mul(Z1,X1));s.goff=[px,py,d];const sx=(px/U_*.5+.5)*innerWidth,u=innerHeight/(2*V_);s.gbox=s.gh>.5?null:[sx-.07*u,innerHeight-.075*u,sx+.07*u,innerHeight+40]}
  // the megaphone comes up from below to your mouth; you look over it
  {const on=horn11.open?1:0,w2=9,a2=w2*w2*(on-(s.m||0))-2*w2*(s.mv||0);s.mv=(s.mv||0)+a2*dt;s.m=(s.m||0)+s.mv*dt;if(Math.abs(s.mv)<.002&&Math.abs(on-s.m)<.002){s.m=on;s.mv=0}else s.moving=true;
   if(s.m>.004){const q=s.m*s.m*(3-2*s.m),d=s.portrait?.62:.53,V_=h*d,U_=V_*asp,talk=horn11.voice>clock?1:0,px=U_*(s.portrait?.20:.34)+s.swayX*.6+bob2*.004,py=-V_*(s.portrait?.60:.70)-.050-(1-q)*.34+s.swayY*.6+bob*.004+br*.0012+talk*.0011*Math.sin(clock*23),t1=.10+(1-q)*.7+br*.004-s.swayY*.3,t2=-.16+s.swayX*1.2,t3=.03+bob2*.012,X1=[1,0,0,0,Math.cos(t1),Math.sin(t1),0,-Math.sin(t1),Math.cos(t1)],Z1=[Math.cos(t3),Math.sin(t3),0,-Math.sin(t3),Math.cos(t3),0,0,0,1],Y1=[Math.cos(t2),0,-Math.sin(t2),0,1,0,Math.sin(t2),0,Math.cos(t2)];
    s.mturn=mul(Z1,mul(Y1,X1));s.mhand=mul(s.mturn,[0,0,1,0,1,0,-1,0,0]);s.moff=[px,py,d]}}
  s.quad=[at(-hw,hh),at(hw,hh),at(hw,-hh),at(-hw,-hh)]
 }
 function draw(day,sn,cs,sp,cp,bp,br){
  const old=gl.getParameter(gl.VERTEX_ARRAY_BINDING);gl.useProgram(prog);gl.uniform3f(L.eye,x,y,z);gl.uniform3f(L.front,sn*cp,cs*cp,sp);gl.uniform3f(L.up,-sn*sp,-cs*sp,cp);gl.uniform3f(L.side,cs,-sn,0);
  gl.uniformMatrix3fv(L.turn,false,s.turn);gl.uniform3fv(L.off,s.off);gl.uniform2fv(L.lens,s.lens);gl.uniform2fv(L.lit,s.lit);gl.uniform1f(L.ldr,day?1:0);gl.uniform1f(L.tick,clock);gl.uniform1f(L.led,s.led);gl.uniform1f(L.expo,EXPOSURE);const b=.55+.45*s.k;gl.uniform3f(L.screenRgb,.40*b,.50*b,.58*b);
  if(bp){gl.uniform4fv(L['beacon[0]'],bp);gl.uniform3fv(L['beaconRgb[0]'],br)}
  gl.bindVertexArray(vao);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);if(day)gl.clear(gl.DEPTH_BUFFER_BIT);else gl.depthRange(0,.02);
  const [ho,hc]=info.runs.hand,[wo,wc]=info.runs.watch,[to,tc]=info.runs.tablet,slide=s.portrait?info.a-info.h:0;
  gl.uniform4f(L.fitg,1,0,s.portrait?1:0,0);gl.drawElements(gl.TRIANGLES,tc,gl.UNSIGNED_INT,to*4);
  for(const m of [1,-1]){gl.uniform4f(L.fitg,m,m*slide,0,0);gl.drawElements(gl.TRIANGLES,hc,gl.UNSIGNED_INT,ho*4);if(m>0)gl.drawElements(gl.TRIANGLES,wc,gl.UNSIGNED_INT,wo*4)}
  if((s.gh??1)<.99&&s.goff){const [go,gc]=info.runs.glass;gl.uniformMatrix3fv(L.turn,false,s.gturn);gl.uniform3fv(L.off,s.goff);gl.uniform2fv(L.lens,s.rlens);gl.uniform3f(L.screenRgb,0,0,0);gl.uniform4f(L.fitg,1,0,0,0);gl.drawElements(gl.TRIANGLES,gc,gl.UNSIGNED_INT,go*4)}
  if(s.rh<.99&&s.roff){const [no,nc]=info.runs.hand1,[ro,rc]=info.runs.radio;gl.uniformMatrix3fv(L.turn,false,s.rturn);gl.uniform3fv(L.off,s.roff);gl.uniform2fv(L.lens,s.rlens);gl.uniform3f(L.screenRgb,0,0,0);gl.uniform1f(L.led,handset.on?2:handset.rx?1:0);
   gl.uniform4f(L.fitg,1,0,0,0);gl.drawElements(gl.TRIANGLES,rc,gl.UNSIGNED_INT,ro*4);if(s.r>.02){gl.uniform4f(L.fitg,-1,0,0,0);gl.drawElements(gl.TRIANGLES,nc,gl.UNSIGNED_INT,no*4)}}
  if(s.m>.004&&s.moff){const [mo,mc]=info.runs.horn,[no,nc]=info.runs.hand1;gl.uniform3fv(L.off,s.moff);gl.uniform2fv(L.lens,s.rlens);gl.uniform3f(L.screenRgb,0,0,0);gl.uniform1f(L.led,horn11.voice>clock?2:0);gl.uniformMatrix3fv(L.turn,false,s.mturn);gl.uniform4f(L.fitg,1,0,0,0);gl.drawElements(gl.TRIANGLES,mc,gl.UNSIGNED_INT,mo*4);gl.uniformMatrix3fv(L.turn,false,s.mhand);gl.uniform4f(L.fitg,-1,0,0,0);gl.drawElements(gl.TRIANGLES,nc,gl.UNSIGNED_INT,no*4)}
  gl.depthRange(0,1);gl.bindVertexArray(old)
 }
 return {state:s,place,draw,glassHit(a,b){const q=s.gbox;return !!q&&a>q[0]-10&&a<q[2]+12&&b>q[1]-12},radioHit(a,b){const q=s.rbox;return !!q&&s.r<.5&&a>q[0]-14&&a<q[2]+14&&b>q[1]-10&&b<q[3]+60},buzz(){s.shake=1;s.led=1;try{navigator.vibrate?.([70,60,70])}catch{}}}
}
