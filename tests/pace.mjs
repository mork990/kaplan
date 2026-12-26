// The pacing, on made-up phones: a screen of some rate and a card that needs some milliseconds for a full picture.
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('../src/core/pace.js',import.meta.url),'utf8').split('const pace60=')[0];
const make=new Function('const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));'+src+';return {makePace,RUNGS}')();
let bad=0;const ok=(n,c,note='')=>{console.log(c?'pass':'FAIL',n,note);if(!c)bad++};
function play(hz,cost,secs,{timer=false,smooth=true}={}){
 const beat=1000/hz;let scale=1,tier=0,changes=0,rung=2;const P=make.makePace((g,s,t,r)=>{scale=s;tier=t;rung=r;changes++});P.smooth=smooth;P.start(2);changes=0;
 let now=0,free=0;const at=[],hist=[];
 while(now<secs*1000){
  // the browser calls again at the next beat that the card is ready for
  now+=beat;while(now<free)now+=beat;P.tick(now);
  if(P.due(now,false)){const c=cost(now/1000)*(.35+.65*scale*scale)*[1,.82,.68][tier];if(timer)P.gpu=c;P.drew(now,false);at.push(now);hist.push([now,rung]);free=Math.max(now,free)+c}
 }
 const part=(a,b)=>{const q=at.filter(t=>t>=a*1000&&t<b*1000),d=q.slice(1).map((t,i)=>t-q[i]),m=d.reduce((x,y)=>x+y,0)/d.length;return {fps:1000/m,jitter:Math.sqrt(d.reduce((x,y)=>x+(y-m)**2,0)/d.length)}};
 return {part,changes,rung,hist}
}
for(const hz of [60,90,120,144]){const r=play(hz,()=>6,60),q=r.part(5,60);ok(`strong phone, ${hz} Hz: smooth and steady`,q.fps>44&&q.fps<75&&q.jitter<1.5&&r.rung===0,q.fps.toFixed(0)+' fps, step '+r.rung)}
{const r=play(120,()=>5,60,{timer:true}),q=r.part(20,60);ok('with room to spare the picture gets sharper',r.rung===0&&q.fps>58&&q.jitter<1,'step '+r.rung)}
for(const c of [7.4,8.2,9]){const r=play(120,()=>c,90,{timer:true});ok('no flicker between two sharpnesses at '+c+' ms',r.changes<4&&r.part(10,90).fps>55,'changes '+r.changes+', step '+r.rung)}
{const r=play(60,()=>24,120),q=r.part(30,120);ok('a middling phone settles at a steady 30',Math.abs(q.fps-30)<2.5&&r.changes<16,q.fps.toFixed(1)+' fps, jitter '+q.jitter.toFixed(1)+', changes '+r.changes)}
{const r=play(120,()=>24,120),q=r.part(30,120);ok('on a fast screen the same phone gives a steady 40',Math.abs(q.fps-40)<2.5&&r.changes<20,q.fps.toFixed(1)+' fps, jitter '+q.jitter.toFixed(1)+', changes '+r.changes)}
{const r=play(60,()=>55,90),q=r.part(30,90);ok('a weak phone gets lighter pictures',r.rung>=8&&q.fps>25,q.fps.toFixed(1)+' fps, step '+r.rung)}
{const c=t=>t>30&&t<60?21:9,r=play(120,c,150);ok('the thick of the crowd slows it, the empty street brings it back',r.part(5,29).fps>58&&r.part(40,60).fps>28&&r.part(110,150).fps>58,[r.part(5,29),r.part(40,60),r.part(110,150)].map(q=>q.fps.toFixed(0)).join(' ')+', changes '+r.changes)}
{const r=play(120,()=>6,40,{smooth:false}),q=r.part(3,40);ok('the battery setting holds 30',Math.abs(q.fps-30)<1&&q.jitter<1,q.fps.toFixed(1))}
{const P=make.makePace(()=>{});P.start(2);const g=[5,12,15,18,24,40,90].map(c=>P.guess(c));ok('the first guess follows the time of one picture',g[0]===2&&g[1]===2&&g.every((v,i)=>!i||v>=g[i-1])&&g.at(-1)===make.RUNGS.length-1,g.join(' '))}
{const P=make.makePace(()=>{});P.start(0);P.heat(0,.7,1e4);const a=P.rung;P.heat(0,.96,3e4);const b=P.rung;P.heat(0,.9,4e4);const c=P.top();P.heat(0,.8,5e4);ok('a warm phone gets a plainer picture until it cools',a===0&&b===2&&c===2&&P.top()===0,[a,b,c,P.top()].join(' '))}
{const r=play(120,()=>15.2,60),q=r.part(20,60);ok('a sharper step that does not hold is taken back quickly',q.fps>57&&r.changes<8,q.fps.toFixed(1)+' fps, changes '+r.changes+', step '+r.rung)}
process.exit(bad?1:0);
