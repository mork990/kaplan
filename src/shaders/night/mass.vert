// The far crowd: one flat picture for each person, turned to the eye and lit like everything else.
layout(location=0)in vec4 a0;layout(location=1)in vec4 a1;layout(location=2)in vec4 a2;layout(location=3)in vec4 top_;layout(location=4)in vec4 low_;   // a0 place and turn; a1 arrives, leaves, from where, height there; a2 body, pose, seed, size
uniform float tick,when,near_,roar,ground,thin;uniform vec2 skip;uniform vec4 aim;uniform vec2 me,means[BODIES];uniform vec3 win3[5],lane[5];uniform vec4 give[5],site[5];uniform vec3 shut_;
out vec3 P;out vec2 uv;flat out vec3 F_,R_;flat out vec4 top,low;flat out vec2 mean;flat out float foot,seed;out vec2 q_;uniform float torch;
// the people of a call: they fall back before the line, and leave through the opening on its side (the same way as crowdSpot in push.js)
void walkOut(int A,float s,inout vec3 p,inout float yaw,inout float pose,inout bool gone){
 vec4 g=give[A],t=site[A];vec3 l=lane[A];vec2 fw=t.zw,rt=vec2(t.w,-t.z),q=vec2(dot(p.xy-t.xy,rt),dot(p.xy-t.xy,fw)),d=vec2(0.);float n=clamp((g.y-.04-.35*fract(s*.7548))/.61,0.,1.);
 if(g.z<.5&&n<=0.&&q.y>3.2&&q.y<6.6)q.y-=g.z*2.2*clamp((abs(q.x)-1.9)/.7,0.,1.)*clamp((6.6-q.y)/2.6,0.,1.)*(.64+.4*(q.y-3.3)+.012*q.x*q.x);
 if(q.y>2.)q.y+=g.x*mix(1.,g.w,clamp((q.y-3.3)/8.,0.,1.));
 if(n>0.){float w=50.*n;pose=3.;gone=gone||n>=1.;
  if(g.z>.5){q.y-=w*1.3;p.z+=l.z*max(0.,-q.y/38.);d=vec2(0.,-1.);}      // the line broke: past it and down the ramp
  else{vec2 e=vec2(l.x>90.?q.x:l.x+(fract(s*.37)-.5)*1.3,q.y+2.),k=e-q;float m=length(k),y0=q.y;if(w<m){d=k/m;q+=d*w;}else{d=vec2(0.,1.);q=vec2(e.x,e.y+(w-m));}p.z+=l.y*clamp((q.y-y0)/50.,0.,1.);}
  vec2 to=rt*d.x+fw*d.y;yaw=atan(to.y,to.x);}
 p.xy=t.xy+rt*q.x+fw*q.y;
}
void main(){
 vec2 c=vec2(gl_VertexID==1||gl_VertexID==2||gl_VertexID==4?1.:-1.,gl_VertexID==2||gl_VertexID==4||gl_VertexID==5?1.:-1.);q_=c;
 float area=floor(a2.w*.1);vec3 span_=win3[int(area+.5)];int A=int(area+.5);float u=clamp((when-a1.x-span_.x)/span_.z,0.,1.),v=A>0?0.:clamp((when-a1.y-span_.y)/9.,0.,1.),off=30.*(1.-u+v),yaw=a0.w,pose=a2.y,s=a2.z,flip=1.;bool gone=u<=0.||v>=1.;
 vec2 dir=vec2(cos(a1.z),sin(a1.z));vec3 p=a0.xyz;p.xy+=dir*off;if(A==0)p.z=mix(p.z,a1.w,off/30.);
 if(off>.01){yaw=a1.z+(v>0.?0.:3.14159);pose=3.;}
 else if(pose<1.5){float w=fract(tick*(.07+.05*fract(s*.31))+s*.377);pose=w<(pose>.5?.42:.05)+.5*roar?1.:0.;}
 bool lamp=torch>.02&&off<=.01&&a2.y<1.5&&fract(s*.6180)<.36;if(lamp&&torch>.3+.6*fract(s*.377))pose=1.;
 if(A>0&&u>=1.)walkOut(A,s,p,yaw,pose,gone);
 if(shut_.z>.1){vec2 m=p.xy-shut_.xy;float r=length(m);if(r<shut_.z*1.6)p.xy=shut_.xy+m/max(r,.05)*(shut_.z+r*.375);}
 vec2 to=eye.xy-p.xy;float d=length(to);F_=vec3(to/max(d,.01),0.);R_=vec3(-F_.y,F_.x,0.);{vec2 m=p.xy-me;float l=length(m);if(l<near_||l<aim.w&&dot(m,aim.xy)>l*aim.z)gone=true;}if(A==0&&fract(s*.4142)<thin)gone=true;if(abs(s-skip.x)<.0004||abs(s-skip.y)<.0004)gone=true;
 float k=mod(floor((yaw-atan(F_.y,F_.x))/.785398+.5),8.);if(pose>2.5&&mod(floor(tick*1.9+s),2.)>.5){k=mod(8.-k,8.);flip=-1.;}
 float z=a2.w-area*10.;foot=p.z;seed=s;mean=means[int(a2.x+.5)];top=top_;low=low_;
 if(ground>1.5){      // the lamp of a phone held up, seen by whoever stands in front of it
  float ahead=dot(vec2(cos(yaw),sin(yaw)),F_.xy),above=(eye.z-p.z-2.)/max(d,1.),r=max(.075,d*.0034);gone=gone||!lamp||torch<.3+.6*fract(s*.377);seed=max(smoothstep(-.25,.7,ahead),smoothstep(.25,.9,above))*(.65+.35*sin(s*7.));P=p+F_*.10+R_*(.10*sin(tick*1.1+s*.02+p.x*.25)+.05*sin(s))+vec3(0.,0.,2.03*z+.03*sin(tick*(.7+.3*fract(s))+s))+(R_*c.x+vec3(0.,0.,c.y))*r;
 }else if(ground>.5){vec3 g=p+vec3(0.,0.,.022);P=g+vec3(c*vec2(.62,.62),0.);}
 else{float hop=pose>.5&&pose<1.5&&!lamp?.05*abs(sin(tick*4.6+s)):0.;P=p+R_*(c.x*.575*z+.022*sin(tick*(.8+.5*fract(s*.7))+s)*(c.y*.5+.5))+vec3(0.,0.,(1.11+1.15*c.y)*z+hop);}
 uv=(vec2(pose*8.+k,a2.x)+vec2(.5+.485*c.x*flip,.5+.496*c.y))*vec2(1./32.,1./float(BODIES));
 vec3 e=P-eye;float w=dot(e,front);gl_Position=gone?vec4(2.,2.,2.,1.):vec4(dot(e,side)/coeff.x,dot(e,up)/coeff.y,w*1.00025-.24,w);
}
