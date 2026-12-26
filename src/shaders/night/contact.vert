// soft shadow under every person, stretched away from the lamp that lights them
layout(location=0)in vec2 q;layout(location=1)in vec4 iPos;layout(location=2)in vec4 s;
uniform float kind;out vec2 k;flat out float str;
void main(){
 vec2 dir=s.xy;float len=length(dir);dir=len>1e-3?dir/len:vec2(1.,0.);vec2 sd=vec2(-dir.y,dir.x);
 float big=1.+iPos.w,L=mix(.34*big,s.z+.3*iPos.w,kind),W=mix(.34,.27+.05*s.z,kind)*big;k=q;str=mix(.62,s.w,kind);
 vec2 g=kind>.5?dir*(q.x*.5+.5)*L*1.12-dir*.10+sd*q.y*W*(1.+.35*(q.x*.5+.5)):q*vec2(L,W);
 vec3 P=vec3(iPos.xy+g,iPos.z+.02);vec3 e=P-eye;float z=dot(e,front);gl_Position=vec4(dot(e,side)/coeff.x,dot(e,up)/coeff.y,z*1.00025-.24-.012*z,z);
}
