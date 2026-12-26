in vec3 tint;out vec4 color;
void main(){
 vec2 q=gl_PointCoord-.5;
 float f=length(q);float a=(exp(-f*9.)*.9+exp(-f*39.)*.78+.112*exp(-abs(q.y)*120.-abs(q.x)*8.))*(1.-smoothstep(.34,.5,f));
 color=vec4(tint*a,0.);
}