 const finalPass=shader(`@@file:src/shaders/film.vert@@`,`@@file:src/shaders/film.frag@@`);
const cinema=gl.createFramebuffer(),film=gl.createTexture(),field=gl.createTexture(),screenTri=gl.createVertexArray();
let fw=0,fh=0;
function beginFilm(){
 if(!opt.quality||idx===4)return;
 gl.bindFramebuffer(gl.FRAMEBUFFER,cinema);
 if(fw===cv.width&&fh===cv.height)return;
 fw=cv.width;fh=cv.height;
 gl.activeTexture(gl.TEXTURE7);
 for(let [tex,fmt,attachment] of [[film,gl.RGBA8,gl.COLOR_ATTACHMENT0],[field,gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]]){
  gl.bindTexture(t,tex);
  gl.texImage2D(t,0,fmt,fw,fh,0,tex===film?gl.RGBA:gl.DEPTH_COMPONENT,tex===film?gl.UNSIGNED_BYTE:gl.UNSIGNED_INT,null);
  gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,tex===film?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST);
  gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,tex===film?gl.LINEAR:gl.NEAREST);
  for(let axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(t,axis,gl.CLAMP_TO_EDGE);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,attachment,t,tex,0);
 }
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){opt.quality=false;gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
}
function gradeFilm(){
 if(!opt.quality||idx===4)return;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 gl.disable(gl.DEPTH_TEST);gl.useProgram(finalPass);gl.bindVertexArray(screenTri);
 gl.activeTexture(gl.TEXTURE7);gl.bindTexture(t,film);gl.generateMipmap(t);
 gl.activeTexture(gl.TEXTURE8);gl.bindTexture(t,field);
 let uniform=s=>gl.getUniformLocation(finalPass,s);
 gl.uniform1i(uniform('source'),7);gl.uniform1i(uniform('depthField'),8);gl.uniform1f(uniform('dusk'),night);
 gl.uniform2f(uniform('px'),1/fw,1/fh);
 gl.drawArrays(gl.TRIANGLES,0,3);
 gl.bindVertexArray(null);gl.enable(gl.DEPTH_TEST);gl.activeTexture(gl.TEXTURE4)
}

