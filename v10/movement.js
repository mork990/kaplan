function pathHorse(i,t){
 const r=1.26,u=t*.198+i*2.0944;
 return [-40.94+2.85*Math.cos(u),.21+1.86*Math.sin(u),Math.atan2(1.86*Math.cos(u),-2.95*Math.sin(u)),3.03*t+i*2.19]
}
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
