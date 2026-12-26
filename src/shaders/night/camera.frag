// a cheap camera: hard tone curve, little colour, noise, scan lines; written upside down for the page
uniform sampler2D src;uniform float tick,warm;in vec2 uv;out vec4 frag;
void main(){vec2 q=vec2(uv.x,1.-uv.y);
 if(warm>.5){vec2 e=vec2(1./480.,1./270.);vec4 a=textureLod(src,q,0.);float h=clamp(a.a-1.,0.,2.),b=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?1.:-1.,i==0||i==2?1.:-1.)*e*1.2;b+=.25*clamp(textureLod(src,q+o,0.).a-1.,0.,2.);}
  float y=dot(a.rgb,vec3(.3,.6,.1));y=.13+.30*pow(clamp(y*1.9,0.,1.),.40);h=max(h*.75,b);y=mix(y,1.,clamp(h*1.05,0.,1.));vec2 p=q*2.-1.;float g=fract(sin(dot(gl_FragCoord.xy+fract(tick)*91.,vec2(12.98,78.23)))*43758.5)-.5;y+=g*.055;y*=.975+.025*sin(gl_FragCoord.y*3.1416);y*=1.-.25*pow(dot(p,p)*.5,1.6);frag=vec4(vec3(y)*vec3(.97,1.,.99),1.);return;}
vec2 p=q*2.-1.;q=.5+.5*p*(1.-.035+.035*dot(p,p));vec3 c=textureLod(src,q,0.).rgb;vec2 e=vec2(1./480.,1./270.);c=c*1.7-.175*(textureLod(src,q+vec2(e.x,0.),0.).rgb+textureLod(src,q-vec2(e.x,0.),0.).rgb+textureLod(src,q+vec2(0.,e.y),0.).rgb+textureLod(src,q-vec2(0.,e.y),0.).rgb);
 c=max(c,0.)*1.25;c=clamp(c*(2.5*c+.03)/(c*(2.43*c+.59)+.14),0.,1.);float y=dot(c,vec3(.25,.65,.1));c=mix(vec3(y),c,.72)*vec3(.94,1.02,1.);c=pow(c,vec3(1./2.2));
 float g=fract(sin(dot(gl_FragCoord.xy+fract(tick)*91.,vec2(12.98,78.23)))*43758.5)-.5;c+=g*.075*(1.-.7*y);c*=.96+.04*sin(gl_FragCoord.y*3.1416);c*=1.-.28*pow(dot(p,p)*.5,1.6);frag=vec4(c,1.);}
