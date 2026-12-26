// The V11 proof section: 300 people, three of them close, on 80 metres around the crosswalk.
function proofPeople(){
 const list=[],r=(()=>{let s=20261212;return ()=>{s=s*1664525+1013904223>>>0;return s/4294967296}})();
 const blocked=(a,b)=>Math.abs(a+32.5)<4.4&&Math.abs(b+3.83)<2.1||Math.hypot((a+40.94)/3.7,(b-.21)/2.8)<1||fixtures(a,b);
 // denser towards the middle, thinning into small groups at the edges
 const dens=(a,b)=>Math.exp(-Math.pow((a+22)/15,4)-Math.pow((b+2.5)/10.5,4))+.5*Math.exp(-Math.pow((a+37)/7,2)-Math.pow((b+12.5)/3.4,2))+.22*Math.exp(-Math.pow((a+8)/18,2)-Math.pow((b-3)/13,2));
 for(let k=0;k<60000&&list.length<297;k++){
  const a=-46+r()*58,b=-19+r()*36,d=dens(a,b);if(r()>d||blocked(a,b))continue;const gap=.50+.62*(1-Math.min(1,d))+.15*r();
  if(list.some(p=>Math.abs(p[0]-a)<gap&&Math.hypot(p[0]-a,p[1]-b)<gap))continue;if(Math.hypot(a+56,b+15.5)<5)continue;
  const f=floorAt(a,b,grade(a,b));if(!Number.isFinite(f))continue;
  // most face the police line and the crosswalk, some talk with whoever is next to them
  const near=list.find(p=>Math.hypot(p[0]-a,p[1]-b)<1.25),talk=near&&r()<.20,to=talk?Math.atan2(near[1]-b,near[0]-a):Math.atan2(-9+r()*8-b,-60-a)+(r()-.5)*.85,s=list.length*37+11;
  const roll=r(),[clip,held]=talk?['talk',0]:roll<.17?['flag',1]:roll<.27?['flag2',1]:roll<.33?['flag',2]:roll<.37?['flag2',2]:roll<.44?['film',3]:roll<.48?['text',3]:roll<.50?['call',3]:roll<.58?['clap',0]:roll<.64?['fist',0]:roll<.69?['cheer2',0]:roll<.73?['angry',0]:roll<.77?['angry2',0]:roll<.82?['hips',0]:roll<.88?['listen',0]:roll<.94?['idle2',0]:['idle',0];
  list.push([a,b,f,to,civil(s),clip,r()*5,s,held]);
 }
 return list
}
function startProof(){
 homeEl.hidden=true;mode='tour';night=1;choose(0);proof={list:proofPeople(),heroes:[['f1',-52.35,-13.55,'talk',0,23],['p1',-53.75,-12.15,'hips',0,5],['m2',-51.55,-15.2,'flag',1,64]],
  cast(){for(const p of this.list)crowd.add(p[4],p[0],p[1],p[2],p[3],p[5],clock+p[6],p[7],p[8]);
   for(const [id,a,b,clip,held,s] of this.heroes){const f=floorAt(a,b,grade(a,b)),d=Math.hypot(x-a,y-b);let yaw11=Math.atan2(y-b,x-a);if(d>9)yaw11=Math.atan2(-15.5-b,-56-a);crowd.add(crowd.ids.indexOf(id),a,b,Number.isFinite(f)?f:grade(a,b),yaw11+.18*Math.sin(clock*.23+s),clip,clock+s,s,held,1)}}};
 x=-56;y=-15.5;z=eyeLevel(x,y);yaw=1.12;pitch=.045;if(opt.sound&&soundCtx)soundCtx.resume();meter11.start();tablet.boot(false);dirty=true
}
// How the game ran, by how thick the crowd was, while the player walked the street. The settings page of the tablet copies it as one line.
const meter11={
 bins:{},trend:[],now:[],from:0,heat:'',late:{},busy:0,start(){this.late={};this.bins={};this.trend=[];this.now=[];this.from=performance.now()},stop(){},
 gpu(){if(this.name)return this.name;const e=gl.getExtension('WEBGL_debug_renderer_info');return this.name=String(e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)).slice(0,60)},
 frame(d,work,rest){if(document.hidden||d>5000)return;if(d<500)this.now.push(d);if(this.now.length>240)this.now.shift();if(rest||d>1000)return;if(!this.from)this.from=performance.now();
  // a picture that came far too late: what was going on
  const long=this.busy;this.busy=0;if(d>Math.max(38,pace60.gap*2.3)){const w=performance.now()-pace60.moved<900?'step':work>13?'draw':long>18?'page':'card';this.late[w]=(this.late[w]||0)+1}
  const n=crowd?.stats.drawn||0,k=n>=90?'crowd':n>=30?'group':'street',b=this.bins[k]||(this.bins[k]={t:[],work:0,gpu:0,n:0,drawn:0,tris:0});b.t.push(d);if(b.t.length>1800)b.t.shift();b.n++;b.work+=work;b.gpu+=pace60.gpu;b.drawn+=n;b.tris+=crowd?.stats.tris||0;
  const m=Math.floor((performance.now()-this.from)/60000),q=this.trend[m]||(this.trend[m]=[0,0]);q[0]+=d;q[1]++},
 sum(list=this.now){const a=[...list].sort((p,q)=>q-p),m=a.reduce((p,q)=>p+q,0)/Math.max(1,a.length),w=a.slice(0,Math.max(1,Math.ceil(a.length*.02)));if(!a.length)return {fps:'-',low:'-'};return {fps:Math.round(1000/Math.max(1,m)),low:Math.round(1000/Math.max(1,w.reduce((p,q)=>p+q,0)/w.length))}},
 line(){
  const of=Object.entries(this.bins).filter(([,b])=>b.n>30).map(([k,b])=>{const s=this.sum(b.t),a=v=>(v/b.n).toFixed(1);return `${k} ${s.fps}/${s.low} (${Math.round(b.n)}f, work ${a(b.work)}ms${b.gpu?`, card ${a(b.gpu)}ms`:''}, bodies ${Math.round(b.drawn/b.n)}, ${Math.round(b.tris/b.n/1000)}k tris)`}),t=this.trend.filter(q=>q&&q[1]>60).map(q=>Math.round(1000*q[1]/q[0])),s=this.sum();
  return `Kaplan @@version@@ | ${of.join(' | ')||'no street time yet'} | tablet ${s.fps}/${s.low} | minutes ${t.join(' ')||'-'} | ${picW}x${picH} in ${cv.width}x${cv.height} of ${Math.round(innerWidth*devicePixelRatio)}x${Math.round(innerHeight*devicePixelRatio)} | late ${Object.entries(this.late).map(q=>q.join(' ')).join(' ')||'none'} | steps ${pace60.path.join('>')}${pace60.hot?' hot':''} heat ${this.heat||'-'} beat ${pace60.hz||'-'} msaa ${night11?.samples??'-'} ${opt.quality?'high':'light'} ${opt.smooth?'60':'30'} | first ${bench11.card?bench11.card.map(v=>v.toFixed(1)).join(' '):'-'} | ${bench11.told||'no test'} | ${this.gpu()} | ${(navigator.userAgent.match(/\(([^)]*)\)/)||[])[1]||''} ${(navigator.userAgent.match(/Chrome\/\d+/)||[])[0]||''}`.slice(0,1500)}
};
try{new PerformanceObserver(l=>{for(const e of l.getEntries())meter11.busy+=e.duration}).observe({entryTypes:['longtask']})}catch{}
