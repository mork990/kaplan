
in vec2 uv;
uniform highp sampler2D source;
uniform highp sampler2D depthField;
uniform vec2 px;
uniform float dusk;
out vec4 frag;
float luma(vec3 rgb){return dot(rgb,vec3(.23,.65,.12));}
float linearZ(vec2 q){return .12/max(.0001,1.000125-texture(depthField,q).r);}
float occlusion(float d,vec2 v,float radius){
 float a=d-linearZ(uv+v);
 float b=d-linearZ(uv-v);
 float v1=smoothstep(.014,.13,a/radius)*(1.-smoothstep(.22,1.28,a/radius));
 float v2=smoothstep(.014,.13,b/radius)*(1.-smoothstep(.22,1.28,b/radius));
 return (v1+v2)*smoothstep(.018,.18,(a+b)/radius);
}
void main(){
 vec3 c=textureLod(source,uv,0.).rgb;
 vec3 left=textureLod(source,uv-vec2(px.x,0.),0.).rgb;
 vec3 right=textureLod(source,uv+vec2(px.x,0.),0.).rgb;
 vec3 up=textureLod(source,uv+vec2(0.,px.y),0.).rgb;
 vec3 down=textureLod(source,uv-vec2(0.,px.y),0.).rgb;
 vec2 grad=vec2(luma(right-left),luma(up-down));
 float edge=smoothstep(.045,.26,length(grad));
 vec2 perp=vec2(-grad.y,grad.x)/max(.01,length(grad))*px*.65;
 vec3 average=.5*(textureLod(source,uv-perp,0.).rgb+textureLod(source,uv+perp,0.).rgb);
 c=mix(c,average,edge*.81);
 vec3 s=textureLod(source,uv,1.4).rgb;
 vec3 m=textureLod(source,uv,2.9).rgb;
 vec3 l=textureLod(source,uv,4.7).rgb;
 vec3 wide=textureLod(source,uv,6.).rgb;
 float d=linearZ(uv);
 if(d<46.){
  float r=clamp(.23/d,.006,.025);
  vec2 v=px*r/px.y;
  float ao=occlusion(d,v*vec2(.25,.06),.31)+occlusion(d,v*vec2(-.07,.29),.35)+occlusion(d,v*vec2(.56,.53),.84)+occlusion(d,v*vec2(.81,-.54),.88);
  c*=1.-min(.5,ao*.128);
 }
 c+=.14*(c-s)*(1.-edge);
 vec3 haze=max(m-.38,0.)*.25+max(l-.28,0.)*.26+max(wide-.2,0.)*.17;
 c+=haze*(.45+.55*dusk);
 vec3 warm=vec3(1.056,1.013,.97);
 vec3 cold=vec3(.72,.888,1.06);
 float lum=luma(c);
 c*=mix(cold,warm,smoothstep(.09,.54,lum));
 c=mix(vec3(luma(c)),c,.944);
 c=(c-.215)*1.077+.215;
 c+=vec3(.008,.015,.027)*(1.-smoothstep(.03,.27,lum));
 vec2 corner=uv*2.-1.;
 c*=1.-.102*pow(dot(corner,corner),1.65);
 c=max(vec3(0.),c);
 c=min(c,vec3(.785))+.215*(1.-exp(-max(c-.785,0.)*5.28));
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 frag=vec4(c+.014*(grain-.5),1.);
}