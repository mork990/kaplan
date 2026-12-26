in vec2 k;flat in float str;uniform float kind;out vec4 color;
void main(){float a;if(kind>.5){float u=clamp(k.x*.5+.5,0.,1.);a=(1.-smoothstep(.25+.35*u,1.,abs(k.y)))*smoothstep(0.,.10,u)*pow(max(1.-u,1e-4),.75);}else{float r=dot(k,k);a=exp(-r*3.2)*(1.-smoothstep(.7,1.,r));}color=vec4(vec3(clamp(1.-a*str,0.,1.)),1.);}
