in vec2 q;flat in float kind,sd;in float way,age,len_;uniform vec3 lit;uniform float expo,tick,power;out vec4 color;
float hs(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
void main(){
 if(kind<.5){      // the stream: solid at the mouth, torn into strands and drops on the way
  float s=way*len_,flow=s-tick*19.,n=.6*ns(vec2(q.x*3.1+9.,flow*1.5))+.4*ns(vec2(q.x*8.+3.,flow*4.7)),edge=1.-smoothstep(.35,1.,abs(q.x)+(n-.5)*mix(.2,1.3,way));
  float a=edge*mix(.86,.52,way)*mix(1.,smoothstep(.16,.62,n),way*.9)*power;vec3 c=lit*(1.05+1.15*pow(n,2.))*mix(1.25,1.,way);color=vec4(c*expo*a,a);return;}
 float r=length(q);if(r>1.)discard;
 if(kind<1.5){vec2 u=q*4.2+sd*19.;float n=ns(u+age*2.),d=smoothstep(.52,.80,n*(1.18-r*.7)),a=(d*.85+.20*smoothstep(1.,.2,r))*(1.-age)*smoothstep(0.,.06,age)*power;color=vec4(lit*1.35*expo*a,a);return;}
 float n=.6*ns(q*1.7+sd*11.+tick*.2)+.4*ns(q*4.1-tick*.3),a=smoothstep(1.,.1,r+(n-.5)*.6)*smoothstep(0.,.15,age)*pow(1.-age,1.4)*.20*power;color=vec4(lit*1.1*expo*a,a);
}
