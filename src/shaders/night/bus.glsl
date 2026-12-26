// What is seen through the window of a bus at night: lamps along the ceiling, rows of seats, poles, whoever sits and whoever stands.
// hb: height above the street; way: where the bus is heading
float disc_(vec2 q,vec2 r,float e){return 1.-smoothstep(1.-e/r.x,1.+e/r.x,length(q/r));}
// from the front or the back: the whole length of it, the driver in front, somebody standing half way
vec3 busAlong(vec3 V,vec3 g,vec3 c,float hb,float lat,vec2 way){
 vec2 sd=vec2(-way.y,way.x);float in_=max(-dot(V,g),.16),vl=dot(V.xy,sd),front_=step(0.,dot(g.xy,way));vec3 warm=vec3(1.,.95,.86);
 float kw=((vl>0.?1.17:-1.17)-lat)/(abs(vl)<1e-4?1e-4:vl),kz=V.z>0.?(2.66-hb)/max(V.z,1e-4):(hb-.72)/max(-V.z,1e-4),kf=10.6/in_,k=min(min(kw,kz),kf),w=k*in_,h=hb+V.z*k,u=lat+vl*k;vec3 I;
 if(k==kz)I=V.z>0.?warm*(.05+.75*exp(-pow((abs(u)-.62)/.07,2.))*step(.06,fract(w/2.6))):vec3(.030,.031,.033);
 else if(k==kw){float s=fract(w/1.42);I=h>1.52&&h<2.36&&s>.06?vec3(.010,.012,.017)+c*.08:h<1.5?mix(vec3(.02,.04,.085),vec3(.05,.055,.06),step(.8,s))*.8:vec3(.10,.10,.095)*(.5+smoothstep(1.2,2.5,h));}
 else I=vec3(.07,.08,.10)*(h>1.5?.35:1.);
 for(int i=0;i<4;i++){float dp=i==0?7.4:i==1?4.6:i==2?2.7:.95;if(dp>w)continue;float a=lat+vl*dp/in_,H=hb+V.z*dp/in_,e=max(fwidth(a),.004)+.004,seat=i==3?.52:i==1?-.18:i==0?.24:-.60;if(i==3&&front_<.5)continue;
  float hy=H-(i==3?1.74:i==2?1.80:2.02),hx=a-seat,drop=clamp((hy+.13)/.13,0.,1.),lit=i==3?.055:.16;
  float body=(1.-smoothstep(-e,e,abs(hx)-.20*(1.-.62*drop*drop)))*step(hy,-.05),head=disc_(vec2(hx,hy-.01),vec2(.082,.108),e);vec3 cloth=i==3?vec3(.06,.08,.13):i==1?vec3(.13,.05,.045):vec3(.10,.10,.095);
  I=mix(I,warm*cloth*lit,body);I=mix(I,warm*mix(vec3(.23,.14,.10),vec3(.02),step(.045,hy))*lit*1.4,head);
  if(i==1||i==0)I=mix(I,vec3(.34,.25,.035)*.32,(1.-smoothstep(.016,.016+e,abs(a-(i==1?.33:-.36))))*step(.7,H));}
 {float H=hb+V.z*.35/in_,a=lat+vl*.35/in_,wheel=abs(length(vec2(a-.52,(H-1.27)*2.1))-.21);if(front_>.5){I=mix(I,vec3(.008),step(H,1.20));I=mix(I,vec3(.012),1.-smoothstep(.014,.022,wheel));I+=vec3(.02,.10,.16)*step(H,1.19)*step(1.12,H)*step(abs(a-.52),.16);}}
 return I;
}
vec3 busInside(vec3 P,vec3 V,vec3 g,vec3 c,float hb,vec2 way,vec2 mid){
 vec2 sd=vec2(-way.y,way.x);if(abs(dot(g.xy,way))>.6)return busAlong(V,vec3(way*sign(dot(g.xy,way)),0.),c,hb,dot(P.xy-mid,sd),way);g=vec3(sd*sign(dot(g.xy,sd)),0.);      // the corners of the body are round, the room inside is not
 float in_=max(-dot(V,g),.16);vec2 t=vec2(-g.y,g.x);float fw=dot(t,way)<-.3?-1.:1.,up_=max(V.z,.0001),top=(2.66-hb)/up_*in_,far=min(2.35,V.z>0.?top:9.);
 vec3 q=P+V*(far/in_);float u=dot(q.xy,t)*fw,z=q.z-P.z+hb;vec3 warm=vec3(1.,.95,.86);
 vec3 I=V.z>0.&&top<2.35?warm*(.05+.62*(exp(-pow((top-.62)/.07,2.))+exp(-pow((top-1.78)/.07,2.))))*step(.06,fract(u/2.6))
  :mix(vec3(.050,.055,.060),vec3(.006,.007,.010)+c*.10,smoothstep(1.50,1.54,z)*smoothstep(2.40,2.36,z)*step(.05,fract(u/1.42)))*(.55+.45*smoothstep(.7,2.4,z));
 for(int i=0;i<3;i++){
  float dp=i==0?1.85:i==1?1.18:.50;if(dp>far)continue;vec3 s=P+V*(dp/in_);float a=dot(s.xy,t)*fw+float(i)*3.1,h=s.z-P.z+hb,e=max(fwidth(a),.004)+.006*dp,wide=i==1?1.31:.84,k=floor(a/wide),f=(fract(a/wide)-.5)*wide,r=hash(vec2(k,dp*7.)),lit=.10+.20*smoothstep(1.0,2.2,h);
  float man=step(i==1?.70:.44,r),hy=h-(i==1?2.03:1.80)-.06*fract(r*9.),hx=f-.02-.05*(fract(r*5.)-.5);
  vec3 cloth=mix(vec3(.05,.06,.095),mix(vec3(.15,.055,.05),mix(vec3(.10,.12,.10),vec3(.20,.20,.19),step(.6,fract(r*23.))),fract(r*7.)),step(.4,fract(r*13.))),skin_=mix(vec3(.27,.165,.115),vec3(.14,.085,.058),step(.6,fract(r*17.))),hair=fract(r*31.)>.82?vec3(.20,.15,.09):vec3(.022,.017,.014);
  if(i!=1){float b=(1.-smoothstep(.205-e,.205+e,abs(f+.10)))*smoothstep(1.68,1.66-e,h)*smoothstep(.5,.6,h);I=mix(I,warm*vec3(.022,.045,.085)*(.35+1.7*lit)*(.7+.3*smoothstep(-.2,.2,f)),b);}
  if(man>.5){
   float sh=i==1?.17:.19,drop=clamp((hy+.13)/.13,0.,1.),torso=(1.-smoothstep(-e,e,abs(hx+.02)-sh*(1.-.62*drop*drop)))*smoothstep(-.13+.09,-.13+.09-e*2.,hy-.0)*smoothstep(.6,.8,h);
   I=mix(I,warm*cloth*lit*(1.15+.8*clamp(hx*4.,-.6,.8)),torso);
   float neck=(1.-smoothstep(.045-e,.045+e,abs(hx)))*step(-.17,hy)*step(hy,0.);I=mix(I,warm*skin_*lit*.75,neck);
   float head=max(disc_(vec2(hx,hy-.01),vec2(.082,.108),e),disc_(vec2(hx-.074,hy+.004),vec2(.020,.026),e));
   float line=smoothstep(-.012,.022,hy-.022-.9*(hx-.03)-.012*sin(hx*90.))+step(hx,-.035)*step(-.055,hy);vec3 face=mix(skin_*(.85+.5*smoothstep(-.02,.07,hx)),hair,clamp(line,0.,1.));I=mix(I,warm*face*lit*1.5,head);
  }
  float pole=(1.-smoothstep(.013,.013+e,abs(fract(a/2.46)-.5)*2.46))*step(.5,float(i));I=mix(I,vec3(.34,.25,.035)*lit*2.4,pole);
 }
 return I;
}
