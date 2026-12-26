// The rally itself: a stage across Begin south, its screen, its lamps in the haze, and whoever is on it.
const STAGE_TURN=1.5708+.17,onStage=(f,l)=>[MASS_STAGE[0]+f*Math.cos(STAGE_TURN)-l*Math.sin(STAGE_TURN),MASS_STAGE[1]+f*Math.sin(STAGE_TURN)+l*Math.cos(STAGE_TURN)],stageLocal=(a,b)=>{const u=a-MASS_STAGE[0],v=b-MASS_STAGE[1];return [u*Math.cos(STAGE_TURN)+v*Math.sin(STAGE_TURN),v*Math.cos(STAGE_TURN)-u*Math.sin(STAGE_TURN)]};
const stageHour=()=>nowGame()?game.t:40,stagePower=()=>{const t=stageHour();return clamp((97-t)/3)*.88+.12*clamp((205-t)/3)};
// for a few minutes before the stage goes dark the crowd is asked to light the lamps of its phones
const torches=()=>{const t=stageHour();return clamp((t-85)/2)*clamp((95-t)/2)};
const stageOn=()=>opt.gather&&night>.3&&!proof;
const stageBlocks=(a,b)=>{const [f,l]=stageLocal(a,b);return f>-9.6&&f<1.5&&Math.abs(l)<8.2||f>2.5&&f<2.9&&Math.abs(l)<7.4};
const stageFence=[-6,-3.6,-1.2,1.2,3.6,6].map(l=>[...onStage(2.7,l),STAGE_TURN+1.5708]);
// two of them swing aside when you have the side opened
const stageFenceNow=()=>nowGame()&&game.gate?stageFence.map(([a,b,t],i)=>i===0||i===5?[...onStage(i?3.5:3.5,i?7.1:-7.1),STAGE_TURN+(i?.25:-.25)]:[a,b,t]):stageFence;
// a line of officers that keeps its distance from the people on the highway
function castLines(){for(const k of [1,2])if(mobHere(k)){const p=points[MASS_AREAS[k].point],along=Math.atan2(Math.cos(p.d),Math.sin(p.d));if(Math.hypot(p.u-x,p.v-y)>150)continue;for(let i=0;i<12;i++){const r=(i<6?-9:4)+(i%6)*1.02,[a,b]=mobSpot(p,r,k===1?-23.5-.4*(i%2):-15.6-.3*(i%2));if(Math.hypot(a-x,b-y)<.7)continue;crowd.add(crowd.police[(i*3+k)%crowd.police.length],a,b,grade2(a,b),along+.18*Math.sin(clock*.3+i*2.3),['idle','hips','idle2','listen','idle','call'][i%6],clock+i*2.9,131+i*13+k,0)}}}
function castStage(){
 castLines();if(!stageOn())return;
 // stewards keep the ambulance lane open through the crowd
 {const t=stageHour();if(t>2&&t<150)for(let i=0;i<14;i++){const sd=i%2?1:-1,a=-25+i*4.6,b=-10.6+sd*1.42,d=Math.hypot(a-x,b-y);if(d>75||d<.7||!Number.isFinite(floorAt(a,b,grade(a,b))))continue;crowd.add(i%3===1?crowd.women[i%crowd.women.length]:crowd.men[(i*3+1)%crowd.men.length],a,b,grade(a,b),sd*1.5708+.5*Math.sin(clock*.21+i*1.9),['idle2','listen','hips','idle','call','listen','wave'][i%7],clock+i*3.3,301+i*7,0,0,VEST)}}const t=stageHour(),h=grade(...MASS_STAGE)+1.29;if(Math.hypot(x-MASS_STAGE[0],y-MASS_STAGE[1])>120)return;
 const on=(v,f,l,turn,clip,s,held=0)=>{const [a,b]=onStage(f,l);crowd.add(crowd.ids.indexOf(v),a,b,h,STAGE_TURN+turn,clip,clock+s,s,held)};
 if(t<96){on('m9',-1.95,0,.10*Math.sin(clock*.4),t>4&&t<84?(Math.sin(clock*.21)>.55?'fist':'talk2'):'idle',211);on('f4',-4.4,-2.6,.25,'clap',33);on('m2',-4.7,-3.5,.3,'listen',35);on('m6',-4.5,2.9,-.3,'clap',71);on('f3',-4.9,3.9,-.35,'listen',19);on('m10',-3.0,-6.2,.9,'film',57,3)}
 const [a,b]=onStage(1.9,-3.4);crowd.add(crowd.ids.indexOf('m4'),a,b,grade(a,b),STAGE_TURN+Math.PI-.35,'film',clock,88,4);
}
// beams that the haze makes visible: soft cones that always turn their side to you
const beamShader=shader(uniforms+`layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;out vec2 q;flat out vec4 t;void main(){vec2 k=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:0.);q=k;t=c;vec3 p=a.xyz+b.xyz*k.y*a.w,s=cross(b.xyz,eye-p);s/=max(length(s),1e-4);p+=s*k.x*mix(.10,b.w,k.y);vec3 e=p-eye;float w=dot(e,front);t.w*=1.-.75*pow(abs(dot(normalize(b.xyz),normalize(a.xyz-eye))),6.);t.w=max(t.w,0.);gl_Position=vec4(dot(e,side)/coeff.x,dot(e,up)/coeff.y,w*1.00025-.24,w);}`,`in vec2 q;flat in vec4 t;out vec4 color;void main(){float x=q.x*q.x,e=max(0.,exp(-x*4.5)-.0111),k=clamp(q.y,0.,1.);float f=pow(1.-k,1.7)*(.35+.65*exp(-k*5.))*smoothstep(0.,.02,k);color=vec4(max(vec3(0.),t.rgb*t.w*e*f),0.);}`);
const beamVao=gl.createVertexArray(),beamData=new Float32Array(48*12),beamBufs=bufferRing(beamData.byteLength,4);
gl.bindVertexArray(beamVao);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null);
const beamAt=Object.fromEntries(['eye','front','up','side','coeff'].map(k=>[k,gl.getUniformLocation(beamShader,k)]));
// the list is made and sent before the picture is opened
function beamsPrepare(){
 let n=0;const put=(p,d,len,wide,rgb,k)=>{const m=Math.hypot(...d);beamData.set([...p,len,d[0]/m,d[1]/m,d[2]/m,wide,...rgb,k],n++*12)};
 const near=Math.hypot(x-MASS_STAGE[0],y-MASS_STAGE[1]);
 if(stageOn()&&near<190){const k=stagePower(),g=grade(...MASS_STAGE),c=Math.cos(STAGE_TURN),s=Math.sin(STAGE_TURN),dir=(f,l,u)=>[f*c-l*s,f*s+l*c,u];
  for(let i=0;i<12;i++){const l=-6.2+12.4*i/11,[a,b]=onStage(-.35,l);i%3?put([a,b,g+6.86],dir(-.62,0,-.80),6.4,1.25,[1,.90,.74],.060*k):put([a,b,g+6.86],dir(.86,.12*Math.sin(i*2.1),-.50),15,2.6,[1,.95,.88],.050*k)}
  if(k>.5)[[-6.3,0],[-5.2,1],[5.2,0],[6.3,1]].forEach(([l,q],i)=>{const [a,b]=onStage(-5.5,l),w=clock*(.33+.05*i)+i*1.9;put([a,b,g+1.95],dir(.55+.25*Math.sin(w*.7),.55*Math.sin(w),1),34,2.7,q?[.16,.42,1]:[.95,.96,1],.052)})}
 // the light towers stand in the same haze
 for(const [a,b,h,t] of farTowers){const d=Math.hypot(a-x,b-y);if(d<80&&Math.abs(h-z)<8)for(const o of [-.55,.55])put([a-o*Math.sin(t),b+o*Math.cos(t),h+7.35],[Math.cos(t+.22*o),Math.sin(t+.22*o),-.62],15,4.6,[1,.97,.92],.034)}
 for(const [a,b,t] of towers){const d=Math.hypot(a-x,b-y);if(d<90)for(const o of [-.55,.55])put([a-o*Math.sin(t),b+o*Math.cos(t),grade(a,b)+7.35],[Math.cos(t+.22*o),Math.sin(t+.22*o),-.62],15,4.6,[1,.97,.92],.034)}
 {const q=searchlight();if(q&&Math.hypot(q.to[0]-x,q.to[1]-y)<260){const d=q.to.map((v,i)=>v-q.from[i]);put(q.from,d,Math.hypot(...d),8.6,[.86,.93,1],.55)}}
 if(n)beamBufs.fill(beamData,n*12);return n
}
function beams(n,h_,asp,sn,cs,sp,cp){
 if(!n)return;gl.useProgram(beamShader);gl.uniform3f(beamAt.eye,x,y,z);gl.uniform3f(beamAt.front,sn*cp,cs*cp,sp);gl.uniform3f(beamAt.up,-sn*sp,-cs*sp,cp);gl.uniform3f(beamAt.side,cs,-sn,0);gl.uniform2f(beamAt.coeff,h_*asp,h_);
 gl.bindVertexArray(beamVao);gl.bindBuffer(gl.ARRAY_BUFFER,beamBufs.now);for(let i=0;i<3;i++)gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.drawArraysInstanced(gl.TRIANGLES,0,6,n);gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null)
}
