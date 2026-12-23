edit("renderBatch(...dyn[id])\n }\n gl.uniform4f(ps,0,0,0,0);","renderBatch(...dyn[Math.hypot(x-wx,y-wy)<(opt.quality?23:11)?id+130:id])\n }\n gl.uniform4f(ps,0,0,0,0);")
edit("uniform sampler2D occ;","uniform sampler2D faces;uniform sampler2D occ;")
edit('const world=shader(vs,fs),back=',"""const facePhoto=await img('data:image/png;base64,@face@');
 const world=shader(vs,fs),back=""")
edit('const reflectFBO=',"""gl.activeTexture(gl.TEXTURE6);
 let photos=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,photos);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,facePhoto);
 gl.generateMipmap(gl.TEXTURE_2D);gl.useProgram(world);gl.uniform1i(gl.getUniformLocation(world,'faces'),6);
 const reflectFBO=""")
edit('vec3 q=project(P+surfaceNormal', '''if(T>=66.){
   vec2 local=U/16.;
   vec2 origin=vec2(mod(T-66.,4.),floor((T-66.)*.25));
   vec3 skin=texture(faces,(origin+clamp(local,vec2(.035),vec2(.963)))*.25).rgb;
   float limit=(1.-smoothstep(.218,.268,abs(local.x-.517)))*(1.-smoothstep(.792,.861,local.y))*smoothstep(.115,.217,local.y);
   albedo=mix(C,skin,limit);
 }
 vec3 q=project(P+surfaceNormal''')
edit('if(T==52.){','if(T==52.||T>=66.){')
edit('&&T<61.){','&&(T<61.||T>=66.)){')
edit('&&T==52.)col+=','&&(T==52.||T>=66.))col+=')
edit('if(T>=53.&&T<=60.)',Path('lighting.glsl').read_text()+'\n if(T>=53.&&T<=60.)')
edit('if(phase< -90.){','bool idle=phase< -90.;if(idle){')
edit('P.xy=pivot+scale*',"""if(idle){
     float localTime=tick+sin(pivot.x*67.5)*13.1+dot(transformXY.zw,vec2(.3,.2));
     float breathe=sin(localTime*1.89);
     xz.y+=.006*breathe*smoothstep(.94,1.33,xz.y);
     xz.x+=.007*breathe*smoothstep(.87,1.4,xz.y);
     float glance=(.21*sin(localTime*.775)+.31*cos(localTime*.462))*smoothstep(1.446,1.478,xz.y);
     float c0=cos(glance),s0=sin(glance);
     vec2 head=mat2(c0,s0,-s0,c0)*vec2(xz.x,across);xz.x=head.x;across=head.y;
   }
   P.xy=pivot+scale*""")
edit('if(phase< -90.)','if(phase< -90.)') if False else None
edit('if(T==64.)col=C*','if(T==64.)col=C*')
edit('float hipZ=.884-bob*.82;','float hipZ=.9-bob*.59;')
edit('hipZ=.956','hipZ=.911')
edit('float k=T>=53.?0.:round(U.x)','float k=T>=53.?0.:round(U.x)')
edit('let opt={quality:true,wet:false','let opt={quality:true,wet:true')
edit('night=.71;choose(0);','night=.81;choose(0);')
edit('function draw(){displayPost();',Path('film.js').read_text()+'\nfunction draw(){displayPost();')
edit('drawPass(false,h,asp,sn,cs,sp,cp);glow(h,asp,sn,cs,sp,cp);','beginFilm();drawPass(false,h,asp,sn,cs,sp,cp);glow(h,asp,sn,cs,sp,cp);gradeFilm();')
edit('1.018-.111*pow(dot(lens,lens),2.)','1.012-.025*pow(dot(lens,lens),2.)')
edit('vec3(.63,.76,.88)*floorlight','vec3(.52,.59,.66)*floorlight')
edit('vec3(.44,.46,.42)*shelter','vec3(.13,.148,.175)*shelter')
edit('night=.81;choose(0);','night=.86;choose(0);')
edit('vec3(.95,.493,.29),vec3(.055,.099,.24)','vec3(1.,.476,.247),vec3(.034,.089,.189)')
edit('float fog=1.-exp(-pow(distanceToEye*.00139,1.62))','float fog=1.-exp(-pow(distanceToEye*.00123,1.74))')
edit('col=mix(col,mix(vec3(.726,.791,.86),vec3(.48,.335,.38)','col=mix(col,mix(vec3(.726,.791,.86),vec3(.385,.355,.397)')
edit("gl.uniform2f(shadowLocations[4],x,y);","gl.uniform2f(shadowLocations[4],x,y);gl.uniform1f(gl.getUniformLocation(pedShadow,'tick'),clock);")
edit('float k=T>=53.?0.:round(U.x)','float k=(T>=53.||T==12.)?0.:round(U.x)')
edit('if(limb==1.)xz=', 'if(idle)knee=.5*(hip+ankle)+vec2(.029,0.);if(limb==1.)xz=')
edit('float glance=(.21','float glance=(.21')
edit(')*smoothstep(1.446,1.478,xz.y);',')*smoothstep(1.446,1.478,xz.y)*(1.-smoothstep(1.84,2.02,xz.y));')
edit('out vec3 P,N,C;','out vec3 materialPos;out vec3 P,N,C;')
edit('in vec3 P,N,C;','in vec3 materialPos;in vec3 P,N,C;')
edit('P=pos;U=uv/256.;','P=pos;materialPos=pos;U=uv/256.;')
edit('float across=dot(delta,normalDir);','float across=dot(delta,normalDir);materialPos=vec3(dot(delta,axisDir),across,(P.z-walkPose.z)/scale);')
edit('if(T==52.||T>=66.){\n  float rim=', '''if(T==52.||T>=66.){
  if(T==52.&&distanceToEye<19.){
    vec2 uv=materialPos.yz+materialPos.x*vec2(.78,-.37);
    float grain=texture(atlas,vec3(uv*2.87,41.)).g;
    float fine=texture(atlas,vec3(uv*1.36,1.)).g;
    float detailFade=1.-smoothstep(4.,18.,distanceToEye);
    albedo*=mix(1.,.64+.41*grain+.56*fine,detailFade);
    float shadeOccl=exp(-abs(materialPos.z-1.418)*27.);
    albedo*=1.-.28*shadeOccl;
    albedo*=.69+.31*smoothstep(.01,.32,materialPos.z);
  }
  float rim=''')
