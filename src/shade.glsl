 if(T>=53.&&T<=60.)col=albedo*(.82+.21*lit);
 if(T==61.||T==65.)col=albedo*(.96+.11*lit);
 if(T==62.||T==63.)col=albedo*vec3(1.08,1.23,1.38)*(.977+.023*sin(480.*U.y+tick*3.));
 if(T==64.)col=C*(1.4+1.3*pow(max(0.,sin(tick*3.35)),7.));
 if(P.x< -26.&&P.x> -68.&&P.y> -11.&&P.y<16.&&P.z<10.&&T<61.){
   vec3 center=vec3(-56.,5.,1.81);
   vec3 lamp=vec3(-56.,5.,4.56)-P;
   vec2 q=(P.xy-center.xy)*vec2(.26,.43);
   float shelter=1.-smoothstep(.7,1.5,max(abs(q.x),abs(q.y)));
   float floorlight=(.25+.75*max(dot(n,normalize(lamp)),0.))*shelter;
   if(P.z<4.5)col+=albedo*vec3(.63,.76,.88)*floorlight;
   if(P.z<4.5&&T==52.)col+=albedo*vec3(.44,.46,.42)*shelter;
   if(T==1.||T==2.){
    vec2 a=max(abs(P.xy-vec2(-56.15,8.55))-vec2(2.97,.96),vec2(0.));
    vec2 b=max(abs(P.xy-vec2(-46.8,2.2))-vec2(2.32,.89),vec2(0.));
    vec2 c=max(abs(P.xy-vec2(-37.,6.))-vec2(2.7,.96),vec2(0.));
    col*=1.-.81*exp(-min(dot(c,c),min(dot(a,a),dot(b,b)))*2.4);
   }
   float flash=pow(max(0.,sin(tick*3.35)),6.);
   vec3 a=P-vec3(-56.15,8.5,4.6),b=P-vec3(-46.8,2.18,3.09);
   col+=vec3(.048,.23,.59)*(.28+flash)*exp(-min(dot(a,a),dot(b,b))*.22);
 }
