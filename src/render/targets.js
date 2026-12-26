gl.generateMipmap(tt);gl.texParameteri(tt,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 let an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(tt,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
 gl.activeTexture(gl.TEXTURE1);let st=gl.createTexture(),t=gl.TEXTURE_2D;gl.bindTexture(t,st);let ss=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),3072);
 gl.texStorage2D(t,1,gl.DEPTH_COMPONENT24,ss,ss);
 for(let [a,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(t,a,v);
 let fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,t,st,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 function shadowPass(){
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.enable(gl.DEPTH_TEST);gl.viewport(0,0,ss,ss);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(shadow);gl.drawElements(gl.TRIANGLES,stat,gl.UNSIGNED_INT,0);renderBatch(...paneRun);if(opt.gather)gl.drawElements(gl.TRIANGLES,dyn[27][1],gl.UNSIGNED_INT,dyn[27][0]*4);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height)}
 gl.useProgram(world);gl.uniform1i(gl.getUniformLocation(world,'shadow'),1);
 for(let [im,i,sampler] of [[panorama,2,'skyTex'],[ao,3,'occ']]){
 gl.activeTexture(gl.TEXTURE0+i);let t=gl.TEXTURE_2D,tex=gl.createTexture();gl.bindTexture(t,tex);gl.texImage2D(t,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(t);gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(t,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(i===3)gl.texParameteri(t,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 for(let p of [world,back]){gl.useProgram(p);gl.uniform1i(gl.getUniformLocation(p,sampler),i)}
 }
