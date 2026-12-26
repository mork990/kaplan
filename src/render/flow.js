// People on their way: from the train and the side streets to the rally, from the rally to the ramps, down to the highway, and home.
// Where each of them is follows from the hour alone, so nothing is stored; what happens at a call turns them back or lets them through.
const FLOW_WAYS={
 train:[[247,-66],[226,-53],[202,-46],[178,-38],[154,-30],[128,-23],[104,-19],[80,-16],[58,-14],[40,-13],[22,-10],[8,-7]],
 west:[[-128,-13],[-100,-13.5],[-74,-13],[-52,-13.5],[-34,-12],[-18,-8]],
 north:[[22,150],[14,118],[8,92],[3,66],[0,44],[-3,24],[-4,10]],
 rampS:[[10,-9],[30,-13],[54,-15.5],[80,-18],[106,-21.5],[132,-26],[158,-33],[182,-41.5],[198,-50],[207,-60],[210,-72],[210.4,-84],[210.4,-116],[210.6,-160],[210.9,-204],[212,-240],[214,-272],[217,-288],[224,-291]],
 rampN:[[10,-6],[30,-9.5],[54,-12],[80,-15],[106,-18],[132,-22],[158,-29],[182,-37],[206,-45],[232,-53],[262,-62],[292,-71],[318,-78.5],[336,-80],[343,-72],[344.6,-58],[344.4,-38],[342.6,-6],[339,30],[337.6,70],[338.6,104],[341.5,132],[345,152],[344,166]],
 east:[[10,-4],[54,-9],[106,-15],[158,-26],[206,-42],[262,-58],[318,-74.5],[352,-88],[384,-101],[412,-110]]
};
let flow=null;
function createFlow(people,bodies){
 const ways={},STEP=2,at0=(a,b)=>{for(const r of [-.42,0,-1.5,1,2.4,-3,-5,-7,-9,-10.8]){const f=floorAt(a,b,r);if(Number.isFinite(f))return f}return NaN};
 for(const [name,l] of Object.entries(FLOW_WAYS)){
  const P=[];for(let i=0;i<l.length-1;i++){const [a,b]=l[i],[c,d]=l[i+1],n=Math.max(1,Math.round(Math.hypot(c-a,d-b)/STEP));for(let j=0;j<n;j++)P.push([a+(c-a)*j/n,b+(d-b)*j/n])}P.push(l.at(-1));
  let h=NaN;for(let i=0;i<P.length&&!Number.isFinite(h);i++)h=at0(...P[i]);const W=P.map(([a,b],i)=>{const [u,v]=P[Math.min(P.length-1,i+2)],[p,q]=P[Math.max(0,i-2)],t=Math.atan2(v-q,u-p),f=floorAt(a,b,h);if(Number.isFinite(f))h=f;const c=Math.cos(t),s=Math.sin(t),side=k=>{let w=0,g=h;for(let d=.5;d<=5.5;d+=.5){const A=a-s*d*k,B=b+c*d*k,e=floorAt(A,B,g);if(!Number.isFinite(e)||Math.abs(e-g)>.35||fixtures(A,B)||thingsInfo.cars.some(q=>Math.hypot(q[0]-A,q[1]-B)<2.6)||thingsInfo.trees.some(q=>Math.hypot(q[0]-A,q[1]-B)<.9)||thingsInfo.street.some(q=>Math.hypot(q[1]-A,q[2]-B)<.9))break;g=e;w=d}return Math.max(0,w-.35)};return [a,b,h,t,side(1),side(-1),c,s]});
  for(const k of [4,5]){const m=W.map((_,i)=>Math.min(...W.slice(Math.max(0,i-3),i+4).map(q=>q[k])));W.forEach((q,i)=>{const l=m.slice(Math.max(0,i-4),i+5);q[k]=l.reduce((a,b)=>a+b,0)/l.length})}
  ways[name]=W}
 const lengthTo=(name,a,b)=>{let best=0,d=1e9;ways[name].forEach((q,i)=>{const e=Math.hypot(q[0]-a,q[1]-b);if(e<d){d=e;best=i}});return best*STEP};
 const lineE=lengthTo('east',168.4,-28.4),lineS=lengthTo('rampS',164,-35.5),lineN=lengthTo('rampN',164,-31.5),topS=lengthTo('rampS',210.4,-73),topN=lengthTo('rampN',344.6,-56);
 // [way, how many, when they leave: from, to (moments of the shift, counted from the call if there is one), metres a second, call, where they start, where they end, back: from the end to the beginning]
 const PLAN_=[
  {way:'train',n:300,t:[-96,58],v:[1.15,1.6]},{way:'west',n:130,t:[-60,52],v:[1.1,1.5]},{way:'north',n:110,t:[-64,50],v:[1.1,1.5]},{way:'east',n:120,t:[34,176],v:[1.2,1.7],halt:lineE},
  {way:'east',n:520,t:[38,84],v:[1.15,1.6],halt:lineE,march:.24},
  {way:'rampS',n:200,t:[-27,14],v:[2.7,3.5],call:'breach_s',to:topS,halt:lineS},{way:'rampS',n:150,t:[-50,8],v:[1.5,1.9],call:'breach_s',to:topS,halt:lineS},
  {way:'rampN',n:170,t:[-49,4],v:[2.7,3.4],call:'breach_n',to:topN,halt:lineN},{way:'rampN',n:120,t:[-84,-6],v:[1.5,1.9],call:'breach_n',to:topN,halt:lineN},
  {way:'rampS',n:300,t:[-22,34],v:[1.6,2.9],call:'block_s',from:topS-110},{way:'rampN',n:240,t:[-26,32],v:[1.6,2.9],call:'block_n',from:topN-110},
  {way:'rampS',n:240,t:[1,22],v:[1.3,1.8],after:'block_s',back:1,to:topS-60},{way:'rampN',n:200,t:[1,22],v:[1.3,1.8],after:'block_n',back:1,to:topN-90},
  {way:'train',n:460,t:[88,206],v:[1.1,1.6],back:1},{way:'west',n:220,t:[94,212],v:[1.1,1.5],back:1},{way:'north',n:150,t:[92,206],v:[1.1,1.5],back:1}];
 let s=77123;const r=()=>{s=Math.imul(s,1664525)+1013904223>>>0;return s/4294967296};
 for(const f of PLAN_){f.W=ways[f.way];f.L=(f.W.length-1)*STEP;f.a=f.from||0;f.z=f.to??f.L;f.who=Array.from({length:f.n},(_,i)=>{const id=Math.floor(r()*9e4),v=civil(id),seed=id%977+r(),d=people.dress(v,seed),u=(i+r())/f.n;return {t:f.t[0]+(f.t[1]-f.t[0])*u+(r()-.5)*2.5,v:f.v[0]+(f.v[1]-f.v[0])*r(),lat:r(),id:v,body:Math.max(0,bodies.indexOf(v)),seed,size:.955+.085*r(),held:r()<(f.march||.13)?1:r()<.05?2:r()<.12?3:0,on:r(),ink:[...d[0],d[1]?235:0,...d[2],d[3]?220:0]}})}
 const MAX=1300,F=new Float32Array(MAX*14),B=new Uint8Array(F.buffer),ring=bufferRing(F.byteLength),vao=gl.createVertexArray();let n=0,seen_=0;
 gl.bindVertexArray(vao);for(let i=0;i<5;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null);
 // when a call opens and closes; before that, when it is due
 const span=id=>{const g=game,w=g.when?.[id],q=!w&&g.queue.find(q=>q[1]===id);return w||(q?[q[0]]:null)};
 // where one of them is: place, heading, metres walked, or nothing if he is not on the way now
 function spot(f,p,t,w){
  const T=f.call?w[0]:f.after?w[1]:0;let u=p.v*(t-T-p.t)/pace,dir=1;if(u<0)return null;
  // stopped by the line across the road: whoever had not passed it yet stands before it, and turns back when it is over
  const g=f.halt&&nowGame()?game:null;if(g?.march===0&&(f.march||p.on<.62)&&p.v*(g.marchAt+5-T-p.t)/pace<f.halt){const m=f.halt-1.6-(f.march?24:15)*(.8*clamp((p.t-f.t[0])/(f.t[1]-f.t[0]))+.2*((p.seed*.618)%1));if(u>m){const end=g.marchAt+82+p.on*24;if(t<end)return place(f,p,m,m,1,1);const s=m-p.v*(t-end)/pace;return s<0?null:place(f,p,s,2*m-s,-1,0)}}
  if(f.call&&w[1]!==undefined&&t>w[1]){const u1=p.v*(w[1]-T-p.t)/pace;if(u1<0)return null;if(f.call.startsWith('breach')&&w[2]===false&&f.a+u1<f.z){if(f.a+u>=f.L)return null}else{if(f.a+u1>=f.z)return null;u=u1-p.v*(t-w[1])/pace*1.02;dir=-1;if(u<-40)return null}}
  else if(f.a+u>=f.z)return null;
  let s=f.a+u;const go=u;if(f.back){s=f.L-u;dir=-1;if(f.to!==undefined?s<=f.z:s<=0)return null}return s<0||s>=f.L?null:place(f,p,s,go,dir,0)
 }
 function place(f,p,s,go,dir,still_){
  const k=s/STEP,i=Math.floor(k),m=k-i,A=f.W[i],C=f.W[i+1]||A,l=A[4]+(C[4]-A[4])*m,q=A[5]+(C[5]-A[5])*m,o=-q+(l+q)*p.lat+.25*Math.sin(go*.13+p.seed),c=A[6],e=A[7];
  return [A[0]+(C[0]-A[0])*m-e*o,A[1]+(C[1]-A[1])*m+c*o,A[2]+(C[2]-A[2])*m,A[3]+(dir<0?Math.PI:0),go,still_]
 }
 function each(fn){if(!nowGame()&&mode!=='home')return;const g=nowGame()?game:null,t=g?g.t:52;for(const f of PLAN_){const w=f.call||f.after?g&&span(f.call||f.after):[0];if(!w||f.after&&(w[1]===undefined||w[2]===false))continue;const T=f.call?w[0]:f.after?w[1]:0;if(t<T+f.t[0]-2||t>T+f.t[1]+f.L*pace/f.v[0]+60)continue;for(const p of f.who){const q=spot(f,p,t,w);if(q)fn(f,p,q)}}}
 function cast(reach,far){
  n=0;seen_=0;if(!opt.gather||proof||night<=.3)return;const weak=!(opt.quality&&tier<2),fx=Math.sin(yaw),fy=Math.cos(yaw);
  each((f,p,q)=>{if(weak&&p.on>.6)return;seen_++;const u=q[0]-x,v=q[1]-y,d=Math.hypot(u,v);if(d>330)return;const ahead=u*fx+v*fy;if(ahead<-reach-2)return;const run=p.v>2.2,st=q[5];
   if(d<reach){if(d<.9||nowGame()&&carAt(q[0],q[1]))return;let a=q[0],b=q[1];if(d<1.5){const k=(1.5-d)*.9/Math.max(d,.05);a+=u*k;b+=v*k}if(d<14&&pushers.length)[a,b]=aside(a,b);const h=floorAt(a,b,q[2]);crowd.add(p.id,a,b,Number.isFinite(h)?h:q[2],q[3],st?(p.held===1?'flag':p.held===2?'flag2':p.on<.2?'fist':p.on<.4?'angry2':'idle2'):run?'run':p.held===1?'walkflag':'walk',st?clock+p.seed:q[4]+p.seed,p.seed|0,run&&p.held!==1?0:p.held,p.size);return}
   if(n<MAX){const o=n*14;F[o]=q[0];F[o+1]=q[1];F[o+2]=q[2];F[o+3]=q[3];F[o+4]=-1e5;F[o+5]=1e5;F[o+6]=0;F[o+7]=q[2];F[o+8]=p.body;F[o+9]=st?(p.held?2:p.on<.3?1:0):3;F[o+10]=p.seed;F[o+11]=p.size;B.set(p.ink,o*4+48);n++}
   if((p.held===1||p.held===2)&&d<far&&ahead>0)crowd.add(p.id,q[0],q[1],q[2],q[3],st?'flag':run?'run':'walkflag',st?clock+p.seed:q[4]+p.seed,p.seed|0,p.held,p.size,null,true)});
  if(n)ring.fill(F,n*14)
 }
 // the far ones, drawn with the program of the crowd right after it
 function draw(){if(!n)return;gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,ring.now);for(let i=0;i<3;i++)gl.vertexAttribPointer(i,4,gl.FLOAT,false,56,i*16);for(let i=0;i<2;i++)gl.vertexAttribPointer(3+i,4,gl.UNSIGNED_BYTE,true,56,48+i*4);gl.drawArraysInstanced(gl.TRIANGLES,0,6,n)}
 return {ways,plan:PLAN_,cast,draw,each,get size(){return n},get seen(){return seen_}}
}
