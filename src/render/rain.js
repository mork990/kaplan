// Rain. Some nights it comes for a while: the road gets wet and mirrors the lights, umbrellas open, people leave earlier, the drone has to land.
// All of it follows from the hour of the shift, so a saved game comes back to the same weather. A sky is a list of showers: from, until, how hard
const SKIES=[[],[[90,134,1]],[[22,42,.55],[141,188,1]]],showers=()=>nowGame()?SKIES[game.sky||0]:[];
const rainNow=()=>{let k=0;for(const [a,b,h] of showers())k=Math.max(k,h*clamp((game.t-a)/5)*clamp((b-game.t)/7));return k};
// how wet the ground is, 0 to 1: it takes minutes to get wet and an hour to dry
function wetRoad(){if(camera11)return 0;let k=opt.wet?1:0;for(const [a,b,h] of showers()){const t=game.t;k=Math.max(k,t<a?0:Math.min(1,h*1.5)*(t<b?clamp((t-a)/6):clamp(1-(t-b)/95)))}return k}
// the part of the crowd that had enough and went home; it does not come back
const thinned=()=>{let k=0;for(const [a,b,h] of showers())k=Math.max(k,.36*h*clamp((game.t-a-2)/(b-a+14)));if(nowGame()&&game.early)k+=.30*clamp((game.t-game.early)/24);return k};
let camera11=false;const brolly=(seed,k=rainNow())=>k>.1&&(Math.abs(seed)*.6180)%1<.42*clamp(k*1.3);
let rainGl=null;
function drawRain(h_,asp,sn,cs,sp,cp){
 const k=rainNow();if(k<.02||z<-60)return;
 if(!rainGl){const p=shader(uniforms+`uniform float tick,expo,force;uniform vec3 lamp;out vec4 col;float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){float i=float(gl_VertexID/6),m=float(gl_VertexID%6),e_=m==0.||m==1.||m==4.?-1.:1.,g=m==1.||m==4.||m==5.?1.:0.;bool near=i<900.;vec3 B=near?vec3(9.,9.,7.):vec3(34.,34.,18.);vec3 v=vec3(1.3,-.7,-9.2)*(.85+.3*h1(i+.3));
 vec3 q=vec3(h1(i),h1(i+17.),h1(i+31.))*B+v*tick*1.,c=eye+front*B.x*.36;vec3 p=mod(q-c,B)-B*.5+c;float len=near?.034:.05;p+=v*len*(g-.5);
 vec3 a=p-eye;float w=dot(a,front);if(w<.35){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 A=vec2(dot(a,side)/coeff.x,dot(a,up)/coeff.y);vec3 b=a+v*.01;float w2=max(dot(b,front),.2);vec2 D=(vec2(dot(b,side)/coeff.x,dot(b,up)/coeff.y)/w2-A/w)*screen;D=length(D)>1e-4?normalize(D):vec2(0.,1.);
 float px=clamp(.0013*screen.y/(w*coeff.y),.55,1.6);A+=vec2(-D.y,D.x)*e_*px*2./screen*w;gl_Position=vec4(A,w*1.00025-.24,w);float fade=smoothstep(.35,1.2,w)*(1.-smoothstep(near?6.:22.,near?9.:34.,w));
 col=vec4((vec3(.62,.66,.74)*.026+lamp)*(near?1.:.8)*fade*(.4+.6*h1(i+7.))*step(h1(i+3.),force)*(p.x>-61.&&p.x<-50.5&&p.y>2.2&&p.y<12.5&&p.z<4.6?0.:1.),1.);}`,`in vec4 col;uniform float expo;out vec4 color;void main(){color=vec4(col.rgb*expo,0.);}`);
  rainGl={p,L:Object.fromEntries(['eye','front','up','side','coeff','screen','expo','tick','force','lamp'].map(k=>[k,gl.getUniformLocation(p,k)])),vao:gl.createVertexArray()}}
 const L=rainGl.L,vp=gl.getParameter(gl.VIEWPORT),l=.045*lumAt11(x,y,z);gl.useProgram(rainGl.p);gl.uniform3f(L.eye,x,y,z);gl.uniform3f(L.front,sn*cp,cs*cp,sp);gl.uniform3f(L.up,-sn*sp,-cs*sp,cp);gl.uniform3f(L.side,cs,-sn,0);gl.uniform2f(L.coeff,h_*asp,h_);gl.uniform2f(L.screen,vp[2],vp[3]);gl.uniform1f(L.expo,EXPOSURE);gl.uniform1f(L.tick,clock%512);gl.uniform1f(L.force,k);gl.uniform3f(L.lamp,l,l*.96,l*.88);
 gl.bindVertexArray(rainGl.vao);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.TRIANGLES,0,6*Math.floor((opt.quality&&tier<2?3400:1500)));gl.disable(gl.BLEND);gl.depthMask(true)
}
const lumAt11=(a,b,c)=>night11?.lumAt?.(a,b,c)||.05;
// its sound: a steady hiss all around and a lower patter on the ground near you
let rainNode=null;
function rainAudio(){
 const k=opt.sound&&soundCtx&&heardStreet()?rainNow():0;if(!k&&!rainNode)return;const c=soundCtx,t=c.currentTime;
 if(!rainNode){const s=c.createBufferSource(),s2=c.createBufferSource(),h=c.createBiquadFilter(),l=c.createBiquadFilter(),g=c.createGain(),g2=c.createGain(),o=c.createGain();s.buffer=s2.buffer=noise;s.loop=s2.loop=true;s2.playbackRate.value=.63;h.type='highpass';h.frequency.value=3400;l.type='bandpass';l.frequency.value=900;l.Q.value=.5;g.gain.value=.16;g2.gain.value=.10;o.gain.value=0;s.connect(h).connect(g).connect(o);s2.connect(l).connect(g2).connect(o);o.connect(master);s.start();s2.start();rainNode={o,l:[s,s2]}}
 rainNode.o.gain.setTargetAtTime(k*(ride?.live?1.3:1),t,.8);if(!k&&rainNode.o.gain.value<.004){for(const s of rainNode.l)s.stop();rainNode.o.disconnect();rainNode=null}
}
// what it does to the evening
function rainStep(dt){
 const g=game,k=rainNow();rainAudio();tablet.wet(k);
 for(const [a,b,h] of showers()){if(h>.9&&g.t>a-13&&g.t<a&&g.skySaid!==a){g.skySaid=a;tx10('יעל · חפ״ק','קודקוד מחפ״ק. במכ״ם הגשם יש ענן מהים, עוד עשרים דקות הוא מעלינו. הרחפן יצטרך לרדת.','sky'+a)}if(h>.9&&g.t>a+7&&g.t<b-12&&g.t<132)raise('rain.'+a)}
 if(k<.25&&g.drone?.rain){delete g.drone.rain;if(g.drone.swap===undefined)tx10('רחפן','קודקוד מרחפן. הגשם נחלש, אני חוזר לאוויר.','dry'+Math.floor(g.t))}
 if(!k)return;calm(-.0016*k*dt);
 if(k>.4&&g.drone&&g.drone.rain===undefined){g.drone.rain=1;if(g.drone.swap===undefined)tx10('רחפן','קודקוד מרחפן. גשם חזק, אני חייב לרדת. אין תמונה עד שזה נרגע.','rain'+Math.floor(g.t),1)}
}
