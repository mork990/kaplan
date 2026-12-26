in vec3 P,N;in vec2 uv;flat in float part,power;flat in vec3 foot;flat in vec2 way;in float ao;
uniform highp sampler2DArray carTex,carMask;uniform sampler2D leafTex;uniform highp sampler2DArray props;uniform float tick,skin,warmth;
out vec4 color;
float n3(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
 if(mirrorPass>.5&&P.z<meanZ+.022)discard;
 int id=int(part+.5);vec3 V=normalize(P-eye),n=normalize(N);if(id!=21&&dot(n,V)>.0)n=-n;vec3 g=n,alb,L,emit=vec3(0.);float rough=.6,spec=.04,k=mix(.10,1.,ao);bool win=false;vec3 c,d;probe(P,g,c,d);if(mirrorPass<.5&&id!=21)castProbe(P,g,c,d);
 if(id==21){
  // leaves: lit from the front and through
  vec4 t=texture(leafTex,uv);float far=clamp(length(fwidth(uv))*180.,0.,1.);if(t.a<mix(.45,.28,far))discard;
  alb=lin(t.rgb);alb=mix(vec3(dot(alb,vec3(.3,.59,.11))),alb,.60)*mix(vec3(1.02,.90,.70),vec3(.80,.84,.68),power)*(.85+.4*hash(floor(P.xy*.7)));vec3 f=fall(c,d,n),b=fall(c,d,-n);
  L=alb*(.72*f+.34*b*vec3(1.15,1.05,.55)+flashers(P,n,.7))*k;vec3 l=normalize(d+vec3(0.,0.,.02));L+=c*pow(max(dot(n,normalize(l-V)),0.),14.)*.045*length(d)*k;
 }else if(id==19){
  // palm trunk: rows of cut leaf bases
  vec2 q=vec2(uv.x*9.1429,uv.y*8.*1.15),e=vec2(q.x+q.y,q.x-q.y)*.5,i=floor(e),f=fract(e);float up=f.x-f.y,edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y)),r=n3(uv*vec2(70.,22.)),h=hash(mod(i,vec2(4.,997.)));
  float cut=smoothstep(.02,.16,edge+.05*(r-.5));alb=mix(vec3(.030,.024,.018),vec3(.150,.122,.094)*(.55+.75*h),cut)*(.45+.85*r)*(1.-.45*smoothstep(.1,.7,up));n=normalize(n+vec3(0.,0.,.55*up));L=alb*(fall(c,d,n)+flashers(P,n,.1))*k;
 }else if(id==20){
  float r=n3(uv*vec2(5.,1.6))*.6+n3(uv*vec2(17.,5.))*.4;alb=vec3(.125,.098,.074)*(.45+1.1*r);n=normalize(n+.5*(r-.5));L=alb*(fall(c,d,n)+flashers(P,n,.1))*k;
 }else{
  if(id==0){vec3 q=vec3(uv,skin);vec3 m=texture(carMask,q).rgb;if(m.b>.5)discard;vec3 t0=texture(carTex,q).rgb;alb=lin(t0);rough=m.r;float glow=m.g;win=m.r<.085&&glow<.02;float on=step(power,-32768.5);emit=alb*alb*glow*(power<0.?mix(.26,9.,on):6.*power+.05);
   if(power<0.){float e=-power-1.-32768.*on;vec3 paint=vec3(floor(e/1024.),floor(mod(e,1024.)/32.),mod(e,32.))/31.;paint*=paint;float w=smoothstep(.52,.72,min(t0.r,min(t0.g,t0.b)))*(1.-smoothstep(.02,.15,glow))*step(.10,m.r);alb=mix(alb,paint*alb/.83,w);}
   // a film of road dirt climbs from the sills
   float low=1.-smoothstep(.0,.95,P.z-texture(volH,(P.xy-BOX.xy)/BOX.z).r);float dirt=low*(.25+.75*n3(P.xz*3.+P.yy*2.))*step(.10,rough);alb=mix(alb,vec3(.060,.052,.044),dirt*.42);rough=mix(rough,.8,dirt*.6);alb*=.97+.06*n3(P.xz*1.7+P.y);}
  else if(id==1){alb=vec3(.011)*(.8+.5*n3(P.xz*30.));rough=.82;}
  else if(id==2){alb=vec3(.016,.0165,.018);rough=.55;}
  else if(id==3){alb=vec3(.50,.51,.53);rough=.12;spec=.6;}
  else if(id==4){alb=vec3(.006);rough=.9;}
  else if(id==5||id==6){float a=pow(max(0.,sin(tick*3.35+(id==6?2.1:0.))),6.);a*=.35+.65*step(.5,fract(tick*6.));alb=vec3(.012,.05,.28);rough=.10;emit=vec3(.045,.20,1.)*(.05+7.5*a);}
  else if(id==8){alb=vec3(.74,.75,.76);rough=.32;}
  else if(id==10){alb=vec3(.6);rough=.2;emit=(power<0.?.0:1.)*vec3(1.,.98,.92)*(9.+22.*pow(max(0.,dot(V,-g)),3.));}
  else if(id==11){alb=vec3(.010,.012,.014);rough=.05;spec=.06;}
  else if(id==12){alb=vec3(.50,.13,.018)*(.82+.3*n3(P.xy*2.+P.zz*3.))*(.8+.35*n3(P.xz*9.));rough=.5;}
  else if(id==13){float a=pow(max(0.,sin(tick*5.2+P.y)),8.);alb=vec3(.4,.03,.02);emit=vec3(1.,.09,.03)*(.2+60.*a);}
  else if(id==14){alb=vec3(.020,.045,.115);rough=.24;emit=vec3(.0006,.0008,.0012);}
  else if(id==15){alb=vec3(.02,.2,.05);emit=vec3(.05,1.,.25)*18.;}
  else if(id==16){alb=vec3(.5);emit=(power<0.?0.:power>0.&&power<=1.?power*.22:1.)*vec3(1.,.98,.94)*(70.+420.*pow(max(0.,dot(V,-g)),6.));}
  else if(id==17){alb=vec3(.035);rough=.5;}
  else if(id==18){float a=step(.93,fract(tick*1.1));alb=vec3(.6);emit=vec3(1.,1.,1.)*(.2+420.*a);}
  else if(id==22){      // LED wall: two pictures that change, on a grid of lights
   float w=fract(tick/16.),on=power<0.?1.:power;vec2 u=uv;float l=power<0.?10.:w<.5?8.:9.;vec2 bend=l==9.?vec2(.010*sin(u.y*9.+tick*2.1),.016*sin(u.x*11.-tick*2.7)):vec2(0.);vec3 t=lin(texture(props,vec3(clamp(vec2(1.-u.x,u.y)+bend,0.002,.998),l)).rgb);if(l==9.)t*=.80+.24*sin(u.x*11.-tick*2.7+u.y*3.);
   t*=smoothstep(0.,.03,min(fract(w*2.),1.-fract(w*2.)))+(power<0.?1.:0.);vec2 dot_=fract(u*vec2(752.,376.)),s=fwidth(u*vec2(752.,376.));float grid=smoothstep(.12,.30,dot_.x)*smoothstep(.12,.30,dot_.y)*1.55;t*=mix(grid,1.,clamp(max(s.x,s.y)*1.4-.3,0.,1.));vec2 pan=abs(fract(u*vec2(19.,9.4))-.5);t*=1.-.10*step(.492,max(pan.x,pan.y));
   alb=vec3(.012);rough=.5;emit=t*(power<0.?.30:.06+.80*on)*(.35+.65*max(0.,dot(V,-g)));}
  else if(id==27||id==28){float a=n3(P.xy*9.+tick*vec2(.5,.2))*n3(P.yz*13.-tick*.7),low=id==28?1.:1.-smoothstep(.0,.42,uv.x*0.+P.z-floor(P.z));alb=vec3(.022,.017,.013);rough=.95;emit=vec3(1.,.22,.03)*(id==28?2.2:3.4)*smoothstep(.12,.45,a);}
  else if(id==23){alb=vec3(.38,.385,.39);rough=.34;spec=.35;}
  else if(id==24){alb=vec3(.022,.060,.23);rough=.6;}
  else if(id==25||id==26){alb=vec3(.4);float on=max(0.,power);emit=(id==25?vec3(.92,.95,1.):vec3(.10,.32,1.))*on*(8.+150.*pow(max(0.,dot(V,-g)),5.));}
  else if(id==29){vec2 q=vec2(dot(P.xy,vec2(.31,.95)),P.z);float r=n3(vec2(q.x*3.+q.y*40.,dot(P.xy,vec2(.95,-.31))*46.+q.y*60.));alb=mix(vec3(.115,.062,.030),vec3(.215,.130,.070),r)*(.7+.5*n3(P.xy*1.3));rough=.42;}
  else if(id==30){float r=n3(P.xy*22.+P.zz*17.),q=n3(P.xy*3.1+P.zz*2.);alb=vec3(.245,.238,.222)*(.55+.45*r)*(.6+.6*q);rough=.8;}
  else if(id==31){float e=-power-1.;alb=e>=0.?vec3(floor(e/1024.),floor(mod(e,1024.)/32.),mod(e,32.))/31.:vec3(.5);alb*=alb;float q=n3(P.xy*2.3+P.zz*3.1),s_=n3(vec2(dot(P.xy,vec2(.8,.6))*24.,P.z*1.6));alb*=.72+.42*q;alb=mix(alb,vec3(.055,.048,.040),.30*smoothstep(.55,.85,s_)+.25*(1.-smoothstep(.0,.5,P.z-meanZ))*q);rough=.34+.25*q;}
  else if(id==32){float r=n3(P.xy*31.),q=n3(P.xy*9.+3.),l=hash(floor(P.xy*26.));alb=vec3(.050,.038,.027)*(.45+.9*r)*(.6+.7*q);alb=mix(alb,l>.985?vec3(.16,.145,.12):vec3(.085,.058,.024)*(.6+.8*fract(l*171.)),step(.86,l)*step(.35,q));n=normalize(n+vec3(r-.5,q-.5,0.)*.6);rough=.97;spec=0.;}
  else if(id==33){alb=vec3(.5);rough=.6;emit=vec3(1.,.70,.40)*1.15*(.65+.35*n3(P.yz*2.+P.xx));}
  else if(id==34){vec3 t=lin(texture(props,vec3(vec2(1.-uv.x,.5+(uv.y-.5)*.24),11.)).rgb);alb=vec3(.02);rough=.5;emit=t*.75;}
  else if(id==35||id==36){alb=lin(texture(props,vec3(uv,id==35?13.:14.)).rgb)*.80;rough=.30;}
  else {alb=vec3(.45,.02,.02);rough=.15;}
  if(id==11)win=true;
  if(win){      // glass: it returns more than paint does, and in the command van you see the lit cabin behind it
   spec=.075;if(id==0&&skin>10.5&&abs(g.z)<.5)emit+=busInside(P,V,g,c,P.z-foot.z,way,foot.xy)*.9*step(1.,P.z-foot.z)*max(power,.0);
   if(id==0&&skin<.5&&abs(g.z)<.5){float in_=max(-dot(V,g),.22);vec3 q=P+V*(1.25/in_);vec2 t=vec2(-g.y,g.x);float u=dot(q.xy,t),z=q.z-texture(volH,(P.xy-BOX.xy)/BOX.z).r,s=fract(u/.86),slot=hash(vec2(floor(u/.86),7.)),on=step(.12,s)*step(s,.12+.50*step(.25,slot))*smoothstep(1.50,1.51,z)*(1.-smoothstep(1.79,1.80,z)),fine=clamp(1.6-fwidth(z)*90.,0.,1.),row=mix(.22,step(.45,fract(z*36.))*step(.45,hash(vec2(floor(u*62.),floor(z*36.)))),fine),head=step(1.755,z);
    emit+=(vec3(.0085,.0095,.0115)*(.35+.65*smoothstep(.9,2.2,z))*(.6+.8*n3(vec2(u*3.1,z*2.3)))+on*(vec3(.008,.020,.038)+row*vec3(.05,.15,.18)+head*vec3(.02,.07,.13)))*smoothstep(2.35,2.1,z);}
  }
  L=alb*(fall(c,d,n)+flashers(P,n,.1))*k*(rough<.12&&id==0?.6:1.);
  // clear coat and glass: sky, the row of lamps, and the lit street low down
  vec3 rf=reflect(V,n);float F=spec+(1.-spec)*pow(1.-clamp(-dot(V,n),0.,1.),5.),az=atan(rf.x,rf.y),sharp=(1.-rough)*(1.-rough);vec3 env=nightSky(normalize(vec3(rf.xy,abs(rf.z))));
  float w=.045+.16*rough;env+=c*16.*exp(-pow((rf.z-.34)/w,2.))*smoothstep(.72-.4*rough,.99,.5+.5*sin(az*5.+floor(P.x*.02)));env+=c*3.*smoothstep(-.35,.0,rf.z)*(1.-smoothstep(.0,.20,rf.z));
  // houses across the street, as a dark broken skyline
  float sky=smoothstep(-.02,.02,rf.z-.16-.20*hash(vec2(floor(az*7.),3.)));env*=mix(.55,1.,sky);
  if(win){float b=exp(-pow((rf.z+.07)/.17,2.)),h=n3(vec2(az*11.+P.x*.4,3.)),w2=n3(vec2(az*31.,rf.z*9.));env+=c*(2.6*b*(.25+1.3*h*w2)+.55*(1.-smoothstep(-.30,-.05,rf.z)));}      // the street itself: people standing in the light, and the ground under them
  L+=env*F*sharp*mix(.35,1.,ao)*(id==0||id==8?1.25:1.);vec3 l=normalize(d+vec3(0.,0.,.02));float a=rough*rough,nh=max(dot(n,normalize(l-V)),0.),D=a*a/pow(nh*nh*(a*a-1.)+1.,2.);L+=c*length(d)*min(D*F*.9,6.)*max(dot(n,l),0.)*k;
  L+=emit;
 }
 L*=expo;float fog=1.-exp(-pow(distance(P,eye)*.00105,1.5));L=mix(L,vec3(.0125,.0092,.0078)*expo,fog);if(!(dot(L,vec3(1.))<1e6))L=vec3(0.);color=vec4(min(L,vec3(40.)),1.+warmth*(id==27||id==28?1.6:id==21||id==19||id==20?.05:id==0||id==2?.20:.03));
}
