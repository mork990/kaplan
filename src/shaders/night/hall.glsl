// The hall of the railway station behind its glass: a floor that shines, strips of lamps, gates, and people passing at two depths
vec3 stationHall(vec3 P,vec3 V,vec3 g,float now){
 float in_=max(-dot(V,g),.10),lo=-.24,hi=max(4.5,floor(P.z/4.5+1.)*4.5);if(P.z>4.5)lo=4.5;vec2 t=vec2(-g.y,g.x);
 float up_=V.z>0.?(hi-P.z)/max(V.z,1e-4):(P.z-lo)/max(-V.z,1e-4),far=13./in_,k=min(up_,far);vec3 q=P+V*k;float u=dot(q.xy,t),w=k*in_,e=clamp(fwidth(u)*.7,.01,.6),fade=exp(-w*.05);vec3 warm=vec3(1.,.93,.82),I;
 float strip=smoothstep(.16+e,.10,abs(fract(w/3.2)-.5)*3.2)*smoothstep(.02,.06,fract(u/2.4));
 if(k<far)I=V.z>0.?warm*(.13+1.25*strip):warm*vec3(.17,.165,.155)*(1.+.9*exp(-pow((fract(w/3.2)-.5)*3.4,2.)))*(1.-.18*step(.97,fract(u/1.2)));
 else{float z=q.z-lo;float shop=step(.42,hash(vec2(floor(u/5.2),lo)));vec3 c=mix(vec3(.30,.29,.27),mix(vec3(.62,.50,.33),vec3(.34,.46,.60),step(.5,hash(vec2(floor(u/5.2),3.)))),shop*step(.5,z)*step(z,2.9));float board=smoothstep(3.0,3.05,z)*smoothstep(3.62,3.57,z)*smoothstep(.04,.1,fract(u/5.2))*smoothstep(.96,.9,fract(u/5.2));c=mix(c,mix(vec3(.02,.05,.10),vec3(.75,.80,.86),step(.62,hash(floor(vec2(u*7.,z*9.))))*.8),board);c*=1.-.5*smoothstep(.5,.0,abs(fract(u/5.2)-.5)-.44+.5);I=warm*c*.62;}
 for(int i=0;i<3;i++){float dp=i==0?8.5:i==1?5.:2.2;if(dp>w)continue;vec3 s=P+V*(dp/in_);float a=dot(s.xy,t)+float(i)*4.7+now*(i==1?.55:0.),h=s.z-lo,wide=i==0?1.7:i==1?2.9:4.1,c=floor(a/wide),r=hash(vec2(c,dp));if(r<.45||h>2.)continue;
  float x=(fract(a/wide)-.5)*wide+(r-.7)*1.2,ee=max(fwidth(a),.01),tall=1.52+.22*fract(r*9.),sh=1.-smoothstep(.0,ee*1.5,abs(x)-mix(.135,.215,smoothstep(.75,1.15,h))*smoothstep(tall,tall-.16,h)),head=1.-smoothstep(.09,.09+ee,length((vec2(x,h-tall-.09))*vec2(1.,.80)));
  vec3 cloth=mix(vec3(.05,.06,.09),mix(vec3(.24,.23,.21),vec3(.17,.07,.06),step(.6,fract(r*23.))),step(.5,fract(r*13.)));cloth=mix(vec3(.045,.05,.065),cloth,step(.92,h));I=mix(I,warm*cloth*.55,sh*step(h,tall));I=mix(I,warm*mix(vec3(.02),vec3(.25,.16,.11),step(h,tall+.10))*.6,head);}
 return I*mix(.55,1.,fade)*.34;
}
