in vec3 P;in vec2 uv,q_;flat in vec3 F_,R_;flat in vec4 top,low;flat in vec2 mean;flat in float foot,seed;
uniform highp sampler2DArray people_;uniform float ground,cover,warmth;out vec4 color;
void main(){
 if(ground>1.5){float r=dot(q_,q_);color=vec4(vec3(1.,.97,.91)*seed*(16.*exp(-r*22.)+2.6*max(0.,exp(-r*4.5)-.0111)),0.);return;}
 if(ground>.5){float r=length(q_);color=vec4(vec3(1.-.62*pow(max(0.,1.-r),1.4)),1.);return;}
 vec4 s=texture(people_,vec3(uv,0.)),m=texture(people_,vec3(uv,1.));float a=s.a;if(a<(cover>.5?.12:.5))discard;if(mirrorPass>.5&&P.z<meanZ+.02)discard;
 vec3 alb=s.rgb/a;alb*=alb;m/=a;vec2 t=clamp(m.rg*2.-1.,-1.,1.);vec3 n=normalize(F_*sqrt(max(.04,1.-dot(t,t)))+R_*t.x+vec3(0.,0.,t.y));
 float g=dot(alb,vec3(.25,.65,.1));alb=mix(alb,lin(top.rgb)*clamp(pow(g/max(mean.x,.004),.8),.12,2.)*.85,clamp(m.b,0.,1.)*top.a);alb=mix(alb,lin(low.rgb)*clamp(pow(g/max(mean.y,.004),.8),.12,2.)*.85,clamp(m.a,0.,1.)*low.a);
 vec3 c,d;probe(P,n,c,d);vec3 all_=c;float open=mix(.34,1.,smoothstep(.1,1.6,P.z-foot));c*=open;
 vec3 E=fall(c,d,n)+all_*vec3(1.04,.98,.92)*(.15+.11*(.5-.5*n.z))*open+flashers(P,n,.25);vec3 L=alb*E*.82;
 vec3 V=normalize(P-eye);float rim=pow(1.-clamp(dot(F_,n),0.,1.),3.);L+=rim*c*.05*(.5+.5*n.z);
 float dist=distance(P,eye),fog=1.-exp(-pow(dist*.00105,1.5));if(!(dot(L,vec3(1.))<1e6))L=vec3(0.);
 color=vec4(min(mix(L*expo,vec3(.0125,.0092,.0078)*expo,fog),vec3(40.)),cover>.5?clamp((a-.5)/max(fwidth(a),.02)+.5,0.,1.):1.+warmth*(P.z-foot>1.42?.95:.60));
}
