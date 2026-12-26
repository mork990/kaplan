// Skinned, instanced people. Bone matrices for every frame of every clip sit in a texture.
layout(location=0)in vec3 p;layout(location=1)in vec2 pa;layout(location=2)in vec4 nn;layout(location=3)in vec2 tuv;layout(location=4)in vec4 bj;layout(location=5)in vec4 bw;
layout(location=6)in vec4 iPos;layout(location=7)in vec4 iAnim;layout(location=8)in uvec3 iLook;      // place and turn; pictures of the clip, body, size; colours of the clothes, twelve bytes
uniform highp sampler2DArray bones;uniform float tick;uniform vec2 wind;
uniform vec4 who[BODIES],look[BODIES];      // of each body: the hinge of the jaw and its picture; how light its clothes are, how large it is
flat out float layer;flat out vec2 mean;
vec4 four(uint v){return vec4(uvec4(v,v>>8,v>>16,v>>24)&255u)/255.;}
out vec3 P,N,M;out vec2 uv;flat out float part,seed,kid;flat out vec4 top_,low_,hair_;out float ao;flat out float foot;
mat4x3 bone(float f){
 ivec4 j=ivec4(bj+.5)*3;int r=int(f),b=int(iAnim.z);vec4 A=vec4(0.),B=vec4(0.),C=vec4(0.);
 for(int i=0;i<4;i++){float w=bw[i];if(w<.004)continue;A+=w*texelFetch(bones,ivec3(j[i],r,b),0);B+=w*texelFetch(bones,ivec3(j[i]+1,r,b),0);C+=w*texelFetch(bones,ivec3(j[i]+2,r,b),0);}
 return mat4x3(vec3(A.x,B.x,C.x),vec3(A.y,B.y,C.y),vec3(A.z,B.z,C.z),vec3(A.w,B.w,C.w));
}
void main(){
 int id_=int(iAnim.z);vec3 jaw=who[id_].xyz;float grow=look[id_].z;layer=who[id_].w;mean=look[id_].xy;vec4 iTop=four(iLook.x),iLow=four(iLook.y),iHair=four(iLook.z);
 kid=iAnim.w<.8?1.:0.;part=pa.x;ao=pa.y/255.;foot=iPos.z-(iHair.z>.985?1.5:0.);uv=tuv;seed=iHair.w*255.;top_=iTop;low_=iLow;hair_=iHair;
 vec3 q=part<9.5?p*SPAN*grow+vec3(0.,0.,1.):p;
 // faces are alive: lids close now and then, and the jaw follows speech or a chant shared by the whole crowd
 if(jaw.z>0.&&part<6.5){
  float s=seed,a=iTop.w,b=fract(tick*(.19+.13*fract(s*.713))+s*.377),blink=smoothstep(0.,.013,b)*(1.-smoothstep(.020,.045,b)),t=tick*6.2832,say=0.;
  if(a>.02){say=a<.55?clamp(.10+.55*sin(t*1.9+s)*sin(t*2.7+s*2.)+.35*sin(t*.31+s*3.),0.,1.)*.10:clamp(.15+sin(t*1.05+.5*fract(s*.31))*.75+.35*sin(t*2.1+s),0.,1.)*mix(.09,.165,a);}
  for(int i=0;i<4;i++){int j=int(bj[i]+.5);if(j==6){float r=say*bw[i];vec2 v=q.xz-jaw.xz;q.xz=jaw.xz+vec2(v.x*cos(r)+v.y*sin(r),v.y*cos(r)-v.x*sin(r));}else if(j==7||j==8)q+=min(1.,bw[i]*1.35)*blink*vec3(.0024,0.,-.0108);}
 }
 // no two alike: width of the skull and the jaw, height of the face, nose, chin, belly; all from the seed
 if(jaw.z>0.&&part<6.5){
  if(iAnim.w<.8){      // a child: a short lower face, large eyes, a button nose, round cheeks, and a head that is large for the body
   vec3 o=q-vec3(jaw.x,0.,jaw.z);float f=smoothstep(.02,.075,o.x),h=smoothstep(-.10,-.045,o.z);
   for(int i=0;i<2;i++){vec2 e=vec2(o.y-(i==0?.0325:-.0325),o.z-.071);float w=exp(-dot(e,e)/.00042)*f;q.y+=e.x*.34*w;q.z+=e.y*.40*w;}
   q.x-=f*.0125*exp(-pow(o.y/.0135,2.)-pow((o.z-.034)/.021,2.));q.x-=f*.006*exp(-pow((o.z-.098)/.016,2.));      // nose, brow
   q.x+=f*.004*exp(-pow((abs(o.y)-.036)/.018,2.)-pow((o.z-.020)/.022,2.));q.y*=1.+.07*h*exp(-pow((o.z-.018)/.030,2.))-.10*h*smoothstep(-.005,-.055,o.z);
   if(o.z<.071)q.z+=h*(.071-o.z)*.21;q.x-=f*h*.006*smoothstep(-.02,-.05,o.z);
   vec3 c=q-vec3(jaw.x-.03,0.,jaw.z-.055);q+=c*.30*smoothstep(-.03,.035,c.z);
   float sh=smoothstep(.16,.24,abs(q.y))*0.;q.y*=1.-.07*smoothstep(-.10,-.16,o.z)*smoothstep(-.62,-.45,o.z);}
  vec4 u=fract(seed*vec4(.6180,.7549,.5698,.3247)+vec4(.13,.41,.77,.29))-.5;vec3 o=q-vec3(jaw.x,0.,jaw.z);float h=smoothstep(-.085,-.02,o.z);
  float low=1.-smoothstep(-.02,.07,o.z);q.y*=1.+h*(.13*u.x+.16*u.y*low);q.z+=h*max(o.z+.03,0.)*.13*u.z;q.x+=h*(o.x-.03)*.09*u.w;
  float mid=exp(-pow(o.y/.017,2.));q.x+=step(.06,o.x)*(mid*exp(-pow((o.z-.036)/.020,2.))*(.006*u.y-.0025)+exp(-pow(o.y/.026,2.)-pow((o.z+.050)/.020,2.))*.011*u.x);q.y+=step(.07,o.x)*sign(o.y)*exp(-pow((abs(o.y)-.012)/.010,2.)-pow((o.z-.030)/.014,2.))*.005*u.w;
  float fat=max(0.,u.z+u.w)*(1.-smoothstep(.17,.25,abs(q.y)));float bz=exp(-pow((o.z+.55)/.17,2.));q.x+=bz*fat*.075*smoothstep(-.02,.09,q.x);q.y*=1.+bz*fat*.14;
 }
  // kippot and caps sit on the hair, not in it
 if(part>3.5&&part<5.5)q+=normalize(nn.xyz)*(part<4.5?.013:.007);
 mat4x3 m=bone(iAnim.x);float bl=fract(iAnim.z);if(bl>.003)m=m*(1.-bl)+bone(iAnim.y)*bl;
 float cy=cos(iPos.w),sy=sin(iPos.w),sc=iAnim.w;mat2 R=mat2(cy,sy,-sy,cy);
 vec3 n;M=q;
 if(part>9.7&&part<10.5){
  // flag cloth: hangs from the pole and flies with the wind
  vec3 a=m*vec4(0.,0.,p.z,1.);a.xy=R*a.xy;vec3 ax=mat3(m[0],m[1],m[2])*vec3(0.,0.,1.);ax.xy=R*ax.xy;
  float t=tick*(2.3+.4*fract(seed*.37))+seed,s=p.x;vec2 wd=normalize(wind+.25*vec2(sin(t*.31),cos(t*.27)));
  float w1=sin(s*5.2-t*3.1+p.z*1.6),w2=sin(s*9.4-t*4.7-p.z*2.3);vec2 sd=vec2(-wd.y,wd.x);
  vec3 dir=normalize(vec3(wd,-.30-.12*sin(t*.6)));dir=normalize(dir-ax*dot(dir,ax)*.7);
  a+=dir*s*.96+vec3(sd,0.)*(w1*.085+w2*.035)*s*1.5+vec3(0.,0.,-.05*s*s+.02*w2*s);
  float dw=(cos(s*5.2-t*3.1+p.z*1.6)*.44+cos(s*9.4-t*4.7-p.z*2.3)*.33)*1.5*s;n=normalize(cross(ax,dir)+dir*dw*.9);
  P=a*sc+iPos.xyz;N=n;
 }else{
  vec3 a=m*vec4(q,1.);n=mat3(m[0],m[1],m[2])*nn.xyz;a.xy=R*a.xy;n.xy=R*n.xy;P=a*sc+iPos.xyz;N=n;
 }
 if(part>3.5&&part<4.5&&hair_.z<.02||part>4.5&&part<5.5&&mod(hair_.y*255.+.5,120.)<6.)P=vec3(0.,0.,-1e4);
 vec3 e=P-eye;float z=dot(e,front);gl_Position=vec4(dot(e,side)/coeff.x,dot(e,up)/coeff.y,z*1.00025-.24,z);
}
