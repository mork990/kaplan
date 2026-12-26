// The night renderer: baked light, wet street, real people, film finish. Daylight touring still uses the V10 path.
const nightLight=`@@file:src/shaders/night/light.glsl@@`,nightSkyGl=`@@file:src/shaders/night/sky.glsl@@`;
const nightVolume="@@b64:assets/night/volume.gz@@",nightGround="data:image/webp;base64,@@b64:assets/night/ground.webp@@";
let crowd=null,night11=null,proof=null,talk11=null;
function floatTargets(){return !!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float')}
async function createNight(){
 const T2=gl.TEXTURE_2D,T3=gl.TEXTURE_3D,hdr=floatTargets();if(!hdr)throw Error('no float targets');gl.getExtension('OES_texture_float_linear');
 const raw=new Uint8Array(await gunzip(nightVolume)),NX=128,NZ=12,cells=NX*NX*NZ*3,dirs=raw.subarray(cells,cells*2),hgt=new Float32Array(raw.slice(cells*2).buffer);
 const unit={ground:12,volA:9,volB:10,volH:11,sky:2,hdrMain:21,depth:22,glare:23,mirror:13,cast:27,castCmp:29,far:30};
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 for(const [u,d] of [[unit.volA,raw.subarray(0,cells)],[unit.volB,dirs]]){gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(T3,gl.createTexture());gl.texImage3D(T3,0,gl.RGB8,NX,NX,NZ,0,gl.RGB,gl.UNSIGNED_BYTE,d);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(T3,p,gl.LINEAR);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(T3,p,gl.CLAMP_TO_EDGE)}
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
 const flat=(u,f)=>{gl.activeTexture(gl.TEXTURE0+u);const q=gl.createTexture();gl.bindTexture(T2,q);f();for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T2,p,gl.CLAMP_TO_EDGE);return q};
 flat(unit.volH,()=>{gl.texImage2D(T2,0,gl.R16F,256,256,0,gl.RED,gl.FLOAT,hgt);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(T2,p,gl.LINEAR)});
 const pic=await img(nightGround);flat(unit.ground,()=>{gl.texImage2D(T2,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,pic);gl.generateMipmap(T2);gl.texParameteri(T2,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(T2,gl.TEXTURE_MAG_FILTER,gl.LINEAR);const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(T2,an.TEXTURE_MAX_ANISOTROPY_EXT,4)});
 // the outer streets: what every lamp gives to the ground, on a 2.5 metre grid; the highway has a sheet of its own
 raiseTowers();const allLamps=lampHeads.concat(farLamps),FW=308,FH=264,farSum=new Float32Array(FW*FH*2*3),towerSum=new Float32Array(FW*FH*2*3);for(const l of allLamps){if(l[7]!==undefined)continue;const sum=l.tower?towerSum:farSum;const low=l[2]<5&&l[0]>200,base=low?-10.8:Math.max(-1.5,grade(l[0],l[1])),h=Math.max(2.5,l[2]-base),ci=(l[0]+330)/2.5,cj=(l[1]+330)/2.5;
  for(let j=Math.max(0,Math.floor(cj-16));j<Math.min(FH,cj+16);j++)for(let i=Math.max(0,Math.floor(ci-16));i<Math.min(FW,ci+16);i++){const X=(i+.5-ci)*2.5,Y=(j+.5-cj)*2.5,r=X*X+Y*Y+h*h,k=h/Math.sqrt(r);let s=clamp((k-.13)/.30);s=s*s*(3-2*s)*(1+.85*(1-k*k))/r*k*clamp((40-Math.hypot(X,Y))/8);if(s<=0)continue;const o=((j+(low?FH:0))*FW+i)*3;for(let c=0;c<3;c++)sum[o+c]+=l[3+c]*s}}
 const farPix=new Float32Array(FW*FH*2*4);for(let i=0;i<FW*FH*2;i++)for(let c=0;c<3;c++){farPix[i*4+c]=Math.min(2.6,Math.sqrt(Math.min(1.6,farSum[i*3+c])+towerSum[i*3+c]));farSum[i*3+c]+=towerSum[i*3+c]}
 flat(unit.far,()=>{gl.texImage2D(T2,0,gl.RGBA16F,FW,FH*2,0,gl.RGBA,gl.FLOAT,farPix);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(T2,p,gl.LINEAR)});
 const farLum=(px,py)=>{const i=Math.floor((px+330)/2.5),j=Math.floor((py+330)/2.5);if(i<0||j<0||i>=FW||j>=FH)return .003;const o=((j+(z<-2?FH:0))*FW+i)*3;return .088*(.3*farSum[o]+.59*farSum[o+1]+.11*farSum[o+2]+.018)};
 // direction of the light at a point, for shadows on the ground
 const lightAt=(px,py,k)=>{const i=Math.floor((px+116)/160*NX),j=Math.floor((py+88)/160*NX);if(i<0||j<0||i>=NX||j>=NX)return [0,0,.6];const o=((k*NX+j)*NX+i)*3;return [0,1,2].map(a=>(dirs[o+a]-128)/127)};
 // the eye gets used to the dark: how much light there is around the player and ahead of him sets the exposure, over a second or so
 const vol=raw.subarray(0,cells),lumAt=(px,py,k)=>{const i=Math.floor((px+116)/160*NX),j=Math.floor((py+88)/160*NX);if(i<0||j<0||i>=NX||j>=NX)return farLum(px,py);const o=((k*NX+j)*NX+i)*3,q=v=>v*v/65025*.16;return .3*q(vol[o])+.59*q(vol[o+1])+.11*q(vol[o+2])};
 let ev=1,evAt=0,evX=1e9,evY=0;function expose(sn,cs){let l=0;for(const [d,s,w] of [[2,0,.2],[6,-1.5,.2],[6,1.5,.2],[11,0,.2],[17,0,.2]])l+=w*Math.log(.0015+lumAt(x+sn*d+cs*s,y+cs*d-sn*s,1));const want=clamp(Math.pow(.046/Math.exp(l),.42),.84,1.8),now=performance.now(),dt=Math.min(.2,(now-evAt)/1000);evAt=now;const jump=Math.hypot(x-evX,y-evY)>4;evX=x;evY=y;ev=still||jump?want:ev+(want-ev)*(1-Math.exp(-dt*1.6))}
 const worldGl=uniforms+nightLight+nightSkyGl+`@@file:src/shaders/night/hall.glsl@@`+`@@file:src/shaders/night/world.frag@@`,city=shader(vs,'#define SOLID\n'+worldGl),pane=shader(vs,worldGl);      // solid walls and ground; the second one may leave holes: glass, leaves, the mirror
 const sky=shader('out vec2 k;void main(){k=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(k,1.,1.);}',uniforms+nightSkyGl+'uniform float expo;in vec2 k;out vec4 color;void main(){vec3 d=normalize(front+side*k.x*coeff.x+up*k.y*coeff.y);color=vec4(nightSky(d)*expo,1.);}');
 const triVs=`@@file:src/shaders/film.vert@@`,down=shader(triVs,`@@file:src/shaders/night/down.frag@@`),upx=shader(triVs,`@@file:src/shaders/night/up.frag@@`),film=shader(triVs,`@@file:src/shaders/night/film.frag@@`);
 const haze=shader(uniforms+`@@file:src/shaders/night/smoke.vert@@`,`@@file:src/shaders/night/smoke.frag@@`),Uh=Object.fromEntries(['eye','front','up','side','coeff','base','tick','lit','expo','big'].map(k=>[k,gl.getUniformLocation(haze,k)])),noVao=gl.createVertexArray();
 const jet=shader(uniforms+`@@file:src/shaders/night/water.vert@@`,`@@file:src/shaders/night/water.frag@@`),Uj=Object.fromEntries(['eye','front','up','side','coeff','from_','to_','tick','power','lit','expo'].map(k=>[k,gl.getUniformLocation(jet,k)]));
 crowd=await createPeople(lightAt);things=await createThings();mass=createMass(crowd,{light:nightLight});
 const U=(p,l)=>Object.fromEntries(l.map(k=>[k,gl.getUniformLocation(p,k)])),cam=['eye','front','up','side','coeff','night','wet','rainK','mirrorPass','meanZ','screen','expo','beacon[0]','beaconRgb[0]','volA','volB','volH'];
 const casts=['castPos[0]','castRgb[0]','castTurn[0]','castLens','castMap','castCmp','castAim[0]'],all=[city,pane,sky,crowd.solid,crowd.prog,crowd.shade,things.prog,crowd.dark,mass.prog],at=new Map(all.map(p=>[p,U(p,cam)])),CITY=['transformXY','pivot','tick','walkPose','axisDir','atlas','board','occ','reflected','groundLight','skyTex'],Uc=U(city,CITY),Up=U(pane,CITY),Ud=U(down,['src','px','first']),Uu=U(upx,['src','px']),Uf=U(film,['src','glare','depthField','px','tick','focus','ev']);
 for(const p of all){gl.useProgram(p);const l=at.get(p);gl.uniform1i(l.volA,unit.volA);gl.uniform1i(l.volB,unit.volB);gl.uniform1i(l.volH,unit.volH);gl.uniform1i(gl.getUniformLocation(p,'farMap'),unit.far);gl.uniform1f(l.expo,EXPOSURE);gl.uniform1i(gl.getUniformLocation(p,'skyTex'),unit.sky);Object.assign(l,U(p,casts));gl.uniform1i(l.castMap,unit.cast);gl.uniform1i(l.castCmp,unit.castCmp)}
 for(const [p,u] of [[city,Uc],[pane,Up]]){gl.useProgram(p);gl.uniform1i(u.board,8);gl.uniform1i(u.occ,3);gl.uniform1i(u.reflected,unit.mirror);gl.uniform1i(u.groundLight,unit.ground);gl.uniform1i(u.atlas,0);gl.uniform4f(u.transformXY,1,0,0,0)}
 // render targets
 let w=0,h=0,mw11=0,mh11=0,msaa=null,resolved=null,mirror=null,chain=[],samples=0,madeFor=-1,mirrorFor=-2,skip=0;const levels=5;
 const HDR=(()=>{const l=gl.getExtension('EXT_color_buffer_float')?gl.getInternalformatParameter(gl.RENDERBUFFER,gl.R11F_G11F_B10F,gl.SAMPLES):null;return l&&l.length&&l[0]>=4?gl.R11F_G11F_B10F:gl.RGBA16F})();      // half the memory of the full format, and nothing in the picture is below zero
 const target=(u,a,b,fmt,mip,filter=gl.LINEAR)=>{const q=flat(u,()=>{gl.texStorage2D(T2,mip,fmt,a,b);gl.texParameteri(T2,gl.TEXTURE_MIN_FILTER,mip>1?gl.LINEAR_MIPMAP_LINEAR:filter);gl.texParameteri(T2,gl.TEXTURE_MAG_FILTER,filter)});return q};
 const fbo=(tex,depth)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,T2,tex,0);if(depth)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,T2,depth,0);return f};
 // the smaller copies of a picture, made here one from the other: some phones do it on the slow side when asked for this format
 const steps=(tex,n)=>Array.from({length:n-1},(_,i)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,T2,tex,i+1);return f});
 function shrink(o,a,b){
  const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.bindVertexArray(screenTri);gl.useProgram(down);gl.uniform1i(Ud.src,unit.glare);gl.uniform1f(Ud.first,0);gl.activeTexture(gl.TEXTURE0+unit.glare);gl.bindTexture(T2,o.tex[0]);
  o.steps.forEach((f,i)=>{gl.texParameteri(T2,gl.TEXTURE_BASE_LEVEL,i);gl.texParameteri(T2,gl.TEXTURE_MAX_LEVEL,i);gl.uniform2f(Ud.px,1/a,1/b);a=Math.max(1,a>>1);b=Math.max(1,b>>1);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,a,b);gl.invalidateFramebuffer(gl.FRAMEBUFFER,[gl.COLOR_ATTACHMENT0]);gl.drawArrays(gl.TRIANGLES,0,3)});
  gl.texParameteri(T2,gl.TEXTURE_BASE_LEVEL,0);gl.texParameteri(T2,gl.TEXTURE_MAX_LEVEL,o.steps.length);gl.bindVertexArray(vao);gl.enable(gl.DEPTH_TEST)
 }
 function drop(o){if(!o)return;for(const f of o.steps||[])gl.deleteFramebuffer(f);for(const t of o.tex||[])gl.deleteTexture(t);for(const r of o.rb||[])gl.deleteRenderbuffer(r);gl.deleteFramebuffer(o.f)}
 function resize(){
  {const key=tier+(cfg.aa?0:10);if(w===cv.width&&h===cv.height&&key===madeFor)return;w=cv.width;h=cv.height;madeFor=key}drop(msaa);drop(resolved);drop(mirror);chain.forEach(drop);chain=[];msaa=null;
  const list=gl.getInternalformatParameter(gl.RENDERBUFFER,HDR,gl.SAMPLES);samples=opt.quality&&cfg.aa&&tier<1&&list&&list.length?Math.min(4,list[0]):0;
  const c=target(unit.hdrMain,w,h,HDR,4),d=target(unit.depth,w,h,gl.DEPTH_COMPONENT24,1,gl.NEAREST);resolved={f:fbo(c,d),tex:[c,d],steps:steps(c,4)};
  if(samples>1){const f=gl.createFramebuffer(),rc=gl.createRenderbuffer(),rd=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);for(const [r,fmt,a] of [[rc,HDR,gl.COLOR_ATTACHMENT0],[rd,gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,fmt,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,r)}msaa={f,rb:[rc,rd]};if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){drop(msaa);msaa=null;samples=0}}
  const s=opt.quality&&tier<2?.42:.28;mw11=Math.max(8,Math.floor(w*s));mh11=Math.max(8,Math.floor(h*s));const m=target(unit.mirror,mw11,mh11,HDR,5),mf=fbo(m),mr=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,mr);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,mw11,mh11);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,mr);mirror={f:mf,tex:[m],rb:[mr],t:m,steps:steps(m,5)};
  let b=Math.min(h>>1,342),a=Math.max(4,Math.round(w*b/h));for(let i=0;i<levels;i++){if(i){a=Math.max(4,a>>1);b=Math.max(4,b>>1)}const q=target(unit.glare,a,b,HDR,1);chain.push({f:fbo(q),tex:[q],a,b})}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 }
 // --- live shadows: the two lamps that matter most in front of the player each see the crowd once a frame
 const CAST=1024,castTex=flat(unit.cast,()=>{gl.texStorage2D(T2,1,gl.DEPTH_COMPONENT24,CAST*2,CAST);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(T2,p,gl.NEAREST)}),castFbo=gl.createFramebuffer();
 // the same map a second time, compared and smoothed by the card
 {const o=gl.createSampler();for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.samplerParameteri(o,k,v);gl.bindSampler(unit.castCmp,o);gl.activeTexture(gl.TEXTURE0+unit.castCmp);gl.bindTexture(T2,castTex)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,castFbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,T2,castTex,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 const slot=[{id:-1,w:0},{id:-1,w:0}],castPos=new Float32Array(8),castRgb=new Float32Array(6),castTurn=new Float32Array(18),castLens=new Float32Array(2),castAim=new Float32Array(8);const held=[-1,-1];let turn_=0,castAt=0,pool=[],poolX=1e9,poolY=0;
 const lampOn=(l,a,b,c)=>{const X=l[0]-a,Y=l[1]-b,Z=l[2]-c,r=X*X+Y*Y+Z*Z,k=Z/Math.sqrt(r);if(l[7]!==undefined){const q=clamp((-(X*l[7]+Y*l[8]+Z*l[9])/Math.sqrt(r)-.05)/.75);return (l[3]+l[4]+l[5])*q*q*(3-2*q)/(r+.02)}if(k<.13)return 0;let s=Math.min(1,(k-.13)/.30);s=s*s*(3-2*s);return (l[3]+l[4]+l[5])*s*(1+.85*(1-k*k))/(r+.02)};
 function castShadows(h_,asp,sn,cs,sp,cp){
  const on=opt.quality&&tier<2&&cfg.cast,now=performance.now(),dt=Math.min(.1,(now-castAt)/1000);castAt=now;turn_^=1;const R=11.5,fx=x+sn*6.5,fy=y+cs*6.5,fz=z-1.2;if(Math.hypot(x-wasX,y-wasY)>4)first=true;const wasFirst=first;wasX=x;wasY=y;
  if(on){if(Math.hypot(x-poolX,y-poolY)>6||pool.length===0){poolX=x;poolY=y;pool=allLamps.map((l,i)=>i).filter(i=>Math.hypot(allLamps[i][0]-x,allLamps[i][1]-y)<62)}const rank=pool.map(i=>[lampOn(allLamps[i],fx,fy,fz)+.5*lampOn(allLamps[i],x+sn*2,y+cs*2,fz),i]).sort((a,b)=>b[0]-a[0]).slice(0,4),best=rank.slice(0,2).map(r=>r[1]);
   slot.forEach((s,k)=>{const other=slot[1-k].id,mine=rank.find(r=>r[1]===s.id),want=best.find(i=>i!==other&&i!==s.id),stay=s.id>=0&&mine&&(best.includes(s.id)||mine[0]>.72*(rank[1]?.[0]||0));if(s.id<0||still||first){if(want!==undefined||s.id<0){s.id=stay?s.id:want??-1}s.w=s.id<0?0:1}else if(stay)s.w=Math.min(1,s.w+dt*2.5);else{s.w-=dt*2.5;if(s.w<=0){s.id=want??-1;s.w=0}}});first=false}
  else slot.forEach(s=>s.w=0);
  if(slot[0].w+slot[1].w>0)gl.bindFramebuffer(gl.FRAMEBUFFER,castFbo);
  // at sixty pictures a second the two lamps take turns, each is fresh every other picture
  const share=pace60.gap<20&&!still&&!wasFirst;
  slot.forEach((s,k)=>{if(share&&k===turn_&&s.id>=0&&s.id===held[k]&&s.w>0){castPos[k*4+3]=s.w;return}castPos.fill(0,k*4,k*4+4);held[k]=-1;if(s.w<=0||s.id<0)return;held[k]=s.id;const l=allLamps[s.id],X=fx-l[0],Y=fy-l[1],Z=fz-l[2],D=Math.hypot(X,Y,Z),a=Math.atan2(X,Y),b=Math.asin(Z/D),lens=Math.max(.45,Math.min(1.7,1.12*R/Math.max(4,D))),q={x:l[0],y:l[1],z:l[2],sn:Math.sin(a),cs:Math.cos(a),sp:Math.sin(b),cp:Math.cos(b),w:lens,h:lens,hw:Math.hypot(1,lens),hh:Math.hypot(1,lens),lamp:true,fx,fy,r:R+2},job=crowd.prepare(q,false);
   gl.enable(gl.SCISSOR_TEST);gl.scissor(k*CAST,0,CAST,CAST);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.SCISSOR_TEST);
   castPos.set([l[0],l[1],l[2],s.w],k*4);castAim.set(l[7]===undefined?[0,0,-1,0]:[l[7],l[8],l[9],1],k*4);castRgb.set(l.slice(3,6),k*3);castLens[k]=lens;castTurn.set([q.cs,-q.sn,0,-q.sn*q.sp,-q.cs*q.sp,q.cp,q.sn*q.cp,q.cs*q.cp,q.sp],k*9);
   const u=at.get(crowd.dark);gl.useProgram(crowd.dark);gl.uniform3f(u.eye,q.x,q.y,q.z);gl.uniform3f(u.front,q.sn*q.cp,q.cs*q.cp,q.sp);gl.uniform3f(u.up,-q.sn*q.sp,-q.cs*q.sp,q.cp);gl.uniform3f(u.side,q.cs,-q.sn,0);gl.uniform2f(u.coeff,lens,lens);gl.viewport(k*CAST,0,CAST,CAST);crowd.paint(job)});
  gl.activeTexture(gl.TEXTURE0+unit.castCmp);gl.bindTexture(T2,castTex);gl.activeTexture(gl.TEXTURE0+unit.cast);gl.bindTexture(T2,castTex);for(const p of [city,pane,crowd.solid,crowd.prog,things.prog]){const u=at.get(p);gl.useProgram(p);gl.uniform4fv(u['castPos[0]'],castPos);gl.uniform3fv(u['castRgb[0]'],castRgb);gl.uniformMatrix3fv(u['castTurn[0]'],false,castTurn);gl.uniform2fv(u.castLens,castLens);gl.uniform4fv(u['castAim[0]'],castAim)}
  return (a,b)=>1-(slot[0].w+slot[1].w)*.5*(1-clamp((Math.hypot(a-fx,b-fy)-R*.62)/(R*.3)))
 }
 const cfg={aa:1,cast:1,bodies:1,things:1,city:1};      // the test page switches parts of the picture off to see what each of them costs
 let shotNow=false,first=true,live=null,wasX=0,wasY=0;
 const V10={};function useCity(u){
  if(u){Object.assign(V10,{uTf,uPivot,uClock,poseLoc,axisLoc});uTf=u.transformXY;uPivot=u.pivot;uClock=u.tick;poseLoc=u.walkPose;axisLoc=u.axisDir}
  else ({uTf,uPivot,uClock,poseLoc,axisLoc}=V10)
 }
 const beaconPos=new Float32Array(28),beaconRgb=new Float32Array(21);
 function beacons(){
  const t=clock*3.35,a=Math.pow(Math.max(0,Math.sin(t)),6),b=Math.pow(Math.max(0,Math.sin(t+2.1)),6),blue=[.05,.23,1],P=[[-56.15,8.5,4.9],[-46.8,2.18,3.3],[-35.62,-3.83,4.1],[-30.2,-3.83,4.1],[-39.8,6,3.2]],I=[a,b,b,a,.4*a];
  for(const [n_,u,v] of patrols())P.push([u,v,grade2(u,v)+2.1]),I.push(P.length%2?a:b);if(nowGame()){P.splice(2,3);I.splice(2,3);for(const q of fleetNow())if(q.name!=='tow'&&q.busy){const w=q.name==='moto';P.push([q.a,q.b,q.h+(w?2.2:2.7)]);I.push((P.length%2?a:b)*(w?.35:1))}}const nearest=P.map((p,i)=>[Math.hypot(p[0]-x,p[1]-y),i]).sort((u,v)=>u[0]-v[0]).slice(0,5);
  beaconRgb.fill(0,0,15);nearest.forEach(([,j],i)=>{const p=P[j];beaconPos.set([...p,1],i*4);beaconRgb.set(blue.map(c=>c*I[j]*7),i*3)});
  const spot=searchlight(),lit=spot&&Math.hypot(spot.to[0]-x,spot.to[1]-y)<130;if(lit){beaconPos.set([spot.to[0],spot.to[1],spot.to[2]+11.5,3],16);beaconRgb.set([205,217,238],12)}
  // on the motorcycle: the headlamp on the road ahead, and a little of what comes from behind on the rider's back
  if(ride?.live&&!ride.dark&&ride.a!==undefined){const u=Math.sin(ride.turn),v=Math.cos(ride.turn),q=along(ride.road,Math.min(ride.L,ride.s+7.5));beaconPos.set([ride.a+u*2.4,ride.b+v*2.4,ride.h+.95,1,q[0],q[1],q[2]+2.1,1,x-u*2.2,y-v*2.2,z+.9,1],0);const k=.35+.65*clamp(ride.v/9);beaconRgb.set([3.4*k,3.3*k,3*k,14*k,13.4*k,12*k,3.4,3.4,3.7],0)}
  // a flare or a flash takes the place of the furthest blue lamp
  {const near=flaresNow()[0],k=near?near[3]:0,f=flashNow();if(k>.02||f>.01){const p=f>.01?blaze.p:near,i=lit?3:4;beaconPos.set([p[0],p[1],p[2]+(f>.01?.2:.35),1],i*4);beaconRgb.set(f>.01?[120*f,104*f,84*f]:[44*k,4.6*k,2.6*k],i*3)}}
  const fires=bonfires().sort((p,q)=>Math.hypot(p[0]-x,p[1]-y)-Math.hypot(q[0]-x,q[1]-y));
  if(fires.length){[0,1].forEach(i=>{const q=fires[i],f=q?q[3]*(.72+.16*Math.sin(clock*11+i*3)+.12*Math.sin(clock*17.3+i)):0;beaconPos.set(q?[q[0]+.1*Math.sin(clock*7),q[1],q[2]+1.1,1]:[0,0,0,1],20+i*4);beaconRgb.set([34*f,13.5*f,3.2*f],15+i*3)});return}
  const near_=(p,r)=>Math.hypot(p[0]-x,p[1]-y)<r,till=things.kiosks.find(p=>near_(p,55));
  if(till){beaconPos.set([0,0,0,1,...till,1],20);beaconRgb.set([0,0,0,9.5,6.4,3.3],15);return}
  // the stage lights the faces turned to it: lamps on the truss, and the screen in the colours of its picture
  const on=stageOn()?stagePower():0,g=grade(...MASS_STAGE),s=onStage(-.4,0),w=onStage(-6.7,0),f=.9+.1*Math.sin(clock*1.7);beaconPos.set([...s,g+6.4,2,...w,g+4.5,2],20);beaconRgb.set([46*on,43*on,38*on,13*on*f,20*on*f,42*on*f],15)
 }
 function setCamera(p,m,h_,asp,sn,cs,sp,cp){
  const l=at.get(p),k=m?-1:1;gl.useProgram(p);gl.uniform3f(l.eye,x,y,m?z-3.35:z);gl.uniform3f(l.front,sn*cp,cs*cp,k*sp);gl.uniform3f(l.up,-sn*sp,-cs*sp,k*cp);gl.uniform3f(l.side,cs,-sn,0);gl.uniform2f(l.coeff,h_*asp,h_);
  gl.uniform1f(l.night,1);gl.uniform1f(l.wet,wetRoad());gl.uniform1f(l.rainK,rainNow());gl.uniform1f(l.mirrorPass,m?1:0);gl.uniform1f(l.meanZ,z-1.675);gl.uniform2f(l.screen,w,h);gl.uniform4fv(l['beacon[0]'],beaconPos);gl.uniform3fv(l['beaconRgb[0]'],beaconRgb)
 }
 // One picture. First everything that changes is sent to the card, so that nothing interrupts it once it draws.
 // Then solid things from near to far, then what has holes, the sky where nothing stands, and at last whatever is laid over: shade, smoke, glow.
 const drawn=all.filter(p=>p!==crowd.dark);
 function pass(m,h_,asp,sn,cs,sp,cp,coarse=1){
  const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING),c={x,y,z:m?z-3.35:z,sn,cs,sp:(m?-1:1)*sp,cp,w:h_*asp,h:h_,hw:Math.hypot(1,h_*asp),hh:Math.hypot(1,h_),live,coarse,coarse11:shotNow};
  const stuff=cfg.things?things.prepare(c,m):null,folk=cfg.bodies?crowd.prepare(c,m):null,shade=m?0:crowd.shadows(c,things.feet(c)),haze_=m?0:beamsPrepare(),held=!m&&gear&&gear.state.turn&&!gear.off;
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);for(const p of drawn)setCamera(p,m,h_,asp,sn,cs,sp,cp);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
  if(held)gear.draw(false,sn,cs,sp,cp,beaconPos,beaconRgb);
  crowd.paint(folk);things.paint(stuff);
  gl.bindVertexArray(vao);const solid=m?pane:city,Us=m?Up:Uc;if(cfg.city){gl.useProgram(solid);gl.uniform4f(Us.walkPose,0,0,0,0);useCity(Us);castMode=2;mirrorNow=m;drawScene(sn,cs,(m?-1:1)*sp,cp,h_,h_*asp);castMode=0;mirrorNow=false;useCity(null)}
  if(cfg.bodies){if(!m)crowd.paint(folk,true,!!msaa&&!shotNow);mass.draw(c,m,!m&&!!msaa&&!shotNow)}
  if(cfg.city){gl.bindVertexArray(vao);gl.useProgram(pane);gl.uniform4f(Up.walkPose,0,0,0,0);gl.uniform4f(Up.transformXY,1,0,0,0);gl.uniform2f(Up.pivot,0,0);gl.uniform1f(Up.tick,clock);if(msaa&&!m)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);renderBatch(...paneRun);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)}
  gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.bindVertexArray(noVao);gl.useProgram(sky);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);gl.depthFunc(gl.LESS);
  if(!m){crowd.paintShadows(shade);if(cfg.bodies)mass.draw(c,m,false,true);
   const burn=bonfires().map(q=>[...q.slice(0,3),Math.max(.05,q[3])]),fl=flaresNow();for(const q of fl)burn.push([q[0],q[1],q[2],-q[3]]);if(burn.length){gl.useProgram(haze);gl.uniform3f(Uh.eye,x,y,z);gl.uniform3f(Uh.front,sn*cp,cs*cp,sp);gl.uniform3f(Uh.up,-sn*sp,-cs*sp,cp);gl.uniform3f(Uh.side,cs,-sn,0);gl.uniform2f(Uh.coeff,h_*asp,h_);gl.uniform1f(Uh.tick,clock);gl.uniform1f(Uh.expo,EXPOSURE);
    gl.bindVertexArray(noVao);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    for(const q of burn){const l=1.1*lumAt(q[0],q[1],2)+.004;gl.uniform3f(Uh.base,q[0],q[1],q[2]);gl.uniform1f(Uh.big,q[3]);gl.uniform3f(Uh.lit,l*1.08,l,l*.93);gl.drawArraysInstanced(gl.TRIANGLES,0,6,q[3]>0?34:19)}gl.depthMask(true);gl.disable(gl.BLEND)}
   const wet_=waterNow();if(wet_&&wet_.k>.01){const l=1.5*lumAt(wet_.to[0],wet_.to[1],1)+.010,b=beaconRgb[2]*.0011;gl.useProgram(jet);gl.uniform3f(Uj.eye,x,y,z);gl.uniform3f(Uj.front,sn*cp,cs*cp,sp);gl.uniform3f(Uj.up,-sn*sp,-cs*sp,cp);gl.uniform3f(Uj.side,cs,-sn,0);gl.uniform2f(Uj.coeff,h_*asp,h_);gl.uniform3f(Uj.from_,...wet_.from);gl.uniform3f(Uj.to_,...wet_.to);gl.uniform1f(Uj.tick,clock);gl.uniform1f(Uj.power,wet_.k);gl.uniform1f(Uj.expo,EXPOSURE);gl.uniform3f(Uj.lit,l,l*1.02+b*.3,l*1.07+b);
    gl.bindVertexArray(noVao);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArraysInstanced(gl.TRIANGLES,0,6,90);gl.depthMask(true);gl.disable(gl.BLEND)}}
  if(!m){drawDeeds(h_,asp,sn,cs,sp,cp);drawRain(h_,asp,sn,cs,sp,cp)}gl.bindVertexArray(vao);glow(h_,asp,sn,cs,(m?-1:1)*sp,cp,m);if(!m){if(cfg.bodies&&torches()>.01)mass.draw(c,m,false,2);beams(haze_,h_,asp,sn,cs,sp,cp)}gl.bindVertexArray(vao)
 }
 // the commander's own body: never in view, but the lamps and the cameras see it
 const self=(seen=false)=>{if(mode==='home')return;const a=x-Math.sin(yaw)*.10,b=y-Math.cos(yaw)*.10,f=floorAt(a,b,z-1.675);crowd[seen?'add':'self'](crowd.police[0],a,b,Number.isFinite(f)?f:z-1.675,1.5708-yaw,lean>.2?'walk':'idle',lean>.2?went:clock,5,0)};
 function draw(h_,asp,sn,cs,sp,cp){
  resize();boards.bind();expose(sn,cs);beacons();things.stats.tris=0;crowd.begin();castMode=1;walkersPass(()=>true);if(proof)proof.cast();mass.cast();castStage();things.cast();self();castMode=0;crowd.end();{const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING);live=castShadows(h_,asp,sn,cs,sp,cp);gl.bindVertexArray(vao)}
  const tri=(f,a,b,fresh)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,a,b);if(fresh)gl.invalidateFramebuffer(gl.FRAMEBUFFER,f?[gl.COLOR_ATTACHMENT0]:[gl.COLOR,gl.DEPTH])};      // `fresh`: all of it is painted over, the card need not fetch what was there
  // behind a raised tablet the street is out of focus: its reflection may lag a few frames
  const lag=gear&&!gear.off&&gear.state.k>.96&&(skip=(skip+1)%4)>0&&madeFor===mirrorFor||tier>=2&&madeFor===mirrorFor&&(skip=(skip+1)%2)>0;mirrorFor=madeFor;
  if(wetRoad()>.03&&!lag){tri(mirror.f,mw11,mh11);gl.activeTexture(gl.TEXTURE0+unit.mirror);gl.bindTexture(T2,null);pass(true,h_,asp,sn,cs,sp,cp);shrink(mirror,mw11,mh11)}
  gl.activeTexture(gl.TEXTURE0+unit.mirror);gl.bindTexture(T2,mirror.t);
  tri(msaa?msaa.f:resolved.f,w,h);pass(false,h_,asp,sn,cs,sp,cp);
  if(msaa){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,msaa.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,resolved.f);gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT])}
  // glare: shrink five times, then add the blurs back together
  const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(screenTri);gl.useProgram(down);gl.uniform1i(Ud.src,unit.glare);let src=resolved.tex[0],a=w,b=h;
  chain.forEach((c,i)=>{tri(c.f,c.a,c.b,true);gl.activeTexture(gl.TEXTURE0+unit.glare);gl.bindTexture(T2,src);{const k=i?1:Math.max(1,b/c.b/2);gl.uniform2f(Ud.px,k/a,k/b)}gl.uniform1f(Ud.first,i?0:1);gl.drawArrays(gl.TRIANGLES,0,3);src=c.tex[0];a=c.a;b=c.b});
  gl.useProgram(upx);gl.uniform1i(Uu.src,unit.glare);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=levels-1;i>0;i--){const c=chain[i-1],s=chain[i];tri(c.f,c.a,c.b);gl.bindTexture(T2,s.tex[0]);gl.uniform2f(Uu.px,1/s.a,1/s.b);gl.drawArrays(gl.TRIANGLES,0,3)}gl.disable(gl.BLEND);
  const focus=gear&&!gear.off?gear.state.k||0:0;if(focus>.02){shrink(resolved,w,h);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(screenTri);gl.activeTexture(gl.TEXTURE0+unit.glare)}
  tri(null,cv.width,cv.height,true);gl.useProgram(film);gl.bindTexture(T2,chain[0].tex[0]);gl.uniform1i(Uf.src,unit.hdrMain);gl.uniform1i(Uf.glare,unit.glare);gl.uniform1i(Uf.depthField,unit.depth);gl.uniform2f(Uf.px,1/w,1/h);gl.uniform1f(Uf.tick,clock);gl.uniform1f(Uf.focus,focus);gl.uniform1f(Uf.ev,ev);
  gl.activeTexture(gl.TEXTURE0+unit.hdrMain);gl.bindTexture(T2,resolved.tex[0]);gl.activeTexture(gl.TEXTURE0+unit.depth);gl.bindTexture(T2,resolved.tex[1]);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindVertexArray(vao);gl.enable(gl.DEPTH_TEST);gl.activeTexture(gl.TEXTURE4)
 }
 // --- pictures for the camera page: another eye on the same street, small, read back without waiting for the card
 const cam_=shader(triVs,`@@file:src/shaders/night/camera.frag@@`),Uv=U(cam_,['src','tick','warm']),warmth=[crowd.solid,crowd.prog,mass.prog,things.prog].map(p=>[p,gl.getUniformLocation(p,'warmth')]);let shotTo=null;
 const CW=480,CH=270,lensTex=[target(unit.hdrMain,CW,CH,gl.RGBA16F,1),target(unit.depth,CW,CH,gl.DEPTH_COMPONENT24,1,gl.NEAREST)],lensFbo=fbo(...lensTex),outTex=target(unit.glare,CW,CH,gl.RGBA8,1),outFbo=fbo(outTex),pbo=gl.createBuffer(),bytes=new Uint8Array(CW*CH*4);
 gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.bufferData(gl.PIXEL_PACK_BUFFER,bytes.length,gl.STREAM_READ);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);w=h=0;
 function feed(v,to,wide,warm){
  if(shotTo){if(gl.clientWaitSync(shotTo.sync,0,0)===gl.TIMEOUT_EXPIRED)return false;gl.deleteSync(shotTo.sync);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,bytes);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);to.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(bytes.buffer),CW,CH),0,0);shotTo=null}
  const keep=[x,y,z,yaw,pitch,opt.wet,w,h];[x,y,z,yaw,pitch]=v;camera11=true;w=CW;h=CH;
  const sn=Math.sin(yaw),cs=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch),lensH=wide||.60;beacons();crowd.begin();castMode=1;feeding11=true;walkersPass(()=>true);if(proof)proof.cast();mass.cast();castStage();things.cast();feeding11=false;
  {const v=[x,y,z,yaw];[x,y,z,yaw]=keep;self(true);[x,y,z,yaw]=v}
  castMode=0;crowd.end();
  gl.bindFramebuffer(gl.FRAMEBUFFER,lensFbo);gl.viewport(0,0,CW,CH);const off=gear?.off;if(gear)gear.off=true;shotNow=true;for(const [p,l] of warmth){gl.useProgram(p);gl.uniform1f(l,warm?1:0)}pass(false,lensH,CW/CH,sn,cs,sp,cp,2.4);shotNow=false;if(warm)for(const [p,l] of warmth){gl.useProgram(p);gl.uniform1f(l,0)}if(gear)gear.off=off;
  const vao=gl.getParameter(gl.VERTEX_ARRAY_BINDING);gl.bindFramebuffer(gl.FRAMEBUFFER,outFbo);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(screenTri);gl.useProgram(cam_);gl.activeTexture(gl.TEXTURE0+unit.hdrMain);gl.bindTexture(T2,lensTex[0]);gl.uniform1i(Uv.src,unit.hdrMain);gl.uniform1f(Uv.tick,clock);gl.uniform1f(Uv.warm,warm?1:0);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);gl.readPixels(0,0,CW,CH,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);shotTo={sync:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)};gl.flush();
  gl.bindVertexArray(vao);gl.enable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.activeTexture(gl.TEXTURE4);camera11=false;[x,y,z,yaw,pitch,,w,h]=keep;dirty=true;return true
 }
 return {draw,feed,cfg,lumAt,get ev(){return ev},get samples(){return samples}}
}
const EXPOSURE=3.7;
