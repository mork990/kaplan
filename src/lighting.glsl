 if(T==52.||T>=66.){
   float edge=pow(1.-clamp(abs(dot(V,n)),0.,1.),3.);
   float fill=.46+.54*max(0.,dot(n,normalize(vec3(-.36,-.45,.72))));
   vec3 bounce=mix(vec3(.09,.12,.135),vec3(.58,.414,.276),fill);
   col+=albedo*bounce*night;
   col+=edge*vec3(.068,.113,.16)*night;
 }
 if(night>.12&&P.z<11.&&distanceToEye<127.){
  bool area=road||T==2.;
  vec2 grid=vec2(26.,27.);
  vec2 offset=mod(P.xy+vec2(3.,8.),grid)-.5*grid;
  vec3 L=vec3(-offset,9.-.6*P.z);
  vec3 fCol=mix(vec3(.99,.686,.383),vec3(.625,.77,1.),step(.45,hash(floor((P.xy+vec2(3.,8.))/grid))));
  float warmth=night*exp(-dot(offset,offset)*.016);
  float shine=max(0.,dot(n,normalize(normalize(L)-V)));
  col+=fCol*albedo*warmth*max(0.,dot(n,normalize(L)))*.69;
  if(area||T==49.||T==50.)col+=warmth*fCol*(area?.13:.39)*pow(shine,area?11.:32.);
  if(area){
    vec2 u=vec2(P.x+48.6,P.y-2.47);
    vec2 v=vec2(P.x+39.8,P.y-6.);
    float hit=pow(max(0.,sin(tick*3.35)),6.);
    col+=(.12+hit)*vec3(.024,.27,1.)*exp(-dot(u,u)*.091)*(.59+grit.x);
    col+=(.13+hit)*vec3(1.,.064,.018)*exp(-dot(v,v)*.142)*(.42+grit.x);
  }
 }
 if((T==4.||T==5.||T==38.)&&P.z>2.){
   vec2 cell=fract(U*8.);
   vec2 pane=floor(U*8.);
   float select=hash(pane+17.);
   float floorLine=smoothstep(.0,.059,min(cell.y,1.-cell.y));
   float post=smoothstep(.0,.032,min(cell.x,1.-cell.x));
   col*=.68+.32*post*floorLine;
   if(select>.61){
     vec3 lightCol=mix(vec3(1.,.65,.36),vec3(.75,.845,1.),smoothstep(.8,.95,select));
     col+=lightCol*night*(.03+.27*smoothstep(.58,.71,cell.y)*smoothstep(.07,.19,cell.x))*floorLine*post;
   }
 }
