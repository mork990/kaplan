// Light baked offline: a flat map for the street and a volume for everything standing on it.
uniform highp sampler3D volA,volB;uniform highp sampler2D volH;
uniform vec4 beacon[7];uniform vec3 beaconRgb[7];uniform float expo;
const vec3 BOX=vec3(-116.,-88.,160.);
const float PMAX=.16,GMAX=2.2;
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 lin(vec3 c){return c*c*(c*.305+.695);}
float inBox(vec2 p){vec2 d=min(p-BOX.xy,BOX.xy+BOX.z-p);return smoothstep(0.,10.,min(d.x,d.y));}
// outside the baked square the lamps are added up on a coarse map: the streets above, and the highway under them
uniform highp sampler2D farMap;
vec3 farStreet(vec3 p){vec2 u=clamp((p.xy+330.)/vec2(770.,660.),.004,.996);float w=smoothstep(-2.4,-7.5,p.z);vec3 q=w<1.?texture(farMap,vec2(u.x,u.y*.5)).rgb:vec3(0.),l=w>0.?texture(farMap,vec2(u.x,u.y*.5+.5)).rgb:vec3(0.);return mix(q*q,l*l,w)+vec3(.022,.018,.014);}
void probe(vec3 P,vec3 n,out vec3 c,out vec3 d){
 float b=inBox(P.xy);vec2 u=(P.xy+n.xy*.35-BOX.xy)/BOX.z;
 float h=texture(volH,u).r,k=(P.z+n.z*.25-h-.3)/1.15;
 vec3 q=vec3(u,(clamp(k,0.,11.)+.5)/12.);
 c=texture(volA,q).rgb;c*=c*PMAX;d=(texture(volB,q).rgb*255.-128.)/127.;
 float up=smoothstep(10.5,17.,k);
 vec3 fc=farStreet(P)*.088*exp(-max(0.,P.z-9.)*.11);vec3 fd=vec3(0.,0.,P.z<9.?.62:-.3);
 b*=1.-up;c=mix(fc,c,b);d=mix(fd,d,b);
 c+=vec3(.0034,.0030,.0036);
}
vec3 fall(vec3 c,vec3 d,vec3 n){float L=min(length(d),.96);vec3 w=d/max(L,1e-4);float q=clamp(.5+.5*dot(w,n),0.,1.),p=1.+2.*L,a=(1.-L)/(1.+L);return c*(a+(1.-a)*(p+1.)*pow(q,p));}
vec3 flashers(vec3 P,vec3 n,float wrap){vec3 s=vec3(0.);for(int i=0;i<7;i++){if(beaconRgb[i].b<.004)continue;vec3 l=beacon[i].xyz-P;float r=dot(l,l),k=1.;if(r>4900.&&beacon[i].w<2.5)continue;if(beacon[i].w>2.5){float o=length(l.xy);if(o>13.)continue;s+=beaconRgb[i]*smoothstep(11.5,6.5,o)*(.75+.25*smoothstep(0.,7.,o))*max(0.,(dot(n,normalize(vec3(l.xy*.12,1.)))+wrap)/(1.+wrap))*smoothstep(-1.5,1.,l.z)/110.;continue;}if(i>4&&beacon[i].w<1.5){if(beaconRgb[i].r<.001)continue;}else if(i>4){if(beaconRgb[i].r<.001)continue;k=smoothstep(-1.,9.,-dot(l,vec3(-.169,.986,0.)))*smoothstep(-.4,1.2,l.z+.12*sqrt(r));if(i==5){vec2 o=-l.xy;float f=dot(o,vec2(-.169,.986));k=max(k,.62*smoothstep(-6.6,-5.4,f)*(1.-smoothstep(-.2,.6,f))*step(abs(dot(o,vec2(.986,.169))),7.4)*step(0.,l.z));}}s+=k*beaconRgb[i]*max(0.,(dot(n,l)/sqrt(r)+wrap)/(1.+wrap))/(r+1.5);}return s*.3183;}

