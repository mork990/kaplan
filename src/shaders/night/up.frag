uniform sampler2D src;uniform vec2 px;in vec2 uv;out vec4 color;
void main(){vec3 s=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7853982+.39;s+=textureLod(src,uv+vec2(cos(a),sin(a))*px*1.6,0.).rgb;}color=vec4(s*.125,1.);}
