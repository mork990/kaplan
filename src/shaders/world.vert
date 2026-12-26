layout(location=0)in vec3 pos;uniform vec4 transformXY,walkPose;uniform vec2 axisDir;uniform vec2 pivot;uniform float tick;layout(location=1)in vec2 uv;layout(location=2)in vec4 nt;layout(location=3)in vec3 rgb;layout(location=4)in float pose;
out vec3 materialPos;out vec3 P,N,C;out vec2 U;flat out float T;
void main(){P=pos;materialPos=pos;U=uv/256.;N=nt.xyz/127.;T=nt.w;C=rgb/255.;vec4 m=transformXY;mat2 rot=mat2(m.x,m.y,-m.y,m.x);
 if(walkPose.y>0.){
  float scale=walkPose.y;
  vec2 normalDir=vec2(-axisDir.y,axisDir.x);
  vec2 delta=(P.xy-pivot)/scale;
  float across=dot(delta,normalDir);materialPos=vec3(dot(delta,axisDir),across,(P.z-walkPose.z)/scale);
  vec2 xz=vec2(dot(delta,axisDir),(P.z-walkPose.z)/scale);
  float k=(T>=53.||T==12.)?0.:round(U.x),limb=abs(k),phase=walkPose.x,ang=phase+step(k,-.1)*3.141593;
  float cycle=fract(ang*.15915494);
  float swing=smoothstep(.5,1.,cycle);
  float bob=.033*cos(phase*2.);
  float footX=cycle<.5?.365-1.46*cycle:mix(-.365,.365,swing);
  float footZ=cycle<.5?0.:.142*sin(swing*3.141593);
  float hipZ=.9-bob*.59;
   bool idle=phase< -90.;if(idle){footX=.011;footZ=.0;hipZ=.911;ang=1.57;phase=1.57;}
  if(limb>=1.&&limb<=3.){
   vec2 hip=vec2(0.,hipZ);
   vec2 ankle=vec2(footX,.091+footZ);
   vec2 difference=ankle-hip;
   vec2 knee=.5*(hip+ankle)+normalize(vec2(-difference.y,difference.x))*sqrt(max(.00001,.443*.443-.25*dot(difference,difference)));
   if(idle)knee=.5*(hip+ankle)+vec2(.029,0.);if(limb==1.)xz=mix(hip,knee,(.9-xz.y)/.45)+vec2(xz.x-.011,0.);
   if(limb==2.)xz=mix(knee,ankle,(.45-xz.y)/.348)+vec2(xz.x-.011,0.);
   if(limb==3.)xz+=vec2(footX,footZ);
  }else{
   xz.y-=.904-hipZ;
   if(limb>=4.&&limb<7.){
    float gesture=floor(-walkPose.x-100.+.02);
    float life=tick+3.4*pivot.x+.9*pivot.y;
    float cycleA=sin(life*1.22+sin(life*.56));
    float customA=-1.;
    float customB=0.;
    if(idle&&gesture>=1.){
      if(gesture==1.&&k>0.){customA=.12;customB=.82;}
      if(gesture==2.&&k<0.){customA=.15+.38*(.5+.5*cycleA);customB=.72+.52*cos(life*1.54);}
      if(gesture==3.&&k>0.){customA=.38+.57*(cycleA*.5+.5);customB=1.77+.125*cos(life*1.12);}
      if(gesture==4.&&k>0.){customA=.23+.16*cos(life*2.09);customB=2.33;across-=.154*smoothstep(.12,.33,1.12-xz.y);}
      if(gesture==5.&&k<0.){customA=1.48+.93*sin(life*1.32);customB=.41+.174*sin(life*3.23);}
      if(gesture==6.){customA=.06;customB=1.24;across*=1.-.85*smoothstep(.08,.3,1.12-xz.y);}
      if(gesture==7.&&k>0.){customA=.04;customB=2.55;across*=1.-.46*smoothstep(.08,.3,1.12-xz.y);}
    }
    float a=customA>=0.?customA:-.405*cos(ang);
    vec2 shoulder=vec2(0.,1.36-(.904-hipZ));
    if(limb==5.){
     vec2 elbow=vec2(.021,1.11-(.904-hipZ));
     float a2=customA>=0.?customB:.16+.122*sin(ang);
     xz=mat2(cos(a2),sin(a2),-sin(a2),cos(a2))*(xz-elbow)+elbow;
    }
    xz=mat2(cos(a),sin(a),-sin(a),cos(a))*(xz-shoulder)+shoulder;
   }else{
    xz.x+=across*.096*cos(phase)*smoothstep(.86,1.31,xz.y);
    across+=.025*sin(phase);
   }
  }
  if(idle&&limb!=9.&&T!=12.&&T!=58.&&T!=59.&&T!=60.){
     float localTime=tick+sin(pivot.x*67.5)*13.1+dot(transformXY.zw,vec2(.3,.2));
     float breathe=sin(localTime*1.89);
     xz.y+=.006*breathe*smoothstep(.94,1.33,xz.y);
     xz.x+=.007*breathe*smoothstep(.87,1.4,xz.y);
     float glance=(.21*sin(localTime*.775)+.31*cos(localTime*.462))*smoothstep(1.446,1.478,xz.y)*(1.-smoothstep(1.84,2.02,xz.y));
     float c0=cos(glance),s0=sin(glance);
     vec2 head=mat2(c0,s0,-s0,c0)*vec2(xz.x,across);xz.x=head.x;across=head.y;
   }
   P.xy=pivot+scale*(axisDir*xz.x+normalDir*across);
  P.z=walkPose.w+scale*xz.y;
 }
 if(walkPose.y< -7.){
 float k=round(U.x),t=walkPose.x;
 if(walkPose.y< -8.5){
  float bob=.018*sin(t*2.);
  if(k>0.&&k<=4.){
   float u=fract(t*.159154943+(k==1.?.5:k==2.?0.:k==3.?.25:.75));
   float f=clamp((1.114-P.z)/.94,0.,1.);
   float stride=u<.61?.54-u/.61:sin(((u-.61)/.39-.5)*3.14159)*.5+.04;
   float lift=u<.61?0.:sin((u-.61)/.39*3.14159);
   P.x+=stride*.291*f+sin(f*3.14159)*lift*(k>2.?-.125:.131);
   P.z+=.143*lift*f+bob*(1.-f);
  }else{
   if(k==5.){P.x+=.108*(1.45-P.z)*sin(t*.65);P.y+=.163*(1.45-P.z)*sin(t*.72);}
   if(k==6.)P.z+=.055*sin(t+1.)*max(0.,(P.x-.99)*1.75);
   P.z+=k==7.?.027*sin(t*2.):bob;
  }
 }
 P.z+=walkPose.z+dot(P.xy,axisDir);
}else if(walkPose.y<0.){
  if(walkPose.x>0.){
   float cycle=pose*2.06+walkPose.x;
   float weight=smoothstep(.0,.7,P.z);
   P.z+=weight*.027*sin(cycle*2.);
   P.xy+=vec2(.036,.052)*weight*sin(cycle);
  }
  P.z+=walkPose.z;
 } P.xy=rot*(P.xy-pivot)+pivot+m.zw;N.xy=rot*N.xy;
 if(pose>0.){
  float id=floor(pose/16.);float w=mod(pose,16.)/15.;
  float t=id*5.31+tick*(.81+.046*id);
  P.x+=.042*w*sin(t)+.015*w*sin(t*2.13);
  P.y+=.028*w*cos(t*.88); P.z+=.011*w*sin(t*2.26);
 }
 if(T==12.){float f=sin(tick*3.2+P.x*.53+P.y*.82+U.x*7.1);P.y+=.149*U.x*f;P.z+=.061*U.x*f;P.x+=.073*U.x*sin(tick*1.54+P.x);}
 vec3 a=P-eye;float z=dot(a,front);gl_Position=vec4(dot(a,side)/coeff.x,dot(a,up)/coeff.y,z*1.00025-.24,z);if(eye.z>230.)gl_Position=vec4(dot(a,side)/coeff.x/eye.z,dot(a,up)/coeff.y/eye.z,z/552.-1.,1.);}