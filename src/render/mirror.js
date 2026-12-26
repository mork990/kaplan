gl.activeTexture(gl.TEXTURE6);
 let photos=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,photos);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,facePhoto);
 gl.generateMipmap(gl.TEXTURE_2D);gl.useProgram(world);gl.uniform1i(gl.getUniformLocation(world,'faces'),6);
 const reflectFBO=gl.createFramebuffer(),mirrorDepth=gl.createRenderbuffer(),mirrorTexture=gl.createTexture();
 function createMirror(){
  mw=cv.width;mh=cv.height;rw=Math.max(1,Math.floor(mw*(opt.quality?.41:.25)));rh=Math.max(1,Math.floor(mh*(opt.quality?.41:.25)));
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(t,mirrorTexture);
  gl.texImage2D(t,0,gl.RGBA,rw,rh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(t,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(t,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindRenderbuffer(gl.RENDERBUFFER,mirrorDepth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,rw,rh);
  gl.bindFramebuffer(gl.FRAMEBUFFER,reflectFBO);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,t,mirrorTexture,0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,mirrorDepth);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 }
 createMirror();
 const locations=new Map([world,back].map(p=>[p,Object.fromEntries(['eye','front','up','side','coeff','night','wet','mirrorPass','meanZ','screen','reflected'].map(k=>[k,gl.getUniformLocation(p,k)]))]));
 function drawPass(mirror,h,asp,sn,cs,sp,cp){
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 let n=mirror?-1:1;
 for(let p of [back,world]){
 gl.useProgram(p);const l=locations.get(p);
 gl.uniform3f(l.eye,x,y,mirror?z-3.35:z);gl.uniform3f(l.front,sn*cp,cs*cp,n*sp);gl.uniform3f(l.up,-sn*sp,-cs*sp,n*cp);gl.uniform3f(l.side,cs,-sn,0);
 gl.uniform2f(l.coeff,h*asp,h);gl.uniform1f(l.night,night);
 gl.uniform1f(l.wet,opt.wet&&idx!==4?1:0);gl.uniform1f(l.mirrorPass,mirror?1:0);
 gl.uniform1f(l.meanZ,z-1.675);gl.uniform2f(l.screen,cv.width,cv.height);gl.uniform1i(l.reflected,mirror?2:4);
 if(p===back){gl.disable(gl.DEPTH_TEST);gl.drawArrays(gl.TRIANGLES,0,3)}else{gl.enable(gl.DEPTH_TEST);drawScene(sn,cs,n*sp,cp,h,h*asp)}
 }
 }
 const pedShadow=shader(vs.replace('void main(){','uniform vec2 origin;void main(){').replace('vec3 a=P-eye;', 'gl_Position=vec4((P.xy+P.z*vec2(1.106858,-.644338)-origin)/59.,-P.z/50.,1.);return;vec3 a=P-eye;'),'void main(){}');
 const movingDepth=gl.createTexture(),movingFbo=gl.createFramebuffer();
 gl.activeTexture(gl.TEXTURE5);gl.bindTexture(t,movingDepth);gl.texStorage2D(t,1,gl.DEPTH_COMPONENT24,1024,1024);
 for(let [a,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(t,a,v);
 gl.bindFramebuffer(gl.FRAMEBUFFER,movingFbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,t,movingDepth,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.useProgram(world);gl.uniform1i(gl.getUniformLocation(world,'movingDepth'),5);
 const shadowLocations=['transformXY','pivot','walkPose','axisDir','origin'].map(id=>gl.getUniformLocation(pedShadow,id));
 function drawPedShadow(){
 gl.bindFramebuffer(gl.FRAMEBUFFER,movingFbo);gl.enable(gl.DEPTH_TEST);gl.viewport(0,0,1024,1024);gl.clear(gl.DEPTH_BUFFER_BIT);
 if(idx!==4&&(nowGame()||x<154&&y<168&&y>-98)){
  gl.useProgram(pedShadow);
  gl.uniform2f(shadowLocations[4],x,y);gl.uniform1f(gl.getUniformLocation(pedShadow,'tick'),clock);
  walkersPass((a,b)=>Math.abs(a-x)<65&&Math.abs(b-y)<65,...shadowLocations);
 }
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height)
 }
