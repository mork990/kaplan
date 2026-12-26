in vec3 materialPos;in vec3 P,N,C;in vec2 U;flat in float T;
uniform float rainK;uniform highp sampler2DArray atlas;uniform sampler2D board,occ,reflected,groundLight;uniform float tick;
out vec4 color;
vec3 tx(vec2 u,float l){return lin(texture(atlas,vec3(u,l)).rgb);}
// one window: what is behind the glass, seen in depth
vec3 room(vec2 cell,vec2 f,vec3 V,vec3 n,vec2 size,float seed,float kind,float px,out float lit){
 float floorOn=hash(vec2(cell.y,seed)),h=hash(cell+seed*7.3),h2=hash(cell*1.7+seed+4.),hz=h;
 // offices: a tenant takes a run of windows, and switches the whole run
 if(kind>.5){float run=2.+floor(7.*hash(vec2(cell.y,seed+2.)));vec2 zone=vec2(floor((cell.x+23.*hash(vec2(cell.y,seed+5.)))/run),cell.y);hz=hash(zone*1.3+seed*7.3);h2=mix(h2,hash(zone+seed+4.),.8);}
 // whole office floors go dark together; homes light up one by one
 float chance=kind>.5?mix(.07,.52,smoothstep(.58,.70,floorOn)):.30;
 lit=step(hz,chance)*(kind>.5?step(.13,h):1.);
 vec3 warm=mix(vec3(1.,.66,.36),vec3(1.,.80,.56),h2),cool=mix(vec3(1.,.90,.74),vec3(.86,.95,1.),h2);
 vec3 lamp=kind>.5?mix(cool,warm,step(.86,h2)):mix(warm,cool,step(.86,h2));
 float hh=kind>.5?mix(hash(cell+seed+9.),fract(hz*37.),.72):hash(cell+seed+9.);float power=(kind>.5?.30:.15)*(.16+1.25*hh*hh);
 vec3 t=normalize(vec3(-n.y,n.x,0.));vec3 r=vec3(dot(V,t),V.z,-dot(V,n));r.z=max(r.z,.06);
 vec3 o=vec3((f-.5)*size,0.);vec3 box=vec3(size*.5,3.4+2.*h2);
 vec3 k=vec3((sign(r.xy)*box.xy-o.xy)/mix(r.xy,vec2(1e-4),lessThan(abs(r.xy),vec2(1e-4))),box.z/r.z);
 float m=min(k.x,min(k.y,k.z));vec3 q=o+r*m;float deep=q.z/box.z;
 vec3 wall=mix(vec3(.70,.66,.60),vec3(.50,.52,.55),step(.5,h2));vec3 c;
 if(m==k.y){c=r.y>0.?vec3(.82)+5.5*step(abs(fract(q.z*.55+h)-.5),.13)*step(abs(q.x),size.x*.30):vec3(.20,.17,.14);}
 else c=wall*(m==k.z?.72:.58)*(.70+.30*smoothstep(-.5,.4,q.y/size.y));
 if(m==k.z){float desk=step(q.y,-size.y*.17+.10*sin(q.x*3.+h*40.));c=mix(c,vec3(.10,.09,.09),desk*.8);}
 c*=1.-.45*deep;
 float drop=h2>.62?.30+.66*hash(cell+2.):0.;float blind=step(1.-drop,f.y);c=mix(c,vec3(.62,.58,.52)*(.75+.25*step(.35,fract(f.y*17.))),blind*.86);
 return mix(c,vec3(.52),px)*lamp*power*lit;
}
void main(){
 float glassy=1.;
#ifndef SOLID
 if(mirrorPass>.5&&(P.z<meanZ+.022||T==1.||T==2.||(abs(N.z)>.96&&P.z<meanZ+.33)))discard;
#endif
 vec3 V=normalize(P-eye),n=normalize(N);if(dot(n,V)>0.)n=-n;vec3 g=n;
 vec4 s0=T==62.||T==63.?texture(board,vec2(U.x,(clamp(U.y,.004,.996)*.5+(T-62.)*.5)*.8888889)):(T<48.||(T>=53.&&T<66.))?texture(atlas,vec3(U,T)):vec4(1.);

#ifndef SOLID
 if(T==19.&&s0.a<.43)discard;
#endif
 float dist=distance(P,eye);
 vec3 alb=lin(s0.rgb)*lin(C),emit=vec3(0.);float gloss=0.;
 bool paint=T==0.&&abs(n.z)>.975&&distance(C,vec3(.9333,.9137,.851))<.009;
 bool tinted=T==0.&&abs(n.z)>.975&&(distance(C,vec3(.2745,.5608,.5020))<.009||distance(C,vec3(.2784,.4784,.4392))<.009||distance(C,vec3(.7255,.2706,.2431))<.009||distance(C,vec3(1.,.7725,.2902))<.009||distance(C,vec3(.702,.3294,.2627))<.009);
 bool turf=T==2.&&C.g>C.r+.045&&C.g>C.b+.045,deck=T==0.&&g.z>.95&&P.z>-3.&&P.x>120.&&distance(C,vec3(.2706,.2784,.2902))<.01,road=T==1.||paint||tinted||deck,street=(road||T==2.&&!turf)&&g.z>.78;      // the lawns of the outer blocks were paved green
 vec3 c,d;
 if(street&&mirrorPass<.5){
  // --- wet street
  float fine=texture(atlas,vec3(P.xy*.54,43.)).r,rough=texture(atlas,vec3(P.xy*.31+.83,1.)).r,patch_=texture(atlas,vec3(P.xy*.042,41.)).g,big=texture(atlas,vec3(P.yx*.071,1.)).g;
  float near=1.-smoothstep(14.,46.,dist);
  vec3 dirt=texture(occ,P.xy*vec2(.001953125,-.001953125)+.5).rgb*(P.z<-4.?0.:1.);
  if(T==1.||deck){
   // tarmac: pale stones in a dark binder, resurfaced patches with tarred seams, oil and tyre polish. Dry it is much lighter than wet
   vec3 st1=texture(atlas,vec3(P.xy*1.9,43.)).rgb;float stone=smoothstep(.42,.80,st1.r)*(1.-smoothstep(6.,16.,dist)),old=smoothstep(.40,.62,patch_*.6+big*.4);
   vec2 pc=floor((P.xy+vec2(3.1,1.7))/vec2(11.,7.)),pf=fract((P.xy+vec2(3.1,1.7))/vec2(11.,7.))*vec2(11.,7.),ps=hash(pc+5.)<.45?vec2(5.+4.5*hash(pc+3.),.45+.5*hash(pc+7.)):vec2(1.1+3.*hash(pc+3.),.8+2.2*hash(pc+7.)),po=vec2(.4)+vec2(hash(pc+11.)*(10.2-ps.x),hash(pc+13.)*(6.2-ps.y));float has=step(.80,hash(pc+1.));
   float pt=.35*(hash(pc+17.)-.5);vec2 pq=pf-po-ps*.5,pd=abs(vec2(pq.x+pt*pq.y,pq.y-pt*pq.x))-ps*.5+.07*(rough-.5);float pb=max(pd.x,pd.y),repair=has*(1.-smoothstep(-.02,.02,pb)),seam=has*(1.-smoothstep(.025,.05,abs(pb)));
   alb=mix(vec3(.084,.082,.080),vec3(.060,.060,.062),wet)*(.36+3.7*fine*fine+.95*rough)*(.58+.84*patch_)*(.66+.68*big)*mix(1.,.60+.45*hash(pc+19.),repair)*(1.-.42*seam)*mix(.94,1.10,old);alb+=vec3(.085,.080,.072)*stone*(.3+.7*st1.g);
   alb*=1.-.35*dirt.r-.35*dirt.b;}
  else if(paint){float chips=smoothstep(.23,.37,.52*texture(atlas,vec3(P.xy*1.43,1.)).r+.27*rough+.21*patch_);float worn=smoothstep(.30,.62,.55*rough+.30*big+.35*fine);alb=mix(vec3(.105,.103,.098),vec3(.44,.432,.408)*(.55+.70*rough),(chips*.5+.5*smoothstep(.12,.26,.5*rough+.3*patch_))*mix(.62,1.,worn))*(1.-.45*dirt.r)*(.82+.30*patch_);}
  else if(tinted){      // the cycle path and the kerbs: paint that people, wheels and sun have been over
   vec3 k=C.r>.6&&C.g<.4&&P.x>190.?lin(vec3(1.,.77,.29)):lin(C);float gy=dot(k,vec3(.3,.59,.11));float chips=smoothstep(.20,.40,.50*texture(atlas,vec3(P.xy*1.21+.37,1.)).r+.26*rough+.24*patch_),worn=smoothstep(.22,.66,.50*rough+.35*big+.35*fine);
   alb=mix(vec3(.095,.093,.089),mix(vec3(gy),k,C.r>.6?.80:.66)*vec3(1.05,.95,.88)*(.50+.62*rough),(.30+.70*chips)*mix(.66,1.,worn))*(1.-.45*dirt.r)*(.76+.42*patch_);}
  else alb*=(.52+.80*rough)*(1.-.45*dirt.r-.25*dirt.g)*.86;
  if(dist<34.&&P.z>-4.){      // leaflets, cups and gum underfoot
   float busy=1.-smoothstep(12.,30.,distance(P.xy,vec2(-20.,-3.)));vec2 lc=floor(P.xy/1.35),lf=fract(P.xy/1.35)*1.35;float r1=hash(lc+31.),r2=hash(lc+47.),an=r2*6.28;vec2 lp=lf-.2-vec2(hash(lc+53.),hash(lc+59.))*.95;lp=vec2(lp.x*cos(an)+lp.y*sin(an),lp.y*cos(an)-lp.x*sin(an));
   vec2 half_=r1<.6?vec2(.074,.105):vec2(.035,.05);vec2 ld=abs(lp)-half_;float aa=max(.004,fwidth(P.x)+fwidth(P.y)),on=(1.-smoothstep(-aa,aa,max(ld.x,ld.y)))*step(r1,.015+.10*busy)*clamp(.05/aa,0.,1.);
   vec3 paper=mix(vec3(.55,.54,.50),r2<.3?vec3(.10,.16,.42):r2<.45?vec3(.45,.09,.08):vec3(.52,.51,.47),step(.35,fract(lp.y*21.+.2))*step(abs(lp.x),half_.x*.7)*.75)*(.36+.34*rough);alb=mix(alb,paper*(.75+.25*smoothstep(-.09,.09,lp.x+lp.y)),on);
   vec2 gc=floor(P.xy/.42),gp=fract(P.xy/.42)*.42-.08-vec2(hash(gc+61.),hash(gc+67.))*.26;float gum=(1.-smoothstep(.010,.022,length(gp)))*step(hash(gc+71.),T==2.?.16:.04);alb*=1.-.5*gum*clamp(.02/aa,0.,1.);
  }
  vec2 w1=vec2(P.x*.061+.026*P.y,P.y*.057);
  float hgt=texture(atlas,vec3(w1,1.),4.).r*.62+texture(atlas,vec3(P.yx*.137+.31,1.),4.5).g*.38+.045*(rough-.4)*near;
  float water=wet*smoothstep(.405-.050*rainK,.440-.035*rainK,hgt)*(T==2.?.45:1.),damp=wet*(T==2.?.55:.85);
  vec2 bump=(texture(atlas,vec3(road?P.xy*.234:U,road?39.:40.)).rg*2.-1.)*.55+(texture(atlas,vec3(P.xy*1.13,44.)).rg*2.-1.)*.5*near;
  vec2 drops=vec2(0.);if(rainK>.02&&dist<16.)for(int i=0;i<3;i++){float s_=2.3+1.45*float(i);vec2 dc=floor(P.xy*s_+float(i)*7.3),df=fract(P.xy*s_+float(i)*7.3)-.5;float dh=hash(dc+float(i)),dk=fract(tick*(1.05+.35*dh)+dh*9.);vec2 dq=df-(vec2(hash(dc+3.),hash(dc+7.))-.5)*.6;float dl=length(dq),ring=(dl-dk*.34)*s_;drops+=step(dh,rainK)*dq/max(dl,.02)*sin(ring*26.)*exp(-ring*ring*46.)*(1.-dk)*(1.-dk);}drops*=1.-smoothstep(9.,16.,dist);
  if(P.x>-60.6&&P.x<-50.9&&P.y>2.6&&P.y<12.1){water=0.;damp*=.25;drops*=0.;}      // dry under the tent of the command post
  vec2 rip=drops*.55*rainK+(.012+.02*rainK)*vec2(sin(P.x*7.+tick*1.7)+sin(P.y*9.3-tick*1.3),cos(P.y*8.+tick*1.5));
  vec2 b2=mix(bump*(road?.30:.24)+drops*.10,rip*.35,water);n=normalize(n+vec3(b2,0.));
  float ib=inBox(P.xy);vec2 lu=vec2((P.x-BOX.x)/BOX.z,1.-(P.y-BOX.y)/BOX.z);
  vec3 E=texture(groundLight,lu).rgb;E*=E*GMAX;{vec3 around_=textureLod(groundLight,lu,5.5).rgb;E+=.27*(around_*around_*GMAX-E);}      // what the lit street around sends into the shade
  float level=abs(P.z-texture(volH,vec2(lu.x,1.-lu.y)).r);
  ib*=1.-smoothstep(.5,1.6,level);E=mix(farStreet(P),E,ib)+vec3(.011,.010,.012);
  E=castGround(P,g,E);probe(P,g,c,d);vec3 l=normalize(d+vec3(0.,0.,.02));float relief=clamp(1.+1.6*dot(b2,l.xy)*near,.3,1.9);
  vec3 L=(E*.3183*relief+flashers(P,n,0.))*alb*mix(1.,.60,damp)*(1.-.55*water);
  // reflection: the mirrored street, smeared upright by the roughness of the tarmac
  float cosv=clamp(-dot(V,g),0.,1.),F=.020+.98*pow(1.-cosv,5.);
  vec2 st=gl_FragCoord.xy/screen+vec2(b2.x*.030,b2.y*.10)*(1.-.75*water);
  float r=mix(.62,.05,water),sm=r*(.020+.055*(1.-cosv));vec3 R=vec3(0.);float ws=0.;
  if(wet>.0)for(int i=-3;i<=3;i++){float x=float(i)/3.,w=exp(-x*x*2.2);R+=textureLod(reflected,clamp(st+vec2(0.,x*sm*(x>0.?1.6:1.)),0.,1.),r*3.6).rgb*w;ws+=w;}
  R/=max(ws,1e-4);
  float k=F*mix(damp*(.40+.45*rainK),1.,water)*wet;
  L=mix(L,R,clamp(k*(paint?.8:1.),0.,1.));
  // broad sheen from the strongest nearby lamp
  vec3 hv=normalize(l-V);float sp=pow(max(dot(n,hv),0.),mix(26.,240.,water));
  L+=E*.05*min(1.,dot(drops,drops)*3.)*(.4+.6*water);
  L+=E*sp*(.012+.35*F)*damp*mix(.8,2.4,water)*length(d);
  L+=E*(1.-wet)*(road?1.:.6)*(.004+.13*F)*pow(max(dot(n,hv),0.),9.)*(.6+.8*rough);      // dry tarmac shines a little against the light
  color=vec4(L*expo,1.);
 }else{
  if(T==0.&&g.z>.8&&P.z<3.&&min(min(distance(C,vec3(.871,.847,.780)),distance(C,vec3(.8,.776,.722))),min(distance(C,vec3(.933,.914,.851)),distance(C,vec3(.875,.871,.839))))<.012)alb=vec3(.27,.262,.24)*(.55+.75*texture(atlas,vec3(P.xy*.83,1.)).r);      // the tops of kerbs, walked on for years
  if(T==0.&&g.z>.95&&distance(C,vec3(.2706,.2784,.2902))<.01)alb=vec3(.050,.049,.048)*(.55+.9*texture(atlas,vec3(P.xy*.31,1.)).r);      // the end of the bridge deck is tarmac, its edge is concrete
  else if(T==0.&&abs(g.z)<.3&&distance(C,vec3(.2706,.2784,.2902))<.01)alb=vec3(.20,.195,.18)*(.6+.7*texture(atlas,vec3(vec2(P.x+P.y,P.z)*.45,1.)).r);
  probe(P,g,c,d);if(g.z>.2&&P.x>-61.&&P.x<-50.5&&P.y>2.2&&P.y<12.5&&P.z>3.2)probe(P+vec3(0.,0.,1.6),g,c,d);      // the canopy's top does not see the lamps under it
  if(mirrorPass<.5&&dist<30.&&P.z<9.)castProbe(P,g,c,d);
  bool pane_=T==16.&&distance(C,vec3(.6588,.7137,.7373))<.008&&abs(g.z)<.3;
  if((T==4.||T==5.||T==6.||T==13.||T==16.||T==38.)&&!pane_){
   // --- facades
   vec2 u8=U*8.,cell=floor(u8),f=u8-cell,px=fwidth(u8);float blur=clamp(max(px.x,px.y)*1.15-.25,0.,1.);
   vec2 size=T==4.?vec2(2.3,3.8):T==5.?vec2(2.1,3.3):T==6.?vec2(2.5,3.6):T==38.?vec2(1.96,3.5):T==16.?vec2(.93,1.67):vec2(2.,4.5);
   float seed=floor(P.x*.011)+13.*floor(P.y*.011)+T;float kind=T==6.?0.:1.;
   vec2 e=T==4.?vec2(.15,.13):vec2(.055,.05);vec2 a=smoothstep(e-px,e+px,f)*smoothstep(e-px,e+px,1.-f);float band=smoothstep(.20-px.y,.20+px.y,f.y);
   float low=(T==6.||T==5.)&&abs(g.z)<.3?1.-smoothstep(26.,34.,P.z):0.;
   float glass=mix(a.x*a.y*(T==4.?1.:band),T==4.?.52:.70,blur);if(abs(g.z)>.5)glass=0.;
   vec3 frame=(T==6.?vec3(.42,.40,.37):T==4.?vec3(.60,.60,.585):vec3(.17,.18,.19))*(.75+.4*texture(atlas,vec3(vec2(P.x+P.y,P.z)*.135,41.)).r);
   float lit;vec3 in_=T==16.&&P.x>190.&&P.z<9.&&abs(g.z)<.3?stationHall(P,V,g,tick):room(cell,f,V,g,size,seed,kind,blur,lit);
   vec3 rf=reflect(V,g);rf.z=abs(rf.z);float F=.04+.96*pow(1.-clamp(-dot(V,g),0.,1.),5.);
   float jig=hash(cell+3.)-.5;vec3 sky=nightSky(normalize(rf+vec3(0.,0.,.05*jig)))*vec3(.8,.92,1.);
   {// the city across the street stands in the glass, a little askew from pane to pane
    vec3 q=normalize(rf+vec3(.030*jig,.030*(hash(cell+6.)-.5),.045*(hash(cell+9.)-.5)));float az=atan(q.x,q.y),el=q.z/max(length(q.xy),.05)+.02,b=floor(az*9.),ht=.10+.42*pow(hash(vec2(b,seed*.0+3.)),1.6);float in_b=1.-smoothstep(ht-.012,ht+.012,el);
    vec2 wq=vec2(az*58.,el*30.),wc=floor(wq),wf=fract(wq);float dots=step(hash(wc+17.),.10+.22*step(.7,hash(vec2(wc.y,b))))*smoothstep(.10,.30,wf.x)*smoothstep(1.,.86,wf.x)*smoothstep(.22,.42,wf.y)*smoothstep(1.,.86,wf.y),soft_=clamp(max(fwidth(wq.x),fwidth(wq.y))*.6-.2,0.,1.);
    vec3 far_=vec3(.0065,.0062,.0068)+mix(vec3(1.,.78,.50),vec3(.85,.93,1.),step(.72,hash(wc+5.)))*.045*mix(dots,.07,soft_);
    float lampy=exp(-pow((el-.085)/.012,2.))*smoothstep(.86,1.,sin(az*46.));far_+=vec3(1.,.86,.64)*.55*lampy*(1.-soft_);sky=mix(sky,far_,in_b*step(0.,el+.4));}
   // the lamp-lit street shows up low in the glass
   sky+=vec3(1.,.72,.44)*.030*exp(-max(P.z,0.)*.055)*hash(floor(vec2(atan(rf.x,rf.y)*22.,rf.z*17.)));
   // the lit city below washes up the towers and fades with height
   vec3 wash=vec3(.0200,.0158,.0128)*exp(-max(P.z-12.,0.)*.0135)+vec3(.0032,.0033,.0044);wash*=.75+.5*texture(atlas,vec3(vec2(P.x+P.y,P.z)*.011,41.)).r;
   vec3 L=frame*(fall(c,d,g)+flashers(P,g,.1)+wash*smoothstep(8.,24.,P.z));
   vec3 pane=in_*(1.-F)+sky*(F+.10)+frame*.12*fall(c,d,g);
   L=mix(L,pane,glass);
   if(low>.0&&blur<.98){
    // the lower blocks up close: windows set back into the wall, sills, shutters, split air conditioners
    float near_=low*(1.-blur);vec3 t=normalize(vec3(-g.y,g.x,0.));vec3 r=vec3(dot(V,t),V.z,max(-dot(V,g),.16));float dp=T==6.?.24:.13;vec2 lo=vec2(e.x,.20),hi=vec2(1.-e.x,1.-e.y),q=f+r.xy/r.z*dp/size;
    float in_front=step(lo.x,f.x)*step(f.x,hi.x)*step(lo.y,f.y)*step(f.y,hi.y);vec2 o=max(lo-q,q-hi);float side_=in_front*step(0.,max(o.x,o.y));
    float under=step(o.x,o.y)*step(hi.y,q.y);vec3 jam=frame*(fall(c,d,g)+wash*smoothstep(8.,24.,P.z))*(under>.5?.22:o.y>o.x?1.25:.55);L=mix(L,jam,side_*near_);
    float h=hash(cell+seed*3.1),wide=max(px.x*size.x,px.y*size.y);
    // shutters let down in some of the windows
    float shut=step(h,T==6.?.20:.0)*in_front*(1.-side_)*step(q.y,2.)*step(mix(.22,.72,hash(cell+8.)),q.y);float sl=fract(q.y*size.y/.055),ln=mix(.75+.25*smoothstep(.0,.35,sl),.93,clamp(wide*30.,0.,1.));L=mix(L,vec3(.50,.49,.46)*ln*(fall(c,d,g)*.85+wash*.5),shut*near_);
    // a sill that catches the light, and the shadow it throws
    float sy=(f.y-lo.y)*size.y;float sill=smoothstep(-.075,-.055,sy)*(1.-smoothstep(-.01,.01,sy))*step(e.x*.4,f.x)*step(f.x,1.-e.x*.4),shade=smoothstep(-.30,-.075,sy)*step(sy,-.075);L*=1.+near_*(.55*sill-.35*shade)*(T==6.?1.:0.);
    // the outdoor unit under a window
    if(T==6.&&hash(cell+21.)<.17){vec2 m=vec2((f.x-.5+.5*(hash(cell+5.)-.5))*size.x,f.y*size.y-.36);vec2 bx=abs(m)-vec2(.40,.27);float inb=1.-smoothstep(-.006-wide,.006+wide,max(bx.x,bx.y));vec2 fan=m-vec2(-.10,0.);float rr=length(fan),gr=(1.-smoothstep(.205,.225,rr))*(.55+.45*step(.5,fract(rr*26.)));
     float sh=1.-smoothstep(.0,.16,length(max(abs(m-vec2(.05,-.09))-vec2(.38,.25),0.)));L*=1.-.5*sh*near_*(1.-inb);L=mix(L,vec3(.56,.56,.53)*(1.-.86*gr)*(fall(c,d,g)+wash)*(.8+.3*step(.24,m.y)),inb*near_);
     float pipe=(1.-smoothstep(.02,.035+wide,abs(m.x-.52)))*step(-.36,m.y);L*=1.-.25*pipe*near_;}
    // the slab between floors reads as a line, with rain marks below it
    float fl=min(f.y,1.-f.y)*size.y;L*=1.-near_*.30*(1.-smoothstep(.012,.03+wide,fl));
   }
   if(T==16.&&P.z<7.)L+=vec3(1.,.84,.62)*.05*glass;
   color=vec4(L*expo,1.);
  }else{
   if((T==0.||T==33.)&&abs(n.z)<.94)alb*=.60+.80*texture(atlas,vec3(vec2(P.x+P.y,P.z)*.135,41.)).r;
   if(T==33.||T==3.)alb*=.72+.6*texture(atlas,vec3(vec2(P.x+P.y,P.z)*.22,1.)).r;
   // walls carry their years: rain streaks from above, splashes and soles below, cast panels with their joints
   if((T==0.||T==33.||T==3.)&&abs(n.z)<.3&&min(alb.r,min(alb.g,alb.b))>.16&&max(alb.r,max(alb.g,alb.b))-min(alb.r,min(alb.g,alb.b))<.22){
    vec2 q=vec2(dot(P.xy,vec2(-g.y,g.x)),P.z);float st=texture(atlas,vec3(q*vec2(.62,.040),41.)).r,sp_=texture(atlas,vec3(q*.55,1.)).r,inb_=inBox(P.xy),up_=mix(P.z-meanZ,P.z-texture(volH,clamp((P.xy-BOX.xy)/BOX.z,0.,1.)).r,step(.5,inb_));
    // bare concrete is grey, not white; cast in lengths of three metres
    float raw_=step(.62,min(C.r,min(C.g,C.b)));alb*=mix(1.,.66,raw_);float jx=abs(fract(q.x/3.)-.5)*3.,jw=max(fwidth(q.x),.004);alb*=1.-.55*raw_*smoothstep(1.485-jw,1.49,jx)*clamp(.02/jw,0.,1.);
    float drip=texture(atlas,vec3(q*vec2(1.7,.09)+.3,1.)).r,rust=smoothstep(.60,.80,texture(atlas,vec3(q*vec2(.21,.03)+.6,41.)).g);alb*=mix(1.,.62+.62*drip,.8*raw_);alb=mix(alb,alb*vec3(1.05,.86,.66),.5*rust*raw_);
    alb*=mix(1.,.55+.80*st,.55);alb*=1.-.42*(1.-smoothstep(.05,.75,up_+.35*(sp_-.5)))*step(-1.,up_);
   }
   if(T==0.&&g.z>.95&&!paint&&P.z<texture(volH,(P.xy-BOX.xy)/BOX.z).r+.12&&min(C.r,min(C.g,C.b))>.45)alb*=.22;   // iron covers and slabs
   vec3 L;float ao=1.;
   bool lawn=turf||T==0.&&abs(g.z)>.9&&distance(C,vec3(.4824,.5373,.3176))<.008,soil=T==32.&&abs(g.z)>.55;
   if((lawn||soil)&&dist<260.){      // blades, worn spots and dry patches instead of one flat green
    float near=1.-smoothstep(9.,30.,dist),b1=texture(atlas,vec3(P.xy*.31,1.)).r,b2=texture(atlas,vec3(P.yx*.071+.2,41.)).g,b3=texture(atlas,vec3(P.xy*1.7,43.)).r;
    vec2 bc=P.xy*vec2(46.,46.)+vec2(9.*b1,7.*b3),bi=floor(bc),bf=fract(bc)-.5;float ba=6.283*hash(bi),bl=abs(bf.x*sin(ba)+bf.y*cos(ba)),blade=(1.-smoothstep(.04,.22,bl))*(.45+.55*hash(bi+3.));
    float dry=smoothstep(.40,.66,.55*b1+.55*b2+(soil?.22:-.06)),bare=smoothstep(.56,.74,.6*b2+.5*b3+(soil?.16:-.10));vec3 green=mix(vec3(.028,.038,.017),vec3(.052,.063,.029),b3),straw=vec3(.115,.098,.052),earth=vec3(.088,.070,.052)*(.6+.9*b1);
    alb=mix(mix(green,straw,dry),earth,bare)*mix(1.,.42+1.25*blade,near*(1.-.7*bare))*(.72+.6*b1);n=normalize(n+vec3((b3-.5)*.7,(b1-.5)*.7,0.)*near);
   }
   // paint and wood the old palette got wrong: signal heads are black behind, poles are zinc, trunks are grey-brown
   if(T==0.){
    if(distance(C,vec3(.9294,.9294,.8941))<.004)alb=vec3(.012,.013,.014);
    else if(distance(C,vec3(.2784,.3255,.3725))<.006)alb=vec3(.105,.107,.108)*(.80+.4*texture(atlas,vec3(vec2(P.x+P.y,P.z)*.45,1.)).r);
    else if(distance(C,vec3(.4667,.3294,.2510))<.006||distance(C,vec3(.4745,.3451,.2784))<.006||distance(C,vec3(.3333,.2627,.2157))<.006||distance(C,vec3(.4627,.3294,.2431))<.004||distance(C,vec3(.3843,.2902,.1961))<.004){float a=atan(n.x,n.y),rg=texture(atlas,vec3(vec2(a*.35,P.z*.55),1.)).r,ring=abs(fract(P.z*5.5+.25*rg)-.5);alb=vec3(.110,.092,.074)*(.35+1.5*rg)*(.62+.8*ring);}
   }
   if(T==52.){vec3 m=materialPos;float h=texture(atlas,vec3(m.xz*vec2(1.1,2.6)+m.y*.7,1.)).r,big=texture(atlas,vec3(m.zx*.42+m.y*.3,41.)).g;alb*=(.62+.95*h)*(.75+.55*big)*mix(.50,1.,smoothstep(-.95,.15,n.z));}
   if(T==18.){alb=lin(C)*1.7;alb=mix(vec3(dot(alb,vec3(.3,.59,.11))),alb,.62)*vec3(1.06,.93,.80)*(.30+1.5*pow(texture(atlas,vec3((P.xy+P.zz*.68)*.31,18.)).r,1.4));L=alb*(.55*fall(c,d,n)+.45*fall(c,d,-n)+flashers(P,n,.6));}
   else if(T==19.){alb=lin(s0.rgb);alb=mix(vec3(dot(alb,vec3(.3,.59,.11))),alb,.62)*vec3(1.04,.90,.74);L=alb*(.55*fall(c,d,n)+.55*fall(c,d,-n)+flashers(P,n,.8));}
   else if(T==12.)L=alb*(.62*fall(c,d,n)+.42*fall(c,d,-n)+flashers(P,n,.6));
   else L=alb*(fall(c,d,n)+flashers(P,n,.1));
   vec3 rf=reflect(V,n);float F=.04+.96*pow(1.-clamp(-dot(V,n),0.,1.),5.);
   if(T==0.&&P.x>-17.&&P.x<-2.&&P.y>-30.&&P.y<-21.&&abs(g.z)<.3&&distance(C,vec3(.4039,.5176,.5804))<.01){glassy=.28+.65*F;L=nightSky(vec3(rf.xy,abs(rf.z)))+c*.25+vec3(.10,.13,.13)*fall(c,d,n)*.4;}      // bus shelter: glass, the street shows through
   else if(pane_){      // the glass of the other bus shelters: scratched, with the street in it and behind it
    float sc=texture(atlas,vec3(vec2(P.x+P.y,P.z)*.9,1.)).r;vec2 pq=vec2(dot(P.xy,vec2(-g.y,g.x)),P.z);float bar=step(.47,abs(fract(pq.x/1.25)-.5))+step(.485,abs(fract(pq.y/2.4+.12)-.5));L=nightSky(vec3(rf.xy,abs(rf.z)))*(F+.05)+c*(.05+.10*sc)+vec3(.09,.11,.11)*fall(c,d,n)*(.35+.5*sc);L+=vec3(.026,.028,.026)*(.4+sc);glassy=clamp(.16+.18*sc+.6*F+bar,0.,1.);if(bar>.5)L=vec3(.05,.055,.06)*fall(c,d,n);}
   else if(T==48.||T==49.||T==50.||(T==0.&&(distance(C,vec3(.133,.22,.271))<.025||distance(C,vec3(.403,.518,.58))<.024||distance(C,vec3(.122,.216,.278))<.022))){
    // car paint and glass: sky, plus soft boxes where the street lamps are
    float az=atan(rf.x,rf.y);vec3 env=nightSky(vec3(rf.xy,abs(rf.z)));
    float row=exp(-pow((rf.z-.34)/.10,2.))*smoothstep(.70,.98,.5+.5*sin(az*5.+floor(P.x*.02)));env+=c*14.*row;env+=c*2.2*smoothstep(-.30,.05,rf.z)*(1.-smoothstep(.05,.22,rf.z));
    if(T==50.&&g.z>.8&&P.z<texture(volH,(P.xy-BOX.xy)/BOX.z).r+.15)L=alb*.55*fall(c,d,n)+c*.25*pow(max(dot(n,normalize(normalize(d+.001)-V)),0.),30.);   // iron covers
    else if(T==49.||T==50.){L=alb*(fall(c,d,n)+flashers(P,n,.1))*.85+env*(F+.035);}
    else L=alb*fall(c,d,n)*.3+env*(F+.06);
    if(T==49.&&P.z>3.6&&P.x>-61.&&P.x<-50.5&&P.y>2.2&&P.y<7.6)L=alb*(.75*fall(c,d,n)+.35*fall(c,d,-n)+flashers(P,n,.3));      // the canopy is cloth
   }else{
    vec3 l=normalize(d+vec3(0.,0.,.02));float sp=pow(max(dot(n,normalize(l-V)),0.),24.);L+=c*sp*.55*length(d)*(T==0.?mix(.10,.55,smoothstep(.012,.10,max(alb.r,max(alb.g,alb.b)))):.4);
   }
   if(T==0.&&g.z>.9&&distance(C,vec3(.2745,.4157,.4275))<.01){      // the stream between the road and the railway: shallow water in a concrete bed
    vec2 w1=texture(atlas,vec3(P.xy*.11+vec2(.004,.021)*tick,39.)).rg*2.-1.,w2=texture(atlas,vec3(P.yx*.23-vec2(.017,.006)*tick,44.)).rg*2.-1.;float rp=.5*sin(P.y*4.7+P.x*1.3+7.*w1.x+tick*1.4)+.5*sin(P.y*2.1-P.x*2.9+5.*w2.y-tick*.9);n=normalize(vec3((w1+w2)*.055+vec2(.014,.040)*rp,1.));rf=reflect(V,n);F=.03+.97*pow(1.-clamp(-dot(V,n),0.,1.),5.);float az=atan(rf.x,rf.y);
    vec3 bed=vec3(.040,.040,.032)*(.5+.9*texture(atlas,vec3(P.xy*.09,41.)).r);L=bed*fall(c,d,g)*.55+(nightSky(vec3(rf.xy,abs(rf.z)))+c*8.*exp(-pow((rf.z-.28)/.13,2.))*pow(.5+.5*sin(az*27.+rp*1.1),9.)*(.55+.45*rp))*(F+.02);}
   // things that give light
   if(T==0.){
    if(C.r>.985&&C.g>.905&&C.g<.975&&C.b>.6&&C.b<.81)L=vec3(1.,.84,.60)*(P.z>4.5||P.z<-2.?9.:1.6);
    else if(C.r>.99&&C.g<.26)L=vec3(1.,.055,.025)*1.5;
    else if(C.g>.99&&C.r<.18)L=vec3(.06,1.,.48)*1.2;
    else if(C.r>.99&&C.g>.92&&C.b<.74)L=vec3(1.,.85,.45)*1.4;
   }
   if(T==51.)L=alb*.5;
   if(T==17.)L=lin(s0.rgb)*vec3(1.05,.95,1.1)*.55;
   if(T==10.||T==15.||T==47.||T==37.)L=alb*(fall(c,d,n)+.16);
   else if((T>=7.&&T<=11.)||(T>=20.&&T<=31.)||T==14.||(T>=34.&&T<=36.)||T==45.)L=alb*(fall(c,d,n)+.020+.05*pow(max(0.,dot(V,-g)),6.));
   if(T==46.)L=alb*(fall(c,d,n)+.03);
   if(T>=61.&&T<=63.||T==65.)L=lin(s0.rgb)*.32;
   if(T==64.)L=lin(C)*(.10+2.6*pow(max(0.,sin(tick*3.35)),7.));
   color=vec4(L*expo,1.);
  }
 }
 float fog=1.-exp(-pow(dist*.00105,1.5));color.rgb=mix(color.rgb,vec3(.0125,.0092,.0078)*expo,fog);
 if(!(dot(color.rgb,vec3(1.))<1e6))color.rgb=vec3(0.);color.rgb=min(color.rgb,vec3(40.));
 color.a=glassy;
}
