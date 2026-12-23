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
