// Vehicles and street trees of the night. Each has one mesh; copies differ in place, turn and size.
const thingsInfo=@@file:assets/things/things.json@@,thingsRaw="@@b64:assets/things/things.gz@@",thingsPic={cars:@@webps:assets/things/car@@,masks:@@webps:assets/things/mask@@,leaves:"@@b64:assets/things/leaves.webp@@"};
let things=null;
// colours people here buy, white first
const carPaint=[[.80,.80,.79],[.78,.78,.77],[.50,.51,.52],[.80,.80,.79],[.17,.175,.185],[.032,.034,.038],[.80,.80,.79],[.035,.060,.14],[.40,.41,.42],[.33,.028,.03],[.80,.80,.79],[.11,.13,.12]].map(q=>-(q.reduce((n,v)=>n*32+Math.round(Math.sqrt(v)*31),0)+1));
// name, x, y, turn, picture, how strongly its lamps burn
const parked=[['command',-56.15,8.56,0,0,.10],['patrol',-46.8,2.20,0,1,.75],['rescue',-37.0,6.0,0,2,.45],['cannon',-32.5,-3.83,Math.PI,3,.55]];
// patrol cars that close the highway behind the people while it is blocked; the ground under the bridge is lower than the street
const patrols=()=>{const o=[];for(const k of [1,2])if(mobHere(k)){const p=points[MASS_AREAS[k].point],t=Math.atan2(Math.cos(p.d),Math.sin(p.d));for(const [r,f,w] of [[-7,-17,1.2],[6.2,-18.5,-1.3]]){const [a,b]=mobSpot(p,r,f);o.push(['patrol',a,b,t+w,1,.75])}}return o},grade2=(a,b)=>{const f=floorAt(a,b,-10.8);return Number.isFinite(f)?f:-10.8};
// light towers: x, y, turn
const towers=[[-2.6,5.0,-2.5],[-7.6,-17.0,1.9],[10.2,-5.6,3.05]];
// the police bring a light tower to the ramps and the bridge too: x, y, ground, turn. Found once, on level ground beside the line
const farTowers=[];
function raiseTowers(){
 for(const i of [4,5,6,7,8,10]){const p=points[i],c=Math.cos(p.d),s=Math.sin(p.d),tries=[];for(let f=-11;f<=4;f+=1)for(let r=3.4;r<=12;r+=.7)for(const k of [1,-1])tries.push([Math.abs(f+4)*.7+Math.abs(r-6),r*k,f]);tries.sort((a,b)=>a[0]-b[0]);
  for(const [,r,f] of tries){const a=p.u+s*f+c*r,b=p.v+c*f-s*r,h=floorAt(a,b,p.w);if(!Number.isFinite(h)||Math.abs(h-p.w)>1.6)continue;
   if(![[1.3,0],[-1.3,0],[0,1.3],[0,-1.3],[.9,.9],[-.9,.9],[.9,-.9],[-.9,-.9]].every(([u,v])=>{const q=floorAt(a+u,b+v,h);return Number.isFinite(q)&&Math.abs(q-h)<.30})||thingsInfo.cars.some(q=>Math.hypot(q[0]-a,q[1]-b)<4)||thingsInfo.trees.some(q=>Math.hypot(q[0]-a,q[1]-b)<2.6)||thingsInfo.street.some(q=>Math.hypot(q[1]-a,q[2]-b)<2.2)||Object.values(routeBank).some(l=>l.some((q,j)=>j&&Math.abs((q[0]+l[j-1][0])/2-a)+Math.abs((q[1]+l[j-1][1])/2-b)<1.7||Math.hypot(q[0]-a,q[1]-b)<1.9)))continue;
   const to=Math.atan2(p.v+c*9-b,p.u+s*9-a);farTowers.push([a,b,h,to]);farLamps.push(Object.assign([a+1.2*Math.cos(to),b+1.2*Math.sin(to),h+7.35,205,208,212,60],{tower:1}));break}}
}
// crowd barriers: around the light towers, and across Kaplan behind the command post
const fences=[...towers.flatMap(([a,b,t])=>[[2.45,0,0],[.45,1.75,1.5708],[.45,-1.75,1.5708],[-1.75,0,0]].map(([u,v,r])=>[a+u*Math.cos(t)-v*Math.sin(t),b+u*Math.sin(t)+v*Math.cos(t),t+r])),...[0,1,2,3].map(i=>[-65.4+.10*(i%2),1.75+i*2.32,.02*(i-1)])];
async function createThings(){
 const info=thingsInfo,bytes=await gunzip(thingsRaw),T2=gl.TEXTURE_2D,TA=gl.TEXTURE_2D_ARRAY,unit={cars:14,masks:15,leaves:24};
 const prog=shader(uniforms+`@@file:src/shaders/night/things.vert@@`,uniforms+nightLight+nightSkyGl+`@@file:src/shaders/night/bus.glsl@@`+`@@file:src/shaders/night/things.frag@@`),L=Object.fromEntries(['size','tilt','skin','carTex','carMask','leafTex','tick','props'].map(k=>[k,gl.getUniformLocation(prog,k)]));
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);const put=(t,d)=>{gl.bindBuffer(t,gl.createBuffer());gl.bufferData(t,d,gl.STATIC_DRAW)};
 put(gl.ARRAY_BUFFER,new Uint8Array(bytes,0,info.verts*16));gl.vertexAttribPointer(0,3,gl.SHORT,true,16,0);gl.vertexAttribPointer(1,2,gl.UNSIGNED_BYTE,false,16,6);gl.vertexAttribPointer(2,4,gl.BYTE,true,16,8);gl.vertexAttribPointer(3,2,gl.UNSIGNED_SHORT,true,16,12);for(let i=0;i<6;i++)gl.enableVertexAttribArray(i);
 put(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(bytes,info.verts*16,info.indices*4));const data=new Float32Array((info.trees.length*2+parked.length+info.cars.length+info.palms.length+towers.length+fences.length+info.roofs.length+info.street.length+170)*8),many=bufferRing(data.byteLength);for(const i of [4,5])gl.vertexAttribDivisor(i,1);gl.bindVertexArray(null);
 // pictures, a little smaller than they were painted to stay light on phones
 const stack=async(u,list,n)=>{const c=document.createElement('canvas');c.width=c.height=n;const q=c.getContext('2d',{willReadFrequently:true}),tex=gl.createTexture();q.imageSmoothingQuality='high';const pics=await Promise.all(list.map(t=>img('data:image/webp;base64,'+t)));gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(TA,tex);gl.texStorage3D(TA,Math.floor(Math.log2(n))+1,gl.RGBA8,n,n,list.length);
  pics.forEach((p,i)=>{q.clearRect(0,0,n,n);q.drawImage(p,0,0,n,n);gl.texSubImage3D(TA,0,0,0,i,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,c)});gl.generateMipmap(TA);gl.texParameteri(TA,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(TA,p,gl.CLAMP_TO_EDGE);const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(TA,an.TEXTURE_MAX_ANISOTROPY_EXT,4)};
 await stack(unit.cars,thingsPic.cars,1280);await stack(unit.masks,thingsPic.masks,640);
 const leaf=await img('data:image/webp;base64,'+thingsPic.leaves);gl.activeTexture(gl.TEXTURE0+unit.leaves);gl.bindTexture(T2,gl.createTexture());gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(T2,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,leaf);gl.generateMipmap(T2);gl.texParameteri(T2,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.useProgram(prog);gl.uniform1i(L.carTex,unit.cars);gl.uniform1i(L.carMask,unit.masks);gl.uniform1i(L.leafTex,unit.leaves);gl.uniform1i(L.props,20);
 const trees=info.trees.map(([a,b,c,h,r],i)=>{const s=Math.sin(i*78.233)*43758.5453,f=s-Math.floor(s);return {a,b,c,h:h/.90,r:r/.40,turn:f*6.283,seed:f,kind:h>10?1+i%2:i%3}});
 // the furniture of the pavements: how wide its foot is, how high it stands, and the blots of shade under it
 const FEET={bench:[[0,-.62,.40,.5],[0,0,.40,.5],[0,.62,.40,.5]],cabinet:[[0,-.28,.42,1.3],[0,.28,.42,1.3]],scooter:[[-.3,0,.24,.35],[.32,0,.24,1.]],bike:[[-.5,0,.26,.6],[0,0,.24,.5],[.5,0,.26,.6]],skip:[[-.38,0,.72,1.2],[.38,0,.72,1.2]],bin:[[0,0,.36,.9]],kiosk:[[0,-1.1,1.5,1.6],[0,1.1,1.5,1.6]]};
 const street=info.street.map(([name,a,b,low,turn,paint])=>{const g=low?-.265:grade(a,b)+.145,c=Math.cos(turn),s=Math.sin(turn);return {name,a,b,g,c,s,paint,tx:low?0:(grade(a+.6,b)-grade(a-.6,b))/1.2,ty:low?0:(grade(a,b+.6)-grade(a,b-.6))/1.2,feet:(FEET[name]||[]).map(([u,v,r,h])=>[a+u*c-v*s,b+u*s+v*c,g,r,h])}}),kinds=[...new Set(street.map(q=>q.name))];
 const feet=c=>{const o=[];for(const q of street)if(q.feet.length&&Math.abs(q.a-c.x)<34&&Math.abs(q.b-c.y)<34&&(q.a-c.x)*c.sn+(q.b-c.y)*c.cs>-2)o.push(...q.feet);for(const [l,n,s,r] of [[info.buses,4,2.9,1.55],[info.cars,2,1.5,1.05]])for(const [a,b,t,g] of l){if(Math.hypot(a-c.x,b-c.y)>46||Math.abs(g-grade(a,b))<.25)continue;for(let i=0;i<n;i++){const u=(i-(n-1)/2)*s;o.push([a+u*Math.cos(t),b+u*Math.sin(t),g,r,1.2])}}for(const q of fleetNow())if(q.name==='moto'&&Math.hypot(q.a-c.x,q.b-c.y)<40)for(const u of [.62,-.62])o.push([q.a+u*Math.cos(q.turn),q.b+u*Math.sin(q.turn),q.h,.40,.9]);return o};
 // somebody sells coffee, a few wait for theirs, and some of the benches are taken
 const sitters=street.filter((q,i)=>q.name==='bench'&&i*7%5<2);
 function cast(){
  if(!opt.gather||night<=.3||mode==='tour'&&!proof)return;
  for(const [i,q] of street.entries()){if(q.name!=='kiosk'||Math.hypot(q.a-x,q.b-y)>110)continue;const at_=(u,v,t,k,clip,held=0)=>{const a=q.a+u*q.c-v*q.s,b=q.b+u*q.s+v*q.c;crowd.add(civil(i*31+k*7),a,b,q.g+(u<1?.12:0),Math.atan2(q.s,q.c)+t,clip,clock+k*3.1,i*31+k*7,held)};at_(-.15,.15,.1*Math.sin(clock*.3),1,Math.sin(clock*.11)>.2?'talk':'idle2');at_(2.25,-.35,Math.PI,2,'listen');at_(2.5,.65,Math.PI-.4,3,'text',3);if(i%2)at_(3.1,-1.3,Math.PI+1.2,4,'call',3)}
  for(const [i,q] of sitters.entries()){if(Math.hypot(q.a-x,q.b-y)>75)continue;const v=i%2?.45:-.4;crowd.add(civil(i*53+9),q.a-.02*q.c-v*q.s,q.b-.02*q.s+v*q.c,q.g,Math.atan2(q.s,q.c),i%3?'sit':'slump',clock+i*2.7,i*53+9,0)}
 }
 // nobody parks where a call is answered
 {const gone=q=>points.some(p=>Math.hypot(q[0]-p.u-Math.sin(p.d)*4,q[1]-p.v-Math.cos(p.d)*4)<11),out=info.cars.filter(gone).concat([[-37,6],[-32.5,-3.83]]);info.cars=info.cars.filter(q=>!gone(q));for(let i=0;i<lights.length;i+=7)if(out.some(q=>Math.hypot(q[0]-lights[i],q[1]-lights[i+1])<4.6&&lights[i+2]<grade(q[0],q[1])+1.6))lights[i+3]=lights[i+4]=lights[i+5]=0;gl.bindBuffer(gl.ARRAY_BUFFER,lightsBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,lights)}
 // the old model measured the palms from the first ring of bark, a metre up: stand them on the ground
 info.palms.forEach(p=>{const g=grade(p[0],p[1])-.02,up=p[2]-g;if(up>.3&&up<1.6){p[2]=g;p[3]+=up}});
 const stats={calls:0,tris:0};
 // a lighter copy of the same thing once it is small in the picture
 const lighter=(name,d,k)=>d>Math.max(18,15*info.at[name][2])*k&&info.at[name+'f']?name+'f':d>Math.max(6,4.2*info.at[name][2])*k&&info.at[name+'m']?name+'m':name;
 // what stands in the picture, sent to the card before the picture is opened
 function prepare(c,m){
  let n=0;const lots=[],fine=(opt.quality&&tier<2?1:.6)/(c.coarse||1),level=(name,d)=>m?info.at[name+'f']?name+'f':name:lighter(name,d,fine);
  const group=(name,items,ty=0)=>{const by={};for(const q of items)(by[level(name,q[0])]??=[]).push(q);for(const k in by){lots.push([k,n,by[k].length,0,ty,0,Math.min(...by[k].map(q=>q[0]))]);for(const q of by[k]){for(let i=0;i<8;i++)data[n*8+i]=q[i+1];n++}}};
  const seen=(a,b,h,r)=>{const X=a-c.x,Y=b-c.y,Z=h-c.z,D=X*c.sn+Y*c.cs,F=D*c.cp+Z*c.sp;return F>-r&&Math.abs(X*c.cs-Y*c.sn)<F*c.w+r*c.hw&&Math.abs(Z*c.cp-D*c.sp)<F*c.h+r*c.hh};
  const q=opt.quality&&tier<2?1:.6;
  for(let k=0;k<3;k++)for(const far of [0,1]){const from=n;for(const t of trees){if(t.kind!==k)continue;const d=Math.hypot(t.a-c.x,t.b-c.y);if((d>27*q||m?1:0)!==far||d>(m?70:190)||!seen(t.a,t.b,t.c+t.h*.5,Math.max(t.h*.6,t.r*.6)))continue;data.set([t.a,t.b,t.c,t.r,Math.cos(t.turn),Math.sin(t.turn),t.h,t.seed],n++*8)}if(n>from)lots.push(['tree'+k+(far?'f':''),from,n-from,0,0,0])}
  const place=(name,a,b,turn,pic,power,own)=>{const g=grade(a,b),far=own!==undefined&&Math.abs(own-g)>.25,c_=Math.cos(turn),s_=Math.sin(turn);data.set([a,b,(own??g)+.012,1,c_,s_,1,power],n*8);lots.push([name,n++,1,pic,far?0:(grade(a+1.5,b)-grade(a-1.5,b))/3,far?0:(grade(a,b+.8)-grade(a,b-.8))/1.6])};      // own: the height of the street under it, where the slopes of the junction do not reach
  if(mode!=='tour'||proof||night>.3)for(const [name,a,b,turn,pic,power] of nowGame()?parked.slice(0,2):parked)if(!(m&&Math.hypot(a-c.x,b-c.y)>60)&&seen(a,b,grade(a,b)+1.4,5))place(name,a,b,turn,pic,power);
  if((mode!=='tour'||proof||night>.3)&&Math.hypot(TABLE[0]-c.x,TABLE[1]-c.y)<(m?20:120)&&seen(TABLE[0],TABLE[1],grade(...TABLE)+.5,1.6))place(Math.hypot(TABLE[0]-c.x,TABLE[1]-c.y)>16?'maptablef':'maptable',TABLE[0],TABLE[1],0,0,0);
  for(const [name,a,b,turn,pic,power] of patrols())if(seen(a,b,grade2(a,b)+1,5)&&Math.hypot(a-c.x,b-c.y)<260){data.set([a,b,grade2(a,b)+.012,1,Math.cos(turn),Math.sin(turn),1,power],n*8);lots.push([name,n++,1,pic,0,0])}
  // the cars of the teams, on the road or waiting beside their people
  for(const q of fleetNow()){if(!seen(q.a,q.b,q.h+1.4,5.5)||Math.hypot(q.a-c.x,q.b-c.y)>(m?60:300))continue;const lean=(du,dv)=>{const f=floorAt(q.a+du,q.b+dv,q.h),g=floorAt(q.a-du,q.b-dv,q.h);return Number.isFinite(f)&&Number.isFinite(g)&&Math.abs(f-g)<.7?(f-g)/(2*Math.hypot(du,dv)):0};data.set([q.a,q.b,q.h+.012,1,Math.cos(q.turn),Math.sin(q.turn),1,q.power],n*8);lots.push([q.name,n++,1,q.pic,lean(1.4,0),lean(0,1.4)])}
  if(!m)for(const [a,b,h,,of,i] of bonfires())if(seen(a,b,h+.4,3)){
   if(of){const p=eventPos({id:of}),t=Math.atan2(Math.cos(p.d),Math.sin(p.d))-.24;if(of==='fire_car'){if(i)continue;data.set([a+.85*Math.cos(t),b+.85*Math.sin(t),h-burning.fire_car[0][2]+.012,1,-Math.cos(t),-Math.sin(t),1,0],n*8);lots.push(['patrol',n++,1,1,0,0]);continue}
    if(of==='generator'){data.set([a+.1,b+.2,h+.03,1,Math.cos(t),Math.sin(t),1,0],n*8);lots.push(['cabinet',n++,1,0,0,0]);data.set([a,b,h+.30,1,1,0,1,0],n*8);lots.push(['pile',n++,1,0,0,0]);continue}
    for(const [i,[u,v,r,w]] of [[.5,.2,.4,1.45],[-.6,.5,2.2,-1.4],[.1,-.7,3.9,1.5]].entries()){data.set([a+u,b+v,h+.02,1,Math.cos(r),Math.sin(r),1,carPaint[5+i%2]],n*8);lots.push(['scooter',n++,1,0,.9*Math.cos(w),.9*Math.sin(w)])}}
   data.set([a,b,h+.01,1,Math.cos(a),Math.sin(a),1,0],n*8);lots.push(['pile',n++,1,0,0,0])}
  if(!m)for(const [name,a,b,h,t] of skyThings())if(seen(a,b,h,1.2)&&Math.hypot(a-c.x,b-c.y,h-c.z)>1.4){data.set([a,b,h,1,Math.cos(t),Math.sin(t),1,0],n*8);lots.push([name,n++,1,0,.05*Math.sin(clock*1.7),.05*Math.cos(clock*1.3)])}
  if(nowGame()||proof||night>.3)for(const [a,b,h,turn] of farTowers)if(Math.hypot(a-c.x,b-c.y)<(m?50:260)&&seen(a,b,h+4,5))place('tower',a,b,turn,0,1,h);
  if(nowGame()||proof||night>.3)for(const [a,b,turn] of towers)if(seen(a,b,grade(a,b)+4,5))place('tower',a,b,turn,0,1);
  if(stageOn()&&seen(...onStage(-4,0),grade(...MASS_STAGE)+4,12)){data.set([...MASS_STAGE,grade(...MASS_STAGE)-.02,1,Math.cos(STAGE_TURN),Math.sin(STAGE_TURN),1,stageHour()<97?stagePower():-1],n*8);lots.push(['stage',n++,1,0,0,0])}
  if(nowGame()||proof||night>.3){const l=[];for(const [a,b,t] of stageOn()?fences.concat(stageFenceNow()):fences){const d=Math.hypot(a-c.x,b-c.y);if(d<(m?40:120)&&seen(a,b,grade(a,b)+.6,1.4))l.push([d,a,b,grade(a,b)+.012,1,Math.cos(t),Math.sin(t),1,0])}group('fence',l)}
  // the skyline of roofs: solar boilers, chillers, masts
  if(!m)for(let k=0;k<4;k++){const l=[],reach=(k===0?170:k===1?210:300)*q;for(const [kind,a,b,g,turn,size] of info.roofs){if(kind!==k)continue;const d=Math.hypot(a-c.x,b-c.y);if(d<reach&&seen(a,b,g+1.5,4))l.push([Math.hypot(d,g-c.z),a,b,g,size,Math.cos(turn),Math.sin(turn),1,0])}group('roof'+k,l)}
  for(const far of [0,1]){const from=n;info.palms.forEach(([a,b,g,h],i)=>{const d=Math.hypot(a-c.x,b-c.y),k=h/6;if((d>30*q||m?1:0)!==far||d>(m?70:260)||!seen(a,b,g+h,4.4*k+1))return;const w=.86+.14*k;data.set([a,b,g,w,Math.cos(i*2.3),Math.sin(i*2.3),(h+.0)/6,(i*.37)%1],n++*8)});if(n>from)lots.push(['palm'+(far?'f':''),from,n-from,0,0,0])}
  info.cars.forEach(([a,b,turn,own],i)=>{const d=Math.hypot(a-c.x,b-c.y);if(d<(m?60:260)&&seen(a,b,own+.8,3)){const k=i*7%5<2?1:0;place(['hatch','sedan'][k],a,b,turn,4+k,carPaint[i*5%12],own)}});
  for(const [a,b,turn,own] of info.buses)if(Math.hypot(a-c.x,b-c.y)<(m?70:300)&&seen(a,b,own+1.6,7))place('bus',a,b,turn,11,.9,own);
  // the furniture of the pavements
  if(!m)for(const kind of kinds){const l=[],reach=kind==='pit'?70:kind==='kiosk'?220:kind==='skip'||kind==='cabinet'?120:85;
   for(const t of street){if(t.name!==kind)continue;const d=Math.hypot(t.a-c.x,t.b-c.y);if(d>reach*(kind==='kiosk'?1:q)||!seen(t.a,t.b,t.g+.6,kind==='kiosk'?3.2:1.3))continue;l.push(kind==='pit'?[d,t.a,t.b,t.g,1,t.c,t.s,t.tx,t.ty]:[d,t.a,t.b,t.g,1,t.c,t.s,1,t.paint])}
   group(kind,l,kind==='pit'?9:0)}
  // what stands in the scenes: chairs, a wheelchair, water, a car with its hazard lights on
  if(!m)for(const [a,b,h,t] of haltFences())if(seen(a,b,h+.6,2)&&Math.hypot(a-c.x,b-c.y)<150){data.set([a,b,h+.012,1,Math.cos(t),Math.sin(t),1,0],n*8);lots.push(['fence',n++,1,0,0,0])}
  if(!m)sceneThings((name,a,b,h,turn)=>{if(!seen(a,b,h+.5,name.startsWith('car')?4:name==='truck'||name==='transport'?6:1.5)||Math.hypot(a-c.x,b-c.y)>90)return;const f=floorAt(a,b,h),g=Number.isFinite(f)?f:h;if(name==='car'||name==='car2'){const k=name==='car2'?1:0;data.set([a,b,g+.012,1,Math.cos(turn),Math.sin(turn),1,carPaint[k?7:2]],n*8);lots.push([k?'sedan':'hatch',n++,1,4+k,0,0]);return}if(name==='transport'){data.set([a,b,g+.012,1,Math.cos(turn),Math.sin(turn),1,.5],n*8);lots.push([name,n++,1,10,0,0]);return}data.set([a,b,g+.004,1,Math.cos(turn),Math.sin(turn),1,0],n*8);lots.push([name,n++,1,name==='truck'?7:0,0,0])});
  const line=!m&&blockade();if(line)for(const t of line.things){if(!seen(t.a,t.b,t.h+1.4,5)||Math.hypot(t.a-c.x,t.b-c.y)>260)continue;data.set([t.a,t.b,t.h+.012,t.k||1,Math.cos(t.turn),Math.sin(t.turn),1,0],n*8);lots.push([t.name,n++,1,t.name==='truck'?7:0,t.tx,t.ty])}
  const bird=!m&&copter();if(bird&&seen(bird[0],bird[1],bird[2],9)){const a=bird[4];data.set([bird[0],bird[1],bird[2],1,Math.cos(a),Math.sin(a),1,0],n*8);lots.push(['heli',n++,1,0,-.07*Math.cos(a),-.07*Math.sin(a)])}
  // the highway under the junction, both ways, lamps lit
  if(!m)for(const kind of [0,1]){const from=n;for(const [id,road,x0,y0,z0,initial,speed,lane] of mot){if(road===2)continue;const tab=routes[road];
   for(let k=0;k<9;k++){if((k*5+id)%3===0!==(kind===0))continue;let sy=((y0+speed*clock+4320+360+80*k+Math.sin(k*17+id)*14)%720+720)%720-360;if(stopped(road))sy=(road===0?-254:134)+(road===0?1:-1)*(k*10+(id%3)*1.45);
    const sx=interp(tab,sy)+lane;if(Math.hypot(sx-c.x,sy-c.y)>330||!seen(sx,sy,-10,4))continue;const a=Math.atan2(2*Math.sign(speed),(interp(tab,sy+1)-interp(tab,sy-1))*Math.sign(speed));data.set([sx,sy,-10.80,1,Math.cos(a),Math.sin(a),1,carPaint[(id*3+k*7)%12]-32768],n++*8)}}
   if(n>from)lots.push([kind?'hatchf':'sedanf',from,n-from,kind?4:5,0,0])}
  // single things: how far each one is decides how much of it is drawn, and the near ones come first
  for(const l of lots){if(l[6]!==undefined)continue;const d=l[2]===1?Math.hypot(data[l[1]*8]-c.x,data[l[1]*8+1]-c.y,data[l[1]*8+2]+1-c.z):60;l[6]=d;if(l[2]===1&&!/^(tree|palm)/.test(l[0]))l[0]=level(l[0],d)}
  lots.sort((a,b)=>a[6]-b[6]);if(n)many.fill(data,n*8);stats.calls=lots.length;return {m,lots,from:many.now}
 }
 function paint(job){
  if(!job||!job.lots.length)return;gl.bindVertexArray(vao);gl.useProgram(prog);gl.uniform1f(L.tick,clock);gl.disable(gl.CULL_FACE);gl.bindBuffer(gl.ARRAY_BUFFER,job.from);let open_=true;
  for(const [name,from,count,pic,tx,ty] of job.lots){const [s,all,size,core]=info.at[name],k=job.m?core:all,flat=job.m||/^(tree|palm)/.test(name);if(flat!==open_)(open_=flat)?gl.disable(gl.CULL_FACE):gl.enable(gl.CULL_FACE);gl.uniform1f(L.size,size);gl.uniform1f(L.skin,pic);gl.uniform2f(L.tilt,tx,ty);gl.vertexAttribPointer(4,4,gl.FLOAT,false,32,from*32);gl.vertexAttribPointer(5,4,gl.FLOAT,false,32,from*32+16);gl.drawElementsInstanced(gl.TRIANGLES,k,gl.UNSIGNED_INT,s*4,count);stats.tris+=k/3*count}
  gl.disable(gl.CULL_FACE);gl.bindVertexArray(null)
 }
 return {prog,prepare,paint,feet,cast,stats,kiosks:street.filter(q=>q.name==='kiosk').map(q=>[q.a+1.9*q.c,q.b+1.9*q.s,q.g+2.0])}
}
