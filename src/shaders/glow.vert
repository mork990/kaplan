
layout(location=0)in vec3 p;
layout(location=1)in vec4 data;
uniform float viewHeight,strength;
out vec3 tint;
void main(){
 vec3 dir=p-eye;float z=dot(dir,front);
 float kind=data.w;
 gl_Position=vec4(dot(dir,side)/coeff.x,dot(dir,up)/coeff.y,z*1.00025-.24-min(1.3,z*.036)*.24/max(z,.2),z);
 float span=kind==2.?5.55:(kind==1.?2.24:1.75);
 gl_PointSize=clamp(viewHeight*span/(max(1.,z)*coeff.y*2.),3.,132.);
 float power=kind==1.?.53:(kind==2.?.08:.22);
 power+=night*(kind==2.?.54:.32);
 tint=strength*data.rgb*data.rgb*power*(1.-smoothstep(115.,235.,z));
 if(z<.52||z>235.||eye.z>70.||kind==1.&&eye.z>p.z+9.&&max(max(data.r,data.g),data.b)-min(min(data.r,data.g),data.b)>.5)gl_Position=vec4(2.,2.,2.,1.);
}