in vec3 P,N,M;in vec2 uv;flat in float part,seed,kid;flat in vec4 top_,low_,hair_;in float ao;flat in float foot;
const vec3 WOOL[8]=vec3[8](vec3(.80),vec3(.05,.05,.06),vec3(.10,.14,.27),vec3(.42,.14,.15),vec3(.52,.44,.34),vec3(.18,.27,.26),vec3(.045,.05,.055),vec3(.24,.24,.26));
const vec3 CAPS[8]=vec3[8](vec3(.09,.11,.20),vec3(.10),vec3(.80,.80,.78),vec3(.42,.38,.28),vec3(.30,.33,.24),vec3(.12,.20,.42),vec3(.45,.46,.48),vec3(.46,.10,.11));
uniform highp sampler2DArray body,head,extra,nrm,props;flat in float layer;flat in vec2 mean;uniform float detail,tick,warmth,torch;
out vec4 color;
// body: photograph, alpha = cloth that may be dyed   nrm: folds in rg, upper garment in b   mean: how light the shirt and trousers are in the photograph
vec3 bumped(vec3 n,vec3 t){vec3 a=dFdx(P),b=dFdy(P);vec2 u=dFdx(uv),v=dFdy(uv);vec3 x=cross(b,n),y=cross(n,a),T=x*u.x+y*v.x,B=x*u.y+y*v.y;float k=1./sqrt(max(max(dot(T,T),dot(B,B)),1e-20));return normalize(T*k*t.x-B*k*t.y+n*t.z);}
float cell(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float grey(vec3 c){return dot(c,vec3(.25,.65,.1));}
void main(){
 int id=int(part+.5);
#ifndef SOLID
 if(mirrorPass>.5&&P.z<meanZ+.02)discard;
#endif
 vec3 V=normalize(P-eye),n=normalize(N);if(!gl_FrontFacing&&(id==3||id>=10))n=-n;if(id!=3&&id<10&&dot(n,V)>.25)n=-n;
 float film_=1.;vec3 alb,emit=vec3(0.),skin=mix(vec3(1.),vec3(.60,.49,.42),low_.w)*mix(vec3(1.05,.97,.93),vec3(.95,1.01,1.04),fract(seed*.4142));float rough=.7,spec=.04,soft=0.,shade_=mix(.26,1.,ao);
 if(id==0){
  vec3 s=texture(head,vec3(uv,layer)).rgb;if(kid>.5){vec3 b=textureLod(head,vec3(uv,layer),4.2).rgb;float m=smoothstep(.30,.42,grey(s))*smoothstep(.27,.36,grey(b));s=mix(s,mix(s,max(b,s),.72)*vec3(1.05,1.01,1.0),m);}alb=lin(s)*skin;float g=grey(s);rough=mix(.56,.50,smoothstep(.15,.45,g));soft=.35*smoothstep(.16,.42,g);
  // skin close up: pores, fine blotches of colour, shine only where it is oily
  float close_=detail*(1.-smoothstep(1.2,3.6,distance(P,eye)))*smoothstep(.16,.34,g)*(1.-kid),po=0.;if(close_>.01){po=cell(uv*820.)*.6+cell(uv*1750.+7.)*.4;float bl=cell(uv*64.+seed)*.6+cell(uv*150.)*.4;alb*=1.+close_*(.17*(po-.5)+.0);alb*=mix(vec3(1.),vec3(1.05,.955,.945),close_*(bl-.42)*1.5);rough+=close_*(.16*(po-.5)+.12*(bl-.5));}
  if(detail>.5){vec2 w=vec2(1./768.,0.);float a=grey(texture(head,vec3(uv+w,layer)).rgb)-grey(texture(head,vec3(uv-w,layer)).rgb),b=grey(texture(head,vec3(uv+w.yx,layer)).rgb)-grey(texture(head,vec3(uv-w.yx,layer)).rgb);n=bumped(n,normalize(vec3(-a*1.6,b*1.6,1.)));if(close_>.01){float e1=cell((uv+vec2(.0009,0.))*820.)*.6+cell((uv+vec2(.0009,0.))*1750.+7.)*.4,e2=cell((uv+vec2(0.,.0009))*820.)*.6+cell((uv+vec2(0.,.0009))*1750.+7.)*.4;n=bumped(n,normalize(vec3((e1-po)*.62*close_,(e2-po)*.62*close_,1.)));}}
 if(uv.x<.2&&uv.y>.68&&foot>-1e3){float tooth=smoothstep(.22,.42,grey(s));alb=mix(vec3(.42,.12,.10)*(.15+2.2*grey(s)),vec3(.62,.58,.50)*s.g*1.35,tooth);shade_=mix(.42,.75,max(tooth,ao));soft=.8;n=normalize(mix(n,-V,.6));rough=mix(.5,.28,tooth);}      // teeth and tongue, wet and in half light
 }else if(id==6){alb=lin(texture(head,vec3(uv,layer)).rgb)*.92;rough=.09;spec=.05;shade_=mix(.55,1.,ao);}
 else if(id==1||id==2){
  vec4 s=texture(body,vec3(uv,layer));s.a=clamp((s.a-.25)*1.334,0.,1.);vec3 q=lin(s.rgb),t=texture(nrm,vec3(uv,layer)).rgb;float up=smoothstep(.35,.65,t.b),g=grey(q)/max(mix(mean.y,mean.x,up),.004);vec3 dye=mix(lin(low_.rgb),lin(top_.rgb),up)*clamp(pow(g,.8),.12,2.)*.85;
  alb=mix(q*mix(skin,vec3(1.),s.a),dye,s.a*mix(step(.468,hair_.y)*.9,hair_.x,up));
  // a steward's vest: the sleeves stay as they are, two grey bands throw the light back
  if(id==1&&top_.g>.80&&top_.b<.17){float arm=smoothstep(.205,.225,abs(M.y));vec3 own=q*mix(skin,vec3(1.),s.a);float band=(1.-smoothstep(.020,.024,abs(M.z-1.13)))+(1.-smoothstep(.020,.024,abs(M.z-1.29)));alb=mix(mix(alb*.86,vec3(.62,.63,.62),clamp(band,0.,1.)*step(.4,s.a)),mix(own,own*0.+lin(vec3(.21,.23,.28))*clamp(pow(g,.8),.12,2.),s.a),arm);}
  // a word across the back, and a smaller one on the chest
  int word_=int(hair_.x*255.+.5)-241;if(word_>=0&&word_<8&&up>.5&&abs(M.y)<.17){bool back_=M.x<.0;vec2 z_=back_?vec2(.285,.142):vec2(.215,.107),w_=vec2((back_?-M.y:M.y)/z_.x+.5,((back_?1.395:1.335)-M.z)/z_.y);if(all(lessThan(abs(w_-.5),vec2(.5)))){float ink=texture(props,vec3((w_+vec2(word_%2,word_/2))*vec2(.5,.25),12.)).r;alb=mix(alb,dot(top_.rgb,vec3(.33))>.55?vec3(.012,.018,.045):vec3(.66,.67,.66)*clamp(.45+.6*pow(g,.8),.3,1.1),ink*.94);}}
  bool shoe=id==2&&P.z-foot<.14;soft=shoe?0.:.32*(1.-s.a);rough=mix(shoe?.36:.5,.84,s.a);
  if(detail>.5){vec2 e=(t.rg*2.-1.)*1.15;n=bumped(n,normalize(vec3(e.x,e.y,1.)));}
 }else if(id==3){vec4 s=texture(extra,vec3(uv,layer));
#ifndef SOLID
  if(s.a<.40)discard;
#endif
  alb=lin(s.rgb);rough=.5;soft=s.a<.985?.25:0.;}
 else if(id==4){vec2 w=M.xy*900.;alb=lin(WOOL[int(hair_.z*8.4)])*(.8+.25*sin(w.x)*sin(w.y)*detail);float r=length(M.xy-vec2(-.03,0.));alb*=1.-.35*step(.5,fract(hair_.z*37.))*step(.060,r)*step(r,.068);rough=.88;}
 else if(id==5){int k=int((mod(hair_.y*255.+.5,120.)-10.)/12.);alb=lin(CAPS[clamp(k,0,7)]);vec3 t=texture(nrm,vec3(M.yz*6.,layer)).rgb;alb*=.82+.36*t.r;rough=.86;float az=atan(M.y,M.x+.02)*.9549;alb*=1.-.35*smoothstep(.035,.0,abs(fract(az+.5)-.5))*detail;}
 else if(id==10){alb=lin(texture(props,vec3(uv,0.)).rgb)*(.56+.10*sin(seed*7.))*(.93+.07*sin(uv.x*900.)*sin(uv.y*700.)*detail);soft=.9;rough=.8;shade_=1.;}

#ifndef SOLID
 else if(id==16){      // a shield of clear plastic: a dark rim, the word on a band, scratches that catch the light
  vec2 q=abs(uv-.5)*vec2(.54,1.),cr=max(q-vec2(.27-.045,.5-.045),0.);float rd=length(cr)-.045;if(rd>0.)discard;float rim=smoothstep(-.016,-.012,rd),band=step(abs(uv.y-.27),.075)*step(abs(uv.x-.5),.42);vec2 t_=vec2(uv.x-.5,uv.y-.27)*vec2(.54/.38,1./.19)+.5;float ink=band*texture(props,vec3((clamp(t_,0.,1.)+vec2(1.,3.))*vec2(.5,.25),12.)).r,scr=smoothstep(.80,.97,cell(vec2(uv.x*46.+uv.y*70.,uv.y*9.-uv.x*21.+seed)))*.16;
  alb=mix(mix(vec3(.10,.105,.11),vec3(.03,.05,.13),band),vec3(.74),ink);alb=mix(alb,vec3(.02),rim);rough=.13;spec=.05;shade_=1.;film_=max(max(rim,band*.86),.10+scr+.42*pow(1.-abs(dot(V,n)),3.));}
#endif
 else if(id==17){      // the cloth of an umbrella: most of them black, a few in colour, seams along the ribs, wet and tight
  float k=fract(seed*.7548);vec3 c=k<.52?vec3(.012,.013,.016):k<.68?vec3(.015,.025,.07):k<.78?vec3(.14,.018,.022):k<.87?vec3(.05,.055,.06):k<.94?vec3(.02,.09,.08):vec3(.30,.27,.22);float rib=abs(fract(uv.x*8.)-.5);alb=c*(.62+.48*smoothstep(.0,.05,.5-rib))*(1.+.25*sin(uv.x*50.26))*(.9+.2*cell(uv*vec2(60.,14.)));rough=.34;spec=.045;soft=.45;shade_=gl_FrontFacing?1.:.5;}
 else if(id==14||id==15){alb=vec3(.36,.035,.02);rough=.42;shade_=1.;}
 else if(id==11){alb=vec3(.42);rough=.35;shade_=1.;}
 else if(id==12){bool both=fract(seed*.3719)<.62;vec2 bu=gl_FrontFacing?uv:vec2(1.-uv.x,uv.y);float wav=.93+.10*sin(uv.x*7.+seed)*sin(uv.y*5.+seed*2.);alb=gl_FrontFacing||both?lin(texture(props,vec3(bu,1.+floor(mod(seed,6.)))).rgb)*.62:fract(seed*.217)<.5?vec3(.23,.155,.085)*(.9+.2*step(.5,fract(uv.x*38.))):vec3(.44,.43,.41);alb*=wav;soft=.2;shade_=1.;}
 else{alb=vec3(.02);shade_=1.;rough=.2;
  if(uv.x>1.5)emit=lin(texture(props,vec3(uv-2.,7.)).rgb)*.30;
  else if(uv.x<-2.5){alb=vec3(.20,.20,.21);rough=.3;spec=.4;}
  else if(uv.x<-.5){      // the back: a cover in some colour, the lenses on their island, and the flash
   vec2 q=vec2(uv.x+2.,uv.y);float k=fract(seed*.6180);vec3 cover=k<.42?vec3(.018,.019,.022):k<.56?vec3(.045,.060,.095):k<.68?vec3(.36,.35,.33):k<.78?vec3(.30,.13,.15):k<.88?vec3(.10,.16,.13):vec3(.22,.20,.27);alb=cover;rough=k<.42?.16:.42;
   vec2 m=(q-vec2(.27,.845))*vec2(.074,.156);vec2 bx=abs(m)-vec2(.0135,.0155);float isle=1.-smoothstep(.0,.0012,max(bx.x,bx.y));alb=mix(alb,cover*.55+.01,isle);
   for(int i=0;i<3;i++){vec2 c_=i==0?vec2(-.0055,.0070):i==1?vec2(-.0055,-.0070):vec2(.0065,.0);float d_=length(m-c_);float ring=smoothstep(.0062,.0056,d_),eye_=smoothstep(.0046,.0040,d_);alb=mix(alb,vec3(.17),ring);alb=mix(alb,vec3(.004,.006,.012),eye_);if(eye_>.5)rough=.07;}
   float led=length(m-vec2(.0075,.0100)),on=torch*step(.30,fract(seed*.7549));alb=mix(alb,vec3(.7,.66,.5),smoothstep(.0021,.0016,led));
   // the lamp of a phone is small and very bright, brightest to whoever stands in front of it
   if(on>.0){float ahead=pow(clamp(-dot(V,n),0.,1.),2.);emit=vec3(1.,.97,.92)*on*(260.*smoothstep(.0050,.0015,led)*ahead+7.*exp(-led*led/.00016)*ahead);}
  }}
 vec3 c,d;probe(P,n,c,d);vec3 all_=c;if(mirrorPass<.5&&id!=10)castProbe(P,normalize(N)*(gl_FrontFacing?1.:-1.),c,d);
 // people around take light away from low down
 float open=mix(.60,1.,smoothstep(.0,1.55,P.z-foot));c*=mix(1.,open,.75);
 vec3 E=fall(c,d,n);if(soft>0.)E=mix(E,fall(c,d*.62,n)*vec3(1.05,.985,.955)+.12*fall(c,d,-n)*vec3(1.,.55,.42),soft);
 E+=all_*vec3(1.04,.98,.92)*(.15+.11*(.5-.5*n.z))*open;      // light sent back up by the street
 E+=flashers(P,n,.25);
 vec3 L=alb*E*shade_+emit;
 vec3 l=normalize(d+vec3(0.,0.,.02)),h=normalize(l-V);float nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),a=rough*rough,D=a*a/pow(nh*nh*(a*a-1.)+1.,2.);
 float F=spec+(1.-spec)*pow(1.-max(dot(h,l),0.),5.),strand=1.;
 // hair: the light runs along the strands in broken streaks, not in one patch as on plastic
 if((id==0||id==3)&&soft<.12){float k=grey(alb);strand=.10+1.7*smoothstep(.0,.055,k)*smoothstep(.35,.75,fract(sin(dot(floor(uv*vec2(620.,90.)),vec2(12.9898,78.233)))*43758.5)*.45+.75*k*9.);strand=min(strand,1.)*.55;}
 L+=c*length(d)*12.566*min(D*F*.08,2.)*nl*shade_*strand*(id==0&&soft>.1?.62*mix(.35,1.,smoothstep(-.07,.0,M.z-1.52)):1.);      // the neck does not shine
 float rim=pow(1.-clamp(-dot(V,n),0.,1.),4.);L+=rim*(1.-rough*.8)*(c*.22*(.5+.5*n.z)+flashers(P,-V,.5)*.3)*shade_*(id==6?0.:1.);
 if(id==15)L=vec3(5.2,1.1,.55);
 if(id==6){vec3 r=reflect(V,n);L+=c*4.*smoothstep(.94,.99,dot(r,l));}
 float dist=distance(P,eye),fog=1.-exp(-pow(dist*.00105,1.5));
 if(!(dot(L,vec3(1.))<1e6))L=vec3(0.);color=vec4(min(mix(L*expo,vec3(.0125,.0092,.0078)*expo,fog),vec3(40.)),1.+warmth*(id==0?1.:id==3||id==6?.55:id>9?.03:.62)*(.72+.28*max(0.,-dot(V,n))));
#ifndef SOLID
 if(id==16){film_=clamp(film_+.5*dot(L,vec3(.33))*expo*step(film_,.8),0.,1.);if(detail>1.5)color.a=film_;else if(film_<fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))))discard;}
#endif
}
