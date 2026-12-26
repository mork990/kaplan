uniform sampler2D skyTex;
vec3 nightSky(vec3 d){
 float z=clamp(d.z,0.,1.);
 vec3 s=textureLod(skyTex,vec2(atan(d.x,d.y)*.15915494+.17,.5-asin(z)*.31831),0.).rgb;
 float cloud=smoothstep(.50,.93,s.r/max(s.b,.05))*smoothstep(.0,.10,z);
 vec3 c=mix(vec3(.0056,.0054,.0074),vec3(.0014,.0020,.0042),pow(z,.45));
 c+=vec3(.021,.0134,.0076)*exp(-z*6.5)+vec3(.012,.0084,.0058)*exp(-z*19.);
 vec3 lit=vec3(.0135,.0102,.0088)*(.35+.95*s.r)*(1.-.45*z);
 return mix(c,lit,cloud*.72);
}
