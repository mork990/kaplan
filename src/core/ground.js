 const tunnel=levels.flat().map(([x,y,u,v,z])=>[(y+v)/2,z]).sort((a,b)=>a[0]-b[0]);
 function interp(tab,y){let i=1;while(i<tab.length-1&&y>tab[i][0])i++;let a=tab[i-1],b=tab[i];return a[1]+(b[1]-a[1])*Math.min(1,Math.max(0,(y-a[0])/(b[0]-a[0])))}
 const spans=[[57,264],[-61,162],[14,210],[105,296]];
 function floorAt(px,py,ref){if(fixtures(px,py))return NaN;
 if(Math.abs(px+60.98)<6.28&&Math.abs(py+18.09+.023*(px+60.98))<1.47&&ref>-3)return NaN;
 const ii=Math.floor((px+260)*3),jj=Math.floor((345-py)*3);
 if(ii<0||ii>=2200||jj<0||jj>=2100)return NaN;
 const o=(jj*2200+ii)*4,street=pixels[o],ramp=pixels[o+1],lower=pixels[o+2];
 if((street===222||street===64)&&!(mode==='tour'&&night<=.3&&!proof))return NaN;      // a bench, a cabinet, a kiosk
 let level=NaN,delta=1.12;
 function consider(t){let d=Math.abs(t-ref);if(d<delta){level=t;delta=d}}
 if(street)consider(street<100?(-.42+(street>55?.155:0)):grade(px,py)+(street>160?.145:0));
 if(lower)consider(lower==3?grade(px,py)+interp(tunnel,py):-10.85);
 if(ramp){
 let [a,b]=spans[ramp-1],s=(ramp==1||ramp==4?-py:py);
 let h=-.42-10.43*Math.min(1,Math.max(0,(s-a)/(b-a)))+.052;
 if(street&&s>a+2&&Math.abs(h-ref)<.65&&!lower)level=h;
 else consider(h)
 }
 return level
 }
 const ground=(a,b)=>Number.isFinite(floorAt(a,b,z-1.675));
 function eyeLevel(a,b){let h=floorAt(a,b,z-1.675);if(!Number.isFinite(h)){let v=[0,-1,2,5,-5,-7,-11].map(r=>floorAt(a,b,r)).filter(Number.isFinite);if(!v.length)return z;h=v.sort((p,q)=>Math.abs(p-z+1.675)-Math.abs(q-z+1.675))[0]}return h+1.675}
