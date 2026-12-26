in vec2 q;in float age,fire,sd;uniform vec3 lit;uniform float expo,tick,big;out vec4 color;
float hs(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
void main(){
 float r=length(q);if(r>1.)discard;
 if(fire>.5&&big<0.){float g=exp(-r*r*5.)*(1.-r);color=vec4(mix(vec3(1.,.10,.05),vec3(1.,.55,.42),step(.9,g))*g*-big*2.4*expo,0.);return;}
 if(fire>.5){float n=ns(vec2(q.x*2.2+sd*9.,q.y*1.8-tick*3.4)),f=smoothstep(.15,.75,(1.-abs(q.x)*(1.2+q.y))*(.75-.5*q.y)*(.45+.9*n));color=vec4(vec3(1.,.36,.07)*f*2.6*expo,f*.2);return;}
 vec2 u=q*1.5+sd*17.;float n=.55*ns(u*1.6+tick*.10)+.30*ns(u*3.7-tick*.13)+.15*ns(u*8.1);
 float body=smoothstep(1.,.15,r+(n-.5)*.75),a=body*smoothstep(0.,.10,age)*pow(1.-age,1.25)*.50;
 vec3 c=lit*(.55+.75*n)*mix(1.25,.9,age)*(big>0.?.42:1.)+vec3(.55,.17,.04)*(big>0.?.26:.09)*pow(1.-age,big>0.?6.:9.);if(big<0.){a*=.62;c=lit*(.6+.7*n)+vec3(1.15,.10,.055)*-big*(.10+1.5*pow(1.-age,4.));}color=vec4(c*expo*a,a);
}
