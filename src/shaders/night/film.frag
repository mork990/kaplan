// lens and film: glare, contact darkening, tone curve, grain
uniform sampler2D src,glare;uniform highp sampler2D depthField;uniform vec2 px;uniform float tick,focus,ev;in vec2 uv;out vec4 frag;
float Z(vec2 q){return .24/max(.00005,1.00025-(texture(depthField,q).r*2.-1.));}
float luma(vec3 c){return dot(c,vec3(.23,.67,.10));}
vec3 curve(vec3 x){x=max(x,0.);return clamp((x*(2.45*x+.016))/(x*(2.36*x+.60)+.130),0.,1.);}
vec3 look(vec3 c){c=curve(c*1.04*ev);return c;}
void main(){
 vec3 c=textureLod(src,uv,0.).rgb;
 // raising the tablet pulls focus: the street behind it goes soft
 bool held=texture(depthField,uv).r<.0201;float blur=held?0.:focus*smoothstep(.4,2.5,Z(uv));
 if(blur>.02){vec3 s=min(textureLod(src,uv,1.).rgb,vec3(7.));float ws=1.,spin=6.283*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),R=blur*7.5/(px.y*420.),lod=clamp(log2(max(1.,R*.42)),0.,2.5);
  // open aperture: 36 taps on a spiral, turned per pixel, read from a shrunken picture so points of light become discs
  for(int i=1;i<37;i++){float a=float(i)*2.39996+spin,r=sqrt(float(i)/36.);vec2 q=uv+vec2(cos(a),sin(a))*r*px*R;if(texture(depthField,q).r<.0201)continue;vec3 t=min(textureLod(src,q,lod).rgb,vec3(7.));float w=1.+.5*luma(t);s+=t*w;ws+=w;}c=s/ws;}
 float l=luma(c);
 // smooth stair-steps left by very bright edges
 vec3 a=min(textureLod(src,uv+vec2(px.x,0.),0.).rgb,vec3(4.)),b=min(textureLod(src,uv-vec2(px.x,0.),0.).rgb,vec3(4.)),e=min(textureLod(src,uv+vec2(0.,px.y),0.).rgb,vec3(4.)),f=min(textureLod(src,uv-vec2(0.,px.y),0.).rgb,vec3(4.));
 vec2 gr=vec2(luma(look(a))-luma(look(b)),luma(look(e))-luma(look(f)));float edge=smoothstep(.10,.45,length(gr));vec2 pp=vec2(-gr.y,gr.x)/max(.01,length(gr))*px*.7;
 vec3 along=.5*(look(textureLod(src,uv+pp,0.).rgb)+look(textureLod(src,uv-pp,0.).rgb));
 float d=Z(uv);float ao=0.;
 // corners and contacts: eight looks around the point, turned per pixel so no ring shows
 if(d<34.&&!held&&blur<.4){float r=clamp(.21/d,.004,.045),turn=6.283*fract(52.9829*fract(dot(gl_FragCoord.xy+fract(tick*7.)*vec2(47.,17.),vec2(.06711,.00584))));vec2 v=vec2(px.x/px.y,1.)*r;float gx=Z(uv+vec2(px.x,0.))-Z(uv-vec2(px.x,0.)),gy=Z(uv+vec2(0.,px.y))-Z(uv-vec2(0.,px.y));vec2 slope=clamp(vec2(gx/px.x,gy/px.y)*.5,-d*14.,d*14.);
  for(int i=0;i<8;i++){float a=turn+float(i)*2.39996;vec2 q=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/8.)*v;float e=d+dot(slope,q)-Z(uv+q);ao+=smoothstep(.012+.0025*d,.09+.004*d,e)*(1.-smoothstep(.22,.55,e));}ao*=.55;}
 vec3 bl=textureLod(glare,uv,0.).rgb;
 float dark=1.-min(.58,ao*.17);
 vec3 h=c*dark+bl*.16;vec3 o=look(h);o=mix(o,along*dark+bl*.07,edge*.55*(1.-blur));
 // night film: cool shadows, neutral skin, warm lamps left alone
 float y=luma(o);o=mix(o,o*vec3(.86,.97,1.16),.70*(1.-smoothstep(.01,.22,y)));o=mix(o,o*vec3(1.035,1.0,.955),smoothstep(.10,.60,y));o=mix(vec3(y),o,1.07);o=max(o,0.);o=mix(o,o*o*(3.-2.*o),.22);      // deeper blacks, richer colour, like a good phone at night
 o=pow(o,vec3(1./2.2));vec2 q=uv*2.-1.;o*=1.-.13*pow(dot(q,q)*.5,1.5);
 float g=fract(52.9829*fract(dot(gl_FragCoord.xy+fract(tick*7.)*vec2(47.,17.),vec2(.06711,.00584))))-.5;
 float g2=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23))+fract(tick)*61.)*43758.5)-.5;
 frag=vec4(o+g2*.026*(1.-.6*y)+g*.004,1.);
}
