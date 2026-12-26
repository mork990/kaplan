uniform sampler2D skyTex;
vec3 skyLayer(vec3 d){
 vec2 u=vec2(atan(d.x,d.y)*.15915494+.592,.5-asin(clamp(d.z,-1.,1.))*.31831);
 vec3 s=textureLod(skyTex,u,0.).rgb;
 s=pow(s,vec3(1.08,1.035,1.))*vec3(.97,.998,1.05);
 vec3 evening=mix(mix(vec3(1.,.476,.247),vec3(.278,.236,.284),smoothstep(.71,1.,night)),vec3(.034,.089,.189),pow(smoothstep(-.036,.63,d.z),.413));
 float glow=pow(max(dot(d,light),0.),8.);
 s=mix(s*vec3(.823,.958,1.06),vec3(.99,.94,.861),.112+.17*glow+.32*(1.-smoothstep(.01,.42,d.z)));
 s*=vec3(1.018,1.005,.982);
 vec3 sky=mix(s,evening*(.66+.51*s),night);
 sky+=vec3(1.,.79,.52)*(.21*glow+.73*pow(glow,16.)+.39*pow(glow,150.));
 return sky;
}
