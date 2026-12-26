// A jet of water: forty pieces of one ribbon along its arc, then the drops that fly off where it lands and the mist that hangs over it
uniform vec3 from_,to_;uniform float tick,power;out vec2 q;flat out float kind,sd;out float way,age,len_;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
vec3 arc(float t){float d=distance(from_,to_);return mix(from_,to_,t)+vec3(0.,0.,(.055*d+.25)*4.*t*(1.-t)-.0);}
void main(){
 int v=gl_VertexID;q=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.);float i=float(gl_InstanceID);sd=h1(i+3.);vec3 P;len_=distance(from_,to_);
 if(i<40.){
  kind=0.;float a=i/40.,b=(i+1.)/40.,t=mix(a,b,q.y*.5+.5);way=t;vec3 p=arc(t),d=normalize(arc(min(1.,t+.02))-arc(max(0.,t-.02))),s=cross(d,eye-p);s/=max(length(s),1e-4);
  float wide=mix(.050,.36,pow(t,1.25))*(1.+.10*sin(t*34.-tick*29.));P=p+s*q.x*wide;age=0.;
 }else if(i<74.){      // drops and spray thrown forward and up from the ground
  kind=1.;float n0=i-40.,k=tick*(1.25+.5*sd)+sd*7.,n=floor(k)+n0*13.;age=fract(k);float w=h1(n)*6.283,o=.4+1.9*h1(n+2.);vec2 ahead=normalize(to_.xy-from_.xy);
  vec3 vel=vec3(cos(w)*o+ahead.x*2.2,sin(w)*o+ahead.y*2.2,1.2+2.6*h1(n+4.));float s=age*.85;P=to_+vec3(0.,0.,.06)+vel*s-vec3(0.,0.,4.6*s*s);P.z=max(P.z,to_.z+.03);
  float r=mix(.16,.52,age)*(.7+.6*h1(n+6.));float a=w+age;vec2 c=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));P+=(side*c.x+up*c.y)*r;way=1.;
 }else{      // mist
  kind=2.;float n0=i-74.,k=tick*.23+n0/16.,n=floor(k)+n0*5.;age=fract(k);float t=.55+.45*h1(n);P=arc(t)*vec3(1.,1.,0.)+vec3(0.,0.,mix(arc(t).z,to_.z+.5,.6*h1(n+1.)));P+=vec3(1.1,-.4,.35)*age*1.6+(vec3(h1(n+7.),h1(n+8.),h1(n+9.))-.5)*1.1;
  float r=mix(.5,2.1,age),a=h1(n)*6.28;vec2 c=vec2(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a));P+=(side*c.x+up*c.y)*r;way=t;
 }
 vec3 e=P-eye;float w_=dot(e,front);gl_Position=vec4(dot(e,side)/coeff.x,dot(e,up)/coeff.y,w_*1.00025-.24,w_);
}
