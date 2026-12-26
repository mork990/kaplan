uniform sampler2D src;uniform vec2 px;uniform float first;in vec2 uv;out vec4 color;
vec3 g(vec2 o){vec3 c=textureLod(src,uv+o*px,0.).rgb;if(first>.5){float m=max(c.r,max(c.g,c.b));c*=max(0.,m-.75)/max(m,.001);c/=1.+.06*m;}return c;}
void main(){color=vec4(g(vec2(0.))*.25+(g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))*.125+(g(vec2(2.,0.))+g(vec2(-2.,0.))+g(vec2(0.,2.))+g(vec2(0.,-2.)))*.0625,1.);}
