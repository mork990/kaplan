// sixteen puffs that leave the bin, grow and drift off with the wind; the last three quads are the flames in it
uniform vec3 base;uniform float tick,big;out vec2 q;out float age,fire,sd;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){
 int v=gl_VertexID;q=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.);float i=float(gl_InstanceID);sd=h1(i+3.);fire=i>15.5?1.:0.;
 float slow=tick*.085,k=slow+i/16.;age=fract(k);float n=floor(k)+i*7.;vec3 p=base+vec3(0.,0.,big>0.?.15:big<0.?.02:.95);float size;
 if(fire>.5){p+=vec3(.10*(h1(i)-.5),.10*(h1(i+9.)-.5),.10+.05*sin(tick*7.+i*2.));size=.20+.05*sin(tick*11.+i*4.);}
 if(fire>.5&&big>0.){float w=h1(i+21.)*6.283,r=.62*sqrt(h1(i+33.));p=base+vec3(cos(w)*r,sin(w)*r,.34+.16*h1(i)+.05*sin(tick*6.+i*2.));size=(.34+.34*h1(i+5.)*(1.-r)+.05*sin(tick*9.+i*4.))*big;}
 else if(fire<.5){p+=vec3(.95,-.36,0.)*age*(1.4+2.6*age)+vec3(h1(n)-.5,h1(n+5.)-.5,0.)*(.15+1.3*age);p.z+=age*(6.8-2.2*age);size=.26+2.1*age;}
 if(big<0.){if(fire>.5){p=base;size=(i<17.5?.62:i<18.5?.34:.16)*(.9+.1*sin(tick*31.+i));}else{p=base+vec3(.75,-.28,0.)*age*(1.+2.4*age)+vec3(h1(n)-.5,h1(n+5.)-.5,0.)*(.05+.7*age);p.z+=age*(3.6-1.1*age);size=.07+1.05*age;}}
 float a=h1(n+2.)*6.28+tick*.12*(h1(n)-.5);vec2 c=fire>.5?q:vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));
 vec3 P=p+(side*c.x+up*c.y)*size-eye;float z=dot(P,front);gl_Position=vec4(dot(P,side)/coeff.x,dot(P,up)/coeff.y,z*1.00025-.24,z);
}
