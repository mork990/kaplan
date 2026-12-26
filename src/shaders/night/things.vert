// vehicles and trees: one mesh each, placed and stretched per copy
layout(location=0)in vec3 p;layout(location=1)in vec2 pa;layout(location=2)in vec4 nn;layout(location=3)in vec2 tuv;layout(location=4)in vec4 at;layout(location=5)in vec4 how;
uniform float size,tick,skin;uniform vec2 tilt;   // tilt.x above 5: each copy leans its own way, given in how.zw; at: place and width; how: cos, sin, height, power or seed
out vec3 P,N;out vec2 uv;flat out float part,power;flat out vec3 foot;flat out vec2 way;out float ao;
void main(){
 part=pa.x;ao=pa.y/255.;foot=at.xyz;way=how.xy;uv=tuv*8.;power=how.w;vec3 q=p*size,n=nn.xyz;vec2 lean=tilt;float up_=how.z;if(tilt.x>5.){lean=how.zw;up_=1.;}q=vec3(q.xy*at.w,q.z*up_);n=vec3(n.xy/at.w,n.z/up_);
 if(part>16.5&&part<17.5){float a=tick*39.,k=q.x+.1;q.xy=vec2(k*cos(a)-q.y*sin(a)-.1,k*sin(a)+q.y*cos(a));}
 mat2 r=mat2(how.x,how.y,-how.y,how.x);P=vec3(at.xy+r*q.xy,at.z+q.z+dot(lean,r*q.xy));N=vec3(r*n.xy,n.z);
 if(part>19.5&&part<28.5){float h=max(0.,q.z-1.5);vec2 g=vec2(sin(tick*1.1+at.x*.3+q.y*.6),cos(tick*.9+at.y*.4+q.x*.6))+.5*vec2(sin(tick*3.1+q.x*2.+how.w*9.),cos(tick*2.7+q.z*2.))*step(20.5,part);P.xy+=g*h*.0065;}
 vec3 v=P-eye;gl_Position=vec4(dot(v,side)/coeff.x,dot(v,up)/coeff.y,dot(v,front)*1.00025-.24,dot(v,front));
}