edit('if(T==52.||T>=66.){\n   float edge=', '''if(T==52.||T>=66.){
   if(T>=66.)col*=vec3(.95,.9,.89);
   float edge=''')
edit('vec3(.52,.59,.66)*floorlight','vec3(.39,.46,.54)*floorlight')
edit('distance(P,eye)<78.', 'distance(P,eye)<78.')
edit('Math.sqrt((opt.quality?1370000:570000)/(innerWidth*innerHeight))','Math.sqrt((opt.quality?1370000*resScale*resScale:570000)/(innerWidth*innerHeight))')
edit('previous=now;\n updateGame(dt,now);','budget(now-previous);previous=now;\n updateGame(dt,now);motion(dt);')
edit('function draw(){displayPost();','function draw(){const baselineZ=z,baselinePitch=pitch;z+=Math.sin(stride*2)*lean*.014;pitch+=Math.sin(stride)*lean*.0034;displayPost();')
edit('gradeFilm();\n if(opt.perf)', 'gradeFilm();z=baselineZ;pitch=baselinePitch;\n if(opt.perf)')
edit('let localTime','let localTime') if False else None
edit('const on=opt.wet&&idx!==4;', 'const on=opt.wet&&idx!==4;')
edit("if(T==12.){float f=sin(tick*3.2+P.x*.53+P.y*.82+U.x*7.1);P.y+=.149*U.x*f;P.z+=.045*U.x*f;}","if(T==12.){float f=sin(tick*3.2+P.x*.53+P.y*.82+U.x*7.1);P.y+=.149*U.x*f;P.z+=.061*U.x*f;P.x+=.073*U.x*sin(tick*1.54+P.x);}")
edit('vec3(1.,.476,.247),vec3(.034,.089,.189)','mix(vec3(1.,.476,.247),vec3(.278,.236,.284),smoothstep(.71,1.,night)),vec3(.034,.089,.189)')
edit('gl.uniform1f(uClock,clock);','gl.uniform1f(uClock,clock);')
edit('if(limb>=4.){','''if(limb>=4.&&limb<7.){
    float gesture=floor(-walkPose.x-100.+.02);
    float life=tick+3.4*pivot.x+.9*pivot.y;
    float cycleA=sin(life*1.22+sin(life*.56));
    float customA=-1.;
    float customB=0.;
    if(idle&&gesture>=1.){
      if(gesture==1.&&k>0.){customA=.12;customB=.82;}
      if(gesture==2.&&k<0.){customA=.15+.38*(.5+.5*cycleA);customB=.72+.52*cos(life*1.54);}
      if(gesture==3.&&k>0.){customA=.38+.57*(cycleA*.5+.5);customB=1.77+.125*cos(life*1.12);}
      if(gesture==4.&&k>0.){customA=.23+.16*cos(life*2.09);customB=2.33;across-=.154*smoothstep(.12,.33,1.12-xz.y);}
      if(gesture==5.&&k<0.){customA=1.48+.93*sin(life*1.32);customB=.41+.174*sin(life*3.23);}
      if(gesture==6.){customA=.06;customB=1.24;across*=1.-.85*smoothstep(.08,.3,1.12-xz.y);}
      if(gesture==7.&&k>0.){customA=.04;customB=2.55;across*=1.-.46*smoothstep(.08,.3,1.12-xz.y);}
    }''')
edit('float a=-.405*cos(ang);','float a=customA>=0.?customA:-.405*cos(ang);')
edit('float a2=.16+.122*sin(ang);','float a2=customA>=0.?customB:.16+.122*sin(ang);')
edit('float glance=(.21*sin','float glance=(.21*sin')
edit('if(idle){\n     float localTime','if(idle&&limb!=9.&&T!=12.&&T!=58.&&T!=59.&&T!=60.){\n     float localTime')
edit('vec2 local=U/16.;','''vec2 local=U/16.;
   float blink=smoothstep(.97,.994,cos(tick*1.49+T*101.38))*(1.-smoothstep(.017,.042,abs(local.y-.418)));
   local.y+=.047*blink*(1.-smoothstep(.046,.087,abs(abs(local.x-.512)-.11)));''')
