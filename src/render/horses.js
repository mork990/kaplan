// Three mounted officers hold a line across the crossing, facing the crowd. Now and then one steps forward and later backs up again.
// gives x, y, heading, metres walked, and whether it is walking
function pathHorse(i,t){
 if(nowGame()&&game.force){const q=rideOut(i);if(q)return q}
 const face=-.10+.05*Math.sin(i*2.1),side=[-2.05,.05,2.1][i],T=46,u=((t+i*17.3)%T+T)%T,ease=k=>{k=clamp(k);return k*k*(3-2*k)},on=ease((u-6)/2.6),off=ease((u-27)/3.4),far=1.35*(on-off)+[.25,-.15,.35][i]-.55,go=on>0&&on<1||off>0&&off<1;
 const yaw=face+.05*Math.sin(t*.11+i*2),c=Math.cos(face),s=Math.sin(face);
 return [-40.94+c*far-s*side,.21+s*far+c*side,yaw,1.35*(on-off),go]
}
// sent to a call: one behind the other on the way, side by side in front of the crowd
function rideOut(i){
 const T=game.force[13],e=T.job&&game.open.find(e=>e.id===T.job);if(T.go){const d=Math.max(0,goneBy(T)-i*3.3),q=along(T.go.path,d),s=(i%2?.7:-.7);return [q[0]+Math.sin(q[3])*s,q[1]-Math.cos(q[3])*s,q[3],d,d>0&&d<T.go.len,q[2]]}
 if(e)return rideAt(e,i);if(T.at===T.home)return null;const p=points[T.at-7];if(!p)return null;const [a,b]=spotOf(p,(i-1)*2.5+.4,-4),f=floorAt(a,b,p.w);return [a,b,Math.atan2(Math.cos(p.d),Math.sin(p.d))+.05*Math.sin(clock*.2+i*2),0,false,Number.isFinite(f)?f:p.w]
}
// how far a point is from the nearest horse: below 1 it is inside one
function horseGap(a,b){let g=9;if(nowGame()||proof)for(let i=0;i<3;i++){const [p,q,t]=pathHorse(i,clock),u=a-p,w=b-q,c=Math.cos(t),s=Math.sin(t);g=Math.min(g,Math.hypot((u*c+w*s-.1)/1.95,(w*c-u*s)/.80))}return g}
function shiftHoof(x,y,z,k,t){
 if(!k)return [x,y,z+.018*Math.sin(t*2)];
 if(k<=4){
  let r=k>2,ph=t+[0,.5,0,.25,.75][k]*Math.PI*2,f=Math.max(0,Math.min(1,(1.114-z)/.94));
  let u=(ph/(Math.PI*2))%1,step=u<.61?.54-u/.61:Math.sin(((u-.61)/.39-.5)*Math.PI)*.5+.04;
  let up=u<.61?0:Math.sin((u-.61)/.39*Math.PI);
  return [x+step*.291*f+Math.sin(f*3.14)*up*(r?-.125:.131),y,z+.143*up*f+.018*(1-f)*Math.sin(t*2)]
 }
 if(k===5)x+=.108*(1.45-z)*Math.sin(t*.65),y+=.163*(1.45-z)*Math.sin(t*.72);
 if(k===6)z+=.055*Math.sin(t+1)*Math.max(0,(x-.99)*1.75);
 return [x,y,z+(k===7?.027:.018)*Math.sin(t*2)]
}
