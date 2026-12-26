in vec3 L,N,W;in vec2 uv;flat in float part;in float ao;
uniform sampler2D handTex,faceTex;uniform vec3 screenRgb;uniform vec2 lit;uniform float ldr,tick,led;uniform mat3 turn;
out vec4 color;
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 bend(vec3 n,float h,float k){vec3 a=dFdx(L),b=dFdy(L),x=cross(b,n),y=cross(n,a);float d=dot(a,x);vec3 g=(dFdx(h)*x+dFdy(h)*y)/(abs(d)<1e-9?1e-9:d);return normalize(n-k*g);}
void main(){
 int id=int(part+.5);vec3 n=normalize(N),V=W;if(dot(n,V)>.02)n=-n;vec3 alb,emit=vec3(0.);float rough=.6,spec=.04,soft=0.,k=mix(.12,1.,ao);
 vec3 c,d;if(ldr>.5){c=vec3(.17,.185,.21);d=vec3(.34,.22,.62);}else probe(eye+front*.6,n,c,d);
 if(id==4){vec4 t=texture(handTex,uv);alb=lin(t.rgb)*vec3(.76,.69,.645);soft=.42;
  vec2 m=L.xy*1700.+L.z*vec2(900.,-1100.);float g=abs(n2(m*vec2(1.,.42))-.5)+abs(n2(vec2(m.y-m.x,m.x+m.y)*vec2(.80,.33))-.5),fine=clamp(1.6-length(fwidth(m)),0.,1.);
  n=bend(n,t.a*.00034,1.);rough=.60+.12*(1.-t.a)+.05*g;alb*=.93+.14*g*fine;spec=.024;}
 else if(id==5){vec2 w=uv*vec2(46.,64.);float weave=.5+.5*sin(w.x*6.283)*sin(w.y*6.283);alb=vec3(.0105,.0125,.020)*(.65+.6*weave)*(.75+.5*n2(uv*vec2(3.,2.)));rough=.86;if(uv.y<.235&&uv.y>.02)alb*=.72;}
 else if(id==0){float g=n2(L.xy*1500.)+n2(L.yz*1500.+9.);alb=vec3(.013,.0135,.0145)*(.8+.25*g);rough=.62;float worn=smoothstep(.62,.9,n2(L.xy*70.)*.6+n2(L.xz*230.)*.5);alb+=vec3(.022)*worn*smoothstep(.5,1.,ao);}
 else if(id==1){alb=vec3(.016,.0165,.018);rough=.5;}
 else if(id==2){alb=vec3(.0025);rough=.06;spec=.045;}
 else if(id==3){alb=vec3(.022);rough=.28;spec=.12;}
 else if(id==10){vec3 s=texture(faceTex,vec2(uv.x,.75+uv.y*.25)).rgb;alb=vec3(.004);emit=lin(s)*.42;rough=.10;}
 else if(id==11){vec2 g=uv*vec2(17.,17.),c_=fract(g+vec2(.5*mod(floor(g.y),2.),0.))-.5;float o_=length(c_),w_=fwidth(g.x),hole=1.-smoothstep(.27-w_,.27+w_,o_);alb=vec3(.017)*(1.-.88*hole*clamp(1.4-w_*1.6,0.,1.));rough=.55;}
 else if(id==12){alb=vec3(.034,.035,.037);rough=.46;}
 else if(id==13||id==14){float g=n2(L.xy*900.)*.6+n2(L.yz*340.)*.4,r=length(L.xy-vec2(0.,.0985));alb=(id==13?vec3(.60,.60,.575):vec3(.020,.070,.26))*(.82+.22*g);float q=smoothstep(.60,.93,n2(L.xy*46.+L.z*60.)*.7+n2(L.zy*170.)*.3);alb=mix(alb,vec3(.16,.15,.135),.42*q);rough=.42;spec=.045;}
 else if(id==6&&led>1.5){alb=vec3(.01);emit=vec3(3.2,.16,.07);}
 else if(id==6){alb=vec3(.01);emit=mix(vec3(.02,.35,.10),vec3(1.4,.55,.05),step(.5,led))*(led>.5?.25+.75*step(.5,fract(tick*1.7)):.35);}
 else if(id==7){vec3 s=texture(faceTex,vec2(uv.x,.5+uv.y*.25)).rgb;alb=lin(s)*.55;rough=.5;}
 else if(id==8){vec3 s=texture(faceTex,vec2(uv.x,uv.y*.5)).rgb;alb=vec3(.004);emit=lin(s)*.35;rough=.08;}
 else{alb=vec3(.012);rough=.7;}
 vec3 E=fall(c,d,n);if(soft>0.)E=mix(E,fall(c,d*.5,n)*vec3(1.12,.96,.90)+.22*fall(c,d,-n)*vec3(1.,.40,.24),soft);
 E+=flashers(eye+front*.5,n,.35);
 // the lit screen is a soft lamp for thumbs and rim
 vec2 q=clamp(L.xy,-lit,lit);vec3 to=vec3(q,.0085)-L;float r2=dot(to,to);vec3 ln=normalize(transpose(turn)*vec3(dot(n,side),dot(n,up),-dot(n,front)));
 float above=smoothstep(-.001,.004,L.z-.0085),face=max(0.,(dot(ln,to/sqrt(r2+1e-7))+.35)/1.35);E+=screenRgb*face*above*.00030/(r2+.00045);
 vec3 o=alb*E*k+emit;
 vec3 l=normalize(d+vec3(0.,0.,.02)),h=normalize(l-V);float a=rough*rough,nh=max(dot(n,h),0.),D=a*a/pow(nh*nh*(a*a-1.)+1.,2.),F=spec+(1.-spec)*pow(1.-max(dot(h,l),0.),5.);o+=c*length(d)*12.566*min(D*F*.08,1.4)*max(dot(n,l),0.)*k;
 float fr=spec+(1.-spec)*pow(1.-clamp(-dot(V,n),0.,1.),5.);vec3 rv=reflect(V,n);
 vec3 env=ldr>.5?vec3(.35,.42,.52)*(.4+.6*max(rv.z,0.)):nightSky(normalize(vec3(rv.xy,abs(rv.z))))*(.6+.4*step(0.,rv.z));
 if(ldr<.5){float az=atan(rv.x,rv.y);env+=c*26.*exp(-pow((rv.z-.42)/.09,2.))*pow(.5+.5*sin(az*4.+1.3),14.);}
 o+=env*fr*(1.-rough)*(id==2?1.:.8)*k;
 o*=expo;if(ldr>.5)o=pow(clamp((o*(2.45*o+.016))/(o*(2.36*o+.60)+.130),0.,1.),vec3(1./2.2));
 if(!(dot(o,vec3(1.))<1e6))o=vec3(0.);color=vec4(min(o,vec3(30.)),1.);
}
