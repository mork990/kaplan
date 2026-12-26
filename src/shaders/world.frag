in vec3 materialPos;in vec3 P,N,C;in vec2 U;flat in float T;uniform highp sampler2DArray atlas;uniform highp sampler2DShadow shadow;uniform vec2 feet[6];uniform float tick;uniform sampler2D faces;uniform sampler2D occ;uniform sampler2D reflected;uniform highp sampler2DShadow movingDepth;out vec4 color;
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){
 if(mirrorPass>.5&&(P.z<meanZ+.022||T==1.||T==2.||(abs(N.z)>.96&&P.z<meanZ+.33)))discard;
 vec3 V=normalize(P-eye),n=normalize(N);if(dot(n,V)>0.)n=-n;
 vec4 sample0=(T<48.||T>=53.)?texture(atlas,vec3(U,T)):vec4(1.);
 if(T==19.&&sample0.a<.43)discard;
 vec3 albedo=sample0.rgb*C;
 bool roadPaint=T==0.&&abs(n.z)>.975&&distance(C,vec3(.9333,.9137,.851))<.009;
 bool road=T==1.||roadPaint;
 float streetNoise=0.;
 if(road){
  streetNoise=texture(atlas,vec3(P.xy*.31+.83,1.)).r;
 }
 vec3 surfaceNormal=n;
 vec2 grit=vec2(0.);
 if((road||T==2.)&&mirrorPass<.5){
  vec2 uv=road?P.xy*.234:U;
  grit=texture(atlas,vec3(uv,road?39.:40.)).rg*2.-1.;
  if(road)grit+=.46*(texture(atlas,vec3(P.xy*1.13,44.)).rg*2.-1.);
  n=normalize(n+vec3(grit*(road?.38:.52),0.));
 }
 if(T>=66.){
   vec2 local=U/16.;
   float blink=smoothstep(.97,.994,cos(tick*1.49+T*101.38))*(1.-smoothstep(.017,.042,abs(local.y-.418)));
   local.y+=.047*blink*(1.-smoothstep(.046,.087,abs(abs(local.x-.512)-.11)));
   vec2 origin=vec2(mod(T-66.,4.),floor((T-66.)*.25));
   vec3 skin=texture(faces,(origin+clamp(local,vec2(.035),vec2(.963)))*.25).rgb;
   float limit=(1.-smoothstep(.218,.268,abs(local.x-.517)))*(1.-smoothstep(.792,.861,local.y))*smoothstep(.115,.217,local.y);
   albedo=mix(C,skin,limit);
 }
 vec3 q=project(P+surfaceNormal*.095)*.5+.5;
 q.z-=.00014;
 float lit=texture(shadow,q);
 if(distance(P,eye)<78.&&lit>.015&&lit<.985){
  vec3 a=vec3(.000274,.000113,0.);
  lit=(lit+texture(shadow,q+a)+texture(shadow,q-a)+texture(shadow,q+a.yxz)+texture(shadow,q-a.yxz))*.2;
 }
 if(max(abs(q.x-.5),abs(q.y-.5))>.497)lit=1.;
 vec2 shadowUv=(P.xy+P.z*vec2(1.106858,-.644338)-eye.xy)/118.+.5;
 if(mirrorPass<.5&&P.z<9.&&max(abs(shadowUv.x-.5),abs(shadowUv.y-.5))<.498){
  float test=texture(movingDepth,vec3(shadowUv,.5-P.z*.01-.00165));
  lit*=.15+.85*test;
 }
 float sun=lit*max(dot(light,n),0.);
 float distanceToEye=distance(P,eye);
 vec3 ambient=vec3(.516,.604,.719)*(.89+.178*n.z);
 vec3 shade=mix(ambient,vec3(.257,.322,.49),night)+sun*mix(vec3(1.009,.803,.599),vec3(.243,.111,.056),night);
 vec3 dirt=texture(occ,P.xy*vec2(.001953125,-.001953125)+.5).rgb;
 dirt*=1.-smoothstep(236.,255.,max(abs(P.x),abs(P.y)));
 if(P.z< -4.)dirt=vec3(0.);
 if(T==1.||T==2.){
  float gravel=texture(atlas,vec3(U.yx*.247+.12,1.)).r;
  if(T==1.){
   float wobble=.055*sin(P.y*1.27+P.x*.76)+.13*sin(.22*P.y-.41*P.x);
   vec2 st=U+vec2(wobble,.09*cos(.8*P.y));
   albedo=mix(texture(atlas,vec3(st,1.)).rgb,texture(atlas,vec3(U.yx*1.34,1.)).rgb,.34+.22*sin(.29*P.x+.2*P.y));
   albedo*=vec3(.79,.796,.803)*(.77+gravel*.62);
   float fine=texture(atlas,vec3(P.xy*.54,43.)).r;
   float patchy=texture(atlas,vec3(P.xy*.042,41.)).g;
   albedo*=.41+2.17*fine+.52*patchy;
   float wear=.5+.5*cos(1.89*(abs(P.x)>.43*abs(P.y)?P.y:P.x-.36*P.y));
   albedo*=.953+.047*wear;
   albedo*=1.-dirt.b*.56;
  }else albedo*=vec3(1.48,1.505,1.54)*(.81+.39*gravel);
  albedo*=1.-.49*dirt.r-.21*dirt.g;
 }
 if((T==0.||T==33.)&&abs(n.z)<.94){
 vec2 tc=vec2(P.x+P.y,P.z)*.135;
 float stone=texture(atlas,vec3(tc,41.)).r;
 albedo*=.73+.55*stone;
 }
 if(T==0.&&abs(n.z)>.94&&min(C.r,min(C.g,C.b))>.75&&P.z<9.)albedo*=.71+.65*texture(atlas,vec3(P.xy*.33,1.)).r;
 if(roadPaint){
   vec2 st=P.xy;
   float flecks=texture(atlas,vec3(st*1.43,1.)).r;
   float variation=texture(atlas,vec3(st*.106,41.)).r;
   float chips=smoothstep(.232,.372,.52*flecks+.27*streetNoise+.21*variation);
   albedo=mix(vec3(.238,.241,.244),C*vec3(1.,1.014,1.051)*(.68+.57*flecks+.09*variation),chips);
   albedo*=.81+.19*smoothstep(.09,.6,abs(sin(P.y*1.83+sin(P.x*.23)*.4)));
   albedo*=1.-dirt.r*.47;
 }
 if(T==1.){
  float terrain=texture(atlas,vec3(P.xy*.071,1.)).g;
  float tracks=abs(sin(P.y*1.79+.146*sin(P.x*.34)));
  float blend=(1.-smoothstep(-38.,-16.,P.x))*.18;
  albedo*=vec3(.935,.951,.99)*(.77+.54*terrain+blend*(tracks-.57));
 }
 vec3 col=albedo*shade;
 if(wet>.5&&mirrorPass<.5&&(road||T==2.)&&surfaceNormal.z>.78){
  vec2 st=gl_FragCoord.xy/screen;
  vec2 lateral=vec2(P.x*.061+.026*P.y,P.y*.057);
  float h1=texture(atlas,vec3(lateral,1.)).r;
  float h2=texture(atlas,vec3(P.xy*.23,41.)).g;
  float h3=texture(atlas,vec3(P.xy*.26,1.)).g;
  float water=smoothstep(.355,.467,h1*.58+h2*.26+h3*.16);
  float nearField=1.-smoothstep(35.,96.,distanceToEye);
  water*=.6+.4*nearField;
  float f=clamp(1.-abs(dot(V,surfaceNormal)),0.,1.);
  float refl=(roadPaint?.31:(road?.96:.46))*(.126+.58*f*f*f+.29*f)*(.39+.61*water);
  float distBlur=.003+.009*(1.-water);
  st+=vec2(grit.x*.016,grit.y*.05)*(.99-.65*water);
  vec3 mirror=texture(reflected,st).rgb*.4;
  mirror+=.15*(texture(reflected,st+vec2(0.,distBlur)).rgb+texture(reflected,st-vec2(0.,distBlur)).rgb+texture(reflected,st+vec2(distBlur*.46,0.)).rgb+texture(reflected,st-vec2(distBlur*.46,0.)).rgb);
  col=mix(col*(roadPaint?.978-.037*water:.73-.21*water),mirror*vec3(.94,.97,1.),refl);
  if(road)col*=.84+.21*streetNoise+.14*water;
  col+=vec3(1.,.78,.48)*lit*pow(max(dot(n,normalize(light-V)),0.),63.)*.43*(.29+.64*water);
 }
 
 if(T==0.){
  float h=pow(1.-clamp(abs(dot(n,V)),0.,1.),4.);
  float glint=pow(max(0.,dot(normalize(light-V),n)),38.);
  col+=vec3(.108,.098,.077)*glint*lit;
  if(distance(C,vec3(.133,.22,.271))<.025||distance(C,vec3(.403,.518,.58))<.024||distance(C,vec3(.122,.216,.278))<.022){
   vec3 r=reflect(V,n);r.z=max(.04,r.z);
   col=mix(col,skyLayer(normalize(r))*vec3(.55,.66,.71),.29+.51*h);
  }
 }
 if(T==33.||T==6.||T==3.){
  vec2 grain=vec2(P.x+P.y,P.z)*.22;
  col*=.85+.37*texture(atlas,vec3(grain,1.)).r;
 }
 if(T==1.&&P.z< -8.){
  float wear=.5+.5*cos(3.0*(P.x-.076*P.y));
  col*=.94+.075*wear;
 }
 if(T==0.&&distance(C,vec3(.2745,.416,.427))<.018&&P.z< -12.){
  vec3 r=reflect(V,n);
  r.z+=.16*texture(atlas,vec3(P.xy*vec2(.3,.7),1.)).r;
  col=mix(col,skyLayer(r),.24+.32*pow(1.-abs(dot(V,n)),3.));
 }
 if(T==4.||T==5.||T==13.||T==16.||T==38.){
  vec3 r=reflect(V,n);
  float f=pow(clamp(1.-abs(dot(n,V)),0.,1.),3.);
  float glass=1.-smoothstep(.36,.737,albedo.r);
  float id=hash(floor(U*8.)+floor(P.z*.006));
  r.z=abs(r.z)*.69+.023*id;
  vec3 sky=skyLayer(normalize(r));
  float level=clamp((P.z+2.)/165.,0.,1.);
  float lo=smoothstep(.003,.18,r.z);
  vec3 mirror=sky*mix(vec3(.42,.48,.56),vec3(.79,.83,.94),lo)*(.8+.26*id);
  float veil=.89+.09*id+.05*sin(P.z*.09+P.x*.043);
  vec3 windows=mix(albedo*shade,mirror,.34+.21*level+f*.24)*veil;
  if(T==4.||T==38.){
   windows*=mix(vec3(.69,.75,.81),vec3(1.04,1.05,1.),smoothstep(.02,.67,level));
   if(r.z<.33)windows*=.88+.1*id;
  }
  if(T==4.){
   col*=vec3(.943,.934,.913)*(.79+level*.13);
   windows*=vec3(.89,.92,1.)*(.90+.12*lit);
  }
  if(T==4.||T==38.||T==5.){
    vec2 pane=floor(U*8.);
    float office=hash(pane+floor(P.xy*.001)*19.);
    float band=hash(vec2(pane.y,31.));
    float closed=step(.765,office);
    float edge=abs(fract(U.y*8.)-.5);
    float blind=smoothstep(.2,.39,edge)*closed;
    vec3 glint=skyLayer(normalize(vec3(r.xy,r.z*1.37+.016*(office-.5))));
    float skyline=smoothstep(.034,.35,r.z+.032*cos(atan(r.x,r.y)*32.));
    vec3 tint=mix(vec3(.227,.295,.35),vec3(.581,.714,.823),skyline);
    vec3 refl=glint*tint*(.7+.156*band+.15*office+.24*f);
    if(T==4.){
     windows=mix(windows,refl,.45);
     windows+=vec3(.103,.086,.071)*(blind+.25*closed);
     col*=vec3(1.065,1.082,1.095)*(.946+.054*lit);
    }else windows=mix(windows,refl,.33);
    windows+=vec3(.85,.68,.42)*pow(max(0.,dot(r,light)),190.)*(1.-night);
  }
  col=mix(col,windows,glass);
  if(id>.821&&T!=16.)col+=night*glass*vec3(.987,.697,.413)*(.244+.247*id);
 if(T==16.)col+=vec3(.37,.26,.146)*night*glass*(.125+.5*smoothstep(1.,5.,P.z))*(.6+id*.3);
 }
 if(T==48.||T==49.||T==50.){
   vec3 reflection=reflect(V,n);
   float angle=pow(clamp(1.-abs(dot(n,V)),0.,1.),3.);
   float u=atan(reflection.x,reflection.y);
   float line=.066+.081*sin(13.*u)+.127*hash(vec2(floor(u*11.),1.));
   vec3 environment=skyLayer(normalize(vec3(reflection.xy,max(.04,reflection.z))));
   vec2 cell=fract(vec2(19.*u+sin(u*7.)*.26,reflection.z*11.));
   float facade=step(.19,cell.x)*step(.27,cell.y);
   vec3 urban=mix(vec3(.259,.276,.281),vec3(.162,.181,.2),facade);
   urban*=1.-night*.68;
   environment=mix(urban,environment,smoothstep(line-.012,line+.012,reflection.z));
   environment=mix(environment,vec3(.089,.091,.102)*(1.-.52*night),smoothstep(.0,.22,-reflection.z));
   float hi=pow(max(dot(reflection,light),0.),T==48.?272.:94.);
   if(T==48.){
    col=mix(albedo*(.32+.44*lit),environment*vec3(.64,.814,.85),.49+.41*angle);
    float curtain=.18+.12*sin(P.x*4.);
    col+=vec3(.22,.164,.098)*night*(.64+curtain)*smoothstep(1.35,3.32,P.z);
   }else col=mix(col,environment,(T==49.?.089:.148)+.29*angle);
   col+=vec3(.83,.69,.52)*hi*(1.-night)*lit;
 }
 if(T==51.)col=albedo*vec3(1.49,1.31,1.18)*(1.+night*.34);
 if(T==48.&&P.x>-55.1){vec3 reflection=reflect(V,n);
   float band=smoothstep(.08,.58,reflection.z+.144);
   col+=vec3(.145,.201,.246)*band*(1.-night*.71);
   col*=.78+.21*smoothstep(2.04,4.12,P.z);
   col+=vec3(.036,.058,.069)*smoothstep(2.4,3.1,P.z);
 }
 if(T==52.||T>=66.){
  if(T==52.&&distanceToEye<19.){
    vec2 uv=materialPos.yz+materialPos.x*vec2(.78,-.37);
    float grain=texture(atlas,vec3(uv*2.87,41.)).g;
    float fine=texture(atlas,vec3(uv*1.36,1.)).g;
    float detailFade=1.-smoothstep(4.,18.,distanceToEye);
    albedo*=mix(1.,.64+.41*grain+.56*fine,detailFade);
    float shadeOccl=exp(-abs(materialPos.z-1.418)*27.);
    albedo*=1.-.28*shadeOccl;
    albedo*=.69+.31*smoothstep(.01,.32,materialPos.z);
  }
  float rim=pow(1.-clamp(abs(dot(n,V)),0.,1.),3.);
  float pores=texture(atlas,vec3((P.xy+P.zz*.6)*.94,1.)).r;
  col=albedo*(shade*.88+vec3(.119,.096,.074)*(1.-night))*(.954+.125*pores);
  col+=vec3(.136,.126,.114)*rim*(.32+.68*lit)*(1.-night*.67);
 }
 if((road||T==2.)&&distanceToEye<32.){
   vec2 gap=max(abs(P.xy-vec2(-60.98,-18.09))-vec2(5.86,1.165),vec2(0.));
   col*=1.-.79*exp(-dot(gap,gap)*2.3);
   float shadeFeet=0.;
   for(int j=0;j<6;j++){
     vec2 d=P.xy-feet[j];
     shadeFeet=max(shadeFeet,max(0.,1.-dot(d,d)*3.8));
   }
   col*=1.-.46*shadeFeet*shadeFeet;
 }
 if(T==18.)col=C*(.45+1.05*texture(atlas,vec3((P.xy+P.zz*.68)*.31,18.)).r)*(.59+.31*lit)*(1.-.51*night);
 if(T==19.){
  float leaf=.66+.27*lit+.146*sin(P.x+P.z*1.4)+.075*cos(P.y*3.);
  col=sample0.rgb*vec3(1.06,.951,.98)*leaf*(1.-.55*night);
 }
   if(T==52.||T>=66.){
   if(T>=66.)col*=vec3(.95,.9,.89);
   float edge=pow(1.-clamp(abs(dot(V,n)),0.,1.),3.);
   float fill=.46+.54*max(0.,dot(n,normalize(vec3(-.36,-.45,.72))));
   vec3 bounce=mix(vec3(.09,.12,.135),vec3(.58,.414,.276),fill);
   col+=albedo*bounce*night;
   col+=edge*vec3(.068,.113,.16)*night;
 }
 if(night>.12&&P.z<11.&&distanceToEye<127.){
  bool area=road||T==2.;
  vec2 grid=vec2(26.,27.);
  vec2 offset=mod(P.xy+vec2(3.,8.),grid)-.5*grid;
  vec3 L=vec3(-offset,9.-.6*P.z);
  vec3 fCol=mix(vec3(.99,.686,.383),vec3(.625,.77,1.),step(.45,hash(floor((P.xy+vec2(3.,8.))/grid))));
  float warmth=night*exp(-dot(offset,offset)*.016);
  float shine=max(0.,dot(n,normalize(normalize(L)-V)));
  col+=fCol*albedo*warmth*max(0.,dot(n,normalize(L)))*.69;
  if(area||T==49.||T==50.)col+=warmth*fCol*(area?.13:.39)*pow(shine,area?11.:32.);
  if(area){
    vec2 u=vec2(P.x+48.6,P.y-2.47);
    vec2 v=vec2(P.x+39.8,P.y-6.);
    float hit=pow(max(0.,sin(tick*3.35)),6.);
    col+=(.12+hit)*vec3(.024,.27,1.)*exp(-dot(u,u)*.091)*(.59+grit.x);
    col+=(.13+hit)*vec3(1.,.064,.018)*exp(-dot(v,v)*.142)*(.42+grit.x);
  }
 }
 if((T==4.||T==5.||T==38.)&&P.z>2.){
   vec2 cell=fract(U*8.);
   vec2 pane=floor(U*8.);
   float select=hash(pane+17.);
   float floorLine=smoothstep(.0,.059,min(cell.y,1.-cell.y));
   float post=smoothstep(.0,.032,min(cell.x,1.-cell.x));
   col*=.68+.32*post*floorLine;
   if(select>.61){
     vec3 lightCol=mix(vec3(1.,.65,.36),vec3(.75,.845,1.),smoothstep(.8,.95,select));
     col+=lightCol*night*(.03+.27*smoothstep(.58,.71,cell.y)*smoothstep(.07,.19,cell.x))*floorLine*post;
   }
 }

 if(T>=53.&&T<=60.)col=albedo*(.82+.21*lit);
 if(T==61.||T==65.)col=albedo*(.96+.11*lit);
 if(T==62.||T==63.)col=albedo*vec3(1.08,1.23,1.38)*(.977+.023*sin(480.*U.y+tick*3.));
 if(T==64.)col=C*(1.4+1.3*pow(max(0.,sin(tick*3.35)),7.));
 if(P.x< -26.&&P.x> -68.&&P.y> -11.&&P.y<16.&&P.z<10.&&(T<61.||T>=66.)){
   vec3 center=vec3(-56.,5.,1.81);
   vec3 lamp=vec3(-56.,5.,4.56)-P;
   vec2 q=(P.xy-center.xy)*vec2(.26,.43);
   float shelter=1.-smoothstep(.7,1.5,max(abs(q.x),abs(q.y)));
   float floorlight=(.25+.75*max(dot(n,normalize(lamp)),0.))*shelter;
   if(P.z<4.5)col+=albedo*vec3(.39,.46,.54)*floorlight;
   if(P.z<4.5&&(T==52.||T>=66.))col+=albedo*vec3(.13,.148,.175)*shelter;
   if(T==1.||T==2.){
    vec2 a=max(abs(P.xy-vec2(-56.15,8.55))-vec2(2.97,.96),vec2(0.));
    vec2 b=max(abs(P.xy-vec2(-46.8,2.2))-vec2(2.32,.89),vec2(0.));
    vec2 c=max(abs(P.xy-vec2(-37.,6.))-vec2(2.7,.96),vec2(0.));
    col*=1.-.81*exp(-min(dot(c,c),min(dot(a,a),dot(b,b)))*2.4);
   }
   
    vec2 q10=P.xy-vec2(-32.5,-3.83);
    float flash=pow(max(0.,sin(tick*3.35)),6.);
    if(road||T==2.){
      vec2 edge10=max(abs(q10)-vec2(3.68,1.07),vec2(0.));
      col*=1.-.79*exp(-dot(edge10,edge10)*2.98);
      vec2 beam10=vec2(q10.x+6.1,(abs(q10.y)-.9)*2.15);
      col+=vec3(.41,.35,.245)*exp(-dot(beam10,beam10)*.135)*night;
    }
    vec3 blue10=P-vec3(-35.62,-3.83,3.9);
    col+=vec3(.061,.213,.59)*(.17+.83*flash)*exp(-dot(blue10,blue10)*.115)*night;
 
   vec3 a=P-vec3(-56.15,8.5,4.6),b=P-vec3(-46.8,2.18,3.09);
   col+=vec3(.048,.23,.59)*(.28+flash)*exp(-min(dot(a,a),dot(b,b))*.22);
 }

 if(T>=45.&&T<48.)col=albedo*(.81+.23*lit+night*.1);
 if(T==0.&&C.r>.986&&C.g>.91&&C.b<.81)col=mix(col,vec3(1.25,1.05,.68),.53+night*.44);
 if(T>=7.&&T<=12.)col=mix(col,albedo,.47+night*.34);
 if(T>=20.&&T<=32.)col=mix(col,albedo,.38+.29*night);if(T==17.)col=albedo*(1.08+.21*night);
 if(T==0.&&((C.r>.99&&C.g<.26)||(C.g>.99&&C.r<.18)||(C.r>.99&&C.g>.92&&C.b<.74)))col=albedo*1.27;
 
 if(P.z< -2.&&P.x<100.&&abs(P.y)<37.)col+=albedo*vec3(.48,.328,.177)*(.5+.22*cos(.58*P.y));
 float fog=1.-exp(-pow(distanceToEye*.00123,1.74));if(eye.z>230.)fog*=.22;
 if(T==0.&&P.z<5.&&abs(n.z)>.9&&C.r>.93&&C.g>.74&&C.b>.66){
 col*=.76+.33*texture(atlas,vec3(P.xy*.37,1.)).r;
 }
 if(P.z<2.&&abs(n.z)>.9&&(T==2.||T==1.)){
 vec2 region=P.xy*mat2(.962,.277,-.277,.962);
 vec2 uv=(mod(region+vec2(3.,0.),vec2(25.,32.))-vec2(12.5,16.))*vec2(.164,.195);
 col+=vec3(.24,.145,.05)*night*exp(-dot(uv,uv))*.48;
 }
 col=mix(col,mix(vec3(.726,.791,.86),vec3(.385,.355,.397),night),fog*.91);
 col*=vec3(1.025,1.008,.988);
 col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,.948);
 col=(col-.38)*1.096+.38;
 vec2 lens=vec2(dot(V,side),dot(V,up))/coeff;
 col*=1.012-.025*pow(dot(lens,lens),2.);
 col=max(col,vec3(0.));
 col=min(col,vec3(.695))+.305*(1.-exp(-max(col-.695,vec3(0.))*3.26));
 col=pow(col,vec3(.99,.992,1.018));
 col=mix(col,vec3(.04,.08,.13),.084*(1.-smoothstep(.05,.455,col.g)));
 col+=.009*(hash(gl_FragCoord.xy)-.5);
 color=vec4(col,1.);
}
