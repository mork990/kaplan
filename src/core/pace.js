// How often a picture is drawn and how fine it is. Pictures come at an even rhythm: 60 a second when the phone can, 40 on a fast screen, else a steady 30.
// Steps from the best to the lightest: [milliseconds between pictures, share of the full resolution, tier]
const RUNGS=[[16.7,1.4,0],[16.7,1.2,0],[16.7,1,0],[16.7,.86,0],[16.7,.76,0],[25,1,0],[25,.86,0],[33.3,1,0],[33.3,.86,0],[33.3,.8,1],[33.3,.76,2],[33.3,.66,2]],SHARP=0,FULL=2,CALM=7;
let pageScale=0,pageShape='',picW=0,picH=0,resScale=1,tier=0;   // tier: 0 full, 1 no multisampling, 2 lighter people and reflections
function makePace(set,store={}){
 let rung=FULL,last=-1e9,seen=0,late=0,since=0,quiet=0,hush=0,beat=0,trial=false;const wait=RUNGS.map(()=>9000),next=RUNGS.map(()=>0),beats=[];
 // the neighbour of a step; forty a second only fits screens that beat faster than sixty
 const by=(r,d)=>{do r+=d;while(RUNGS[r]&&RUNGS[r][0]===25&&!P.fast);return r};
 const P={gpu:0,smooth:true,fine:true,fast:false,hot:false,hz:0,path:[],moved:0,
  get rung(){return rung},get gap(){return RUNGS[rung][0]},
  // the first step this player allows
  top(){return !P.smooth?CALM:P.fine&&!P.hot?SHARP:FULL},
  go(r,now){r=Math.min(RUNGS.length-1,Math.max(r,P.top()));if(r===rung)return false;trial=r<rung;rung=r;seen=late=0;since=P.moved=now;hush=now+700;P.path.push(r);if(P.path.length>14)P.path.shift();set(...RUNGS[r],r);return true},
  // every call of the browser, drawn or not, tells how fast the screen beats
  tick(now){const d=now-beat;beat=now;if(d>2&&d<60)beats.push(d);if(beats.length>=120){beats.sort((a,b)=>a-b);const q=beats[24];P.hz=Math.round(1000/q);if(q<11.8)P.fast=true;beats.length=0}},
  // is it time for a picture? `rest`: a raised tablet or the opening page, where thirty are plenty
  due(now,rest){const g=rest?33.3:P.gap;return now-last>=g-3.5},
  // a picture was drawn; late ones are counted, and the step changes when they are many, or when there were none for long
  drew(now,rest){
   const d=now-last;last=now;if(rest){quiet=now+500;seen=late=0;if(P.ready!==undefined){const r=P.ready;P.ready=undefined;if(r<rung)P.go(r,now)}since=now;return d}
   if(now<quiet||now<hush||d>300){since=now;return d}
   seen++;if(d>P.gap*1.45)late++;
   // a step up that does not hold is taken back at once
   if(seen>=80||late>=24||trial&&late>=7&&late>seen*.24){
    if(late>seen*.24){const from=rung;next[from]=now+wait[from];wait[from]=Math.min(240000,wait[from]*3);if(rung<RUNGS.length-1)P.go(by(rung,1),now)}
    else{if(late>seen*.05)since=now;if(seen>=80)trial=false}
    seen=late=0}
   // up again: after a calm stretch, one step at a time, and later each time that it failed
   if(rung>P.top()&&now-since>6000){const up=by(rung,-1),px=RUNGS[up][1]**2/RUNGS[rung][1]**2,room=!P.gpu||P.gpu*px<RUNGS[up][0]*.78;if(now>next[up]&&room){if(P.shy&&(rung<=FULL||now-since<25000))P.ready=up;else P.go(up,now)}else since=now-3000}
   if(rung<P.top())P.go(P.top(),now);
   return d},
  // the phone tells how warm it is: 0 to 1, where 1 is the point at which it slows itself down
  heat(state,room,now){if(state>=2||room>.94){P.hot=true;if(rung<FULL||state>=3&&rung<RUNGS.length-1)P.go(rung<FULL?FULL:by(rung,1),now)}else if(state<2&&room<.84)P.hot=false},
  // from the time that one full picture took: the best step that should hold
  guess(ms){for(let r=FULL;r<RUNGS.length;r++){const [g,s,t]=RUNGS[r];if(g===25&&!P.fast)continue;if(ms*(.3+.7*s*s)*[1,.8,.7][t]<g*.82)return r}return RUNGS.length-1},
  start(r){rung=-1;P.path.length=0;P.go(clamp(r??FULL,0,RUNGS.length-1),0);hush=0;trial=false}};
 return P
}
const pace60=makePace((gap,scale,t,r)=>{resScale=scale;tier=t;size();try{localStorage.setItem('kaplanStep',r)}catch{}});pace60.shy=true;      // a sharper picture waits for a moment when nobody looks at the street
// time on the graphics card, one picture in thirty, where the browser tells it
const card=(()=>{const e=gl.getExtension('EXT_disjoint_timer_query_webgl2');let q=null,open=false,n=0;return {
 begin(){if(!e||q||open||++n%30)return;q=gl.createQuery();gl.beginQuery(e.TIME_ELAPSED_EXT,q);open=true},
 end(){if(open){gl.endQuery(e.TIME_ELAPSED_EXT);open=false}else if(q&&gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;if(!gl.getParameter(e.GPU_DISJOINT_EXT)&&ms>.2&&ms<400)pace60.gpu=pace60.gpu?pace60.gpu*.7+ms*.3:ms;gl.deleteQuery(q);q=null}}}})();