// Two lamps close by throw live shadows. The baked light already holds what they give; whoever stands in the way takes it back out.
uniform highp sampler2D castMap;uniform highp sampler2DShadow castCmp;uniform vec4 castPos[2];uniform vec3 castRgb[2];uniform mat3 castTurn[2];uniform vec2 castLens;uniform vec4 castAim[2];
vec3 castLight(int i,vec3 P,out vec3 w){
 vec3 q=castPos[i].xyz-P;float r=dot(q,q);w=q/sqrt(r);if(castAim[i].w>.5)return castRgb[i]*smoothstep(.05,.80,-dot(w,castAim[i].xyz))/(r+.02);if(w.z<.13)return vec3(0.);
 return castRgb[i]*smoothstep(.13,.43,w.z)*(1.+.85*(1.-w.z*w.z))/(r+.02);
}
float castVis(int i,vec3 P,vec3 n,float flat_){
 float lens=i==0?castLens.x:castLens.y;vec3 q=(P+n*.035-castPos[i].xyz)*castTurn[i];if(q.z<.8)return 1.;
 vec2 k=q.xy/(q.z*lens);float rim=max(abs(k.x),abs(k.y));if(rim>.985)return 1.;
 vec2 at=vec2((k.x*.5+.5+float(i))*.5,k.y*.5+.5),one=vec2(.25,.5)/(q.z*lens);   // one: a metre on the map
 float spin=6.283*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),near=0.,hits=0.;vec2 lo=vec2(float(i)*.5+.0006,.0012),hi=vec2(float(i)*.5+.4994,.9988);
 bool close_=flat_<.5&&distance(P,eye)<7.;int look_=close_?10:5;float wide=float(look_);
 for(int j=0;j<look_;j++){float a=spin+float(j)*2.4,r=.16*sqrt((float(j)+.3)/wide);float z=.24/max(1e-5,2.00025-2.*textureLod(castMap,clamp(at+vec2(cos(a),sin(a))*r*one,lo,hi),0.).r);if(z<q.z-.05-.25*r){near+=z;hits+=1.;}}
 if(hits<.5){if(!close_)return 1.;near=q.z;hits=1.;}near/=hits;float soft=clamp(.42*(q.z-near)/near,.022,.17),v=0.;
 int taps=close_?18:9;float most=float(taps);for(int j=0;j<taps;j++){float a=spin+float(j)*2.39996,r=soft*sqrt((float(j)+.5)/most);v+=textureLod(castCmp,vec3(clamp(at+vec2(cos(a),sin(a))*r*one,lo,hi),(2.00025-.24/max(.3,q.z-.04-.45*r))*.5),0.);}
 return mix(1.,v/most,castPos[i].w*(1.-smoothstep(.82,.985,rim)));
}
// share of the light at P that is missing because of lamp i: 0 nothing, 1 all of it
float castLoss(int i,vec3 P,vec3 n,float flat_,float have,out vec3 w,out float give){
 vec3 e=castLight(i,P,w);give=dot(e,vec3(.3,.6,.1))*(flat_>.5?max(dot(w,n),0.):.0796);float share=min(1.35*give/max(have,1e-4),flat_>.5?.90:.72);
  if(share<.02)return 0.;float nl=dot(w,n);
 // where the surface turns away from the lamp its own body is the shadow: no need to ask the map, and no speckle
 return share*(1.-(flat_>.5?castVis(i,P,n,1.):mix(.5,castVis(i,P+n*.085*(1.-max(nl,0.)),n,0.),smoothstep(.0,.42,nl))));
}
void castProbe(vec3 P,vec3 n,inout vec3 c,inout vec3 d){
 float a=dot(c,vec3(.3,.6,.1)),left=1.;vec3 sum=d;
 for(int i=0;i<2;i++)if(castPos[i].w>.01){vec3 w;float g,k=castLoss(i,P,n,0.,a,w,g);left-=k;sum-=w*k;}
 left=max(left,.24);d=sum/left;d/=max(1.,length(d));c*=left;
}
vec3 castGround(vec3 P,vec3 n,vec3 E){
 float a=dot(E,vec3(.3,.6,.1)),left=1.;for(int i=0;i<2;i++)if(castPos[i].w>.01){vec3 w;float g;left-=castLoss(i,P,n,1.,a,w,g);}
 return E*max(left,.10);
}
