// hands and tablet, placed relative to the eye with their own lens
layout(location=0)in vec3 p;layout(location=1)in vec2 pa;layout(location=2)in vec4 nn;layout(location=3)in vec2 tuv;
uniform mat3 turn;uniform vec3 off;uniform vec2 lens;uniform vec4 fitg;  // fitg: mirror, slide, quarter turn, -
out vec3 L,N,W;out vec2 uv;flat out float part;out float ao;
void main(){
 part=pa.x;ao=pa.y/255.;uv=tuv*8.;vec3 q=p*.5,n=nn.xyz;
 if(fitg.z>.5){q=vec3(-q.y,q.x,q.z);n=vec3(-n.y,n.x,n.z);}
 q.x=q.x*fitg.x+fitg.y;n.x*=fitg.x;L=q;
 vec3 v=turn*q,m=turn*n;float d=off.z-v.z;v.xy+=off.xy;
 N=side*m.x+up*m.y-front*m.z;W=normalize(side*v.x+up*v.y+front*d);
 gl_Position=vec4(v.x/lens.x,v.y/lens.y,d*1.00025-.24,d);
}
