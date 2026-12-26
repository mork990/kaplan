const glowShader=shader(uniforms+`@@file:src/shaders/glow.vert@@`,`@@file:src/shaders/glow.frag@@`);
const lightsVao=gl.createVertexArray();gl.bindVertexArray(lightsVao);
const lightsBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,lightsBuffer);gl.bufferData(gl.ARRAY_BUFFER,lights,gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);
gl.bindVertexArray(null);
let castStrength=1;const glowAt=Object.fromEntries(['strength','eye','front','up','side','coeff','night','viewHeight'].map(k=>[k,gl.getUniformLocation(glowShader,k)]));
function glow(h,asp,sn,cs,sp,cp,mirrored=false){
 if(idx===4)return;
 gl.useProgram(glowShader);gl.bindVertexArray(lightsVao);
 const loc=s=>glowAt[s];
 gl.uniform1f(loc('strength'),castStrength);gl.uniform3f(loc('eye'),x,y,mirrored?z-3.35:z);gl.uniform3f(loc('front'),sn*cp,cs*cp,sp);gl.uniform3f(loc('up'),-sn*sp*(mirrored?1:1),-cs*sp*(mirrored?1:1),mirrored?-cp:cp);gl.uniform3f(loc('side'),cs,-sn,0);gl.uniform2f(loc('coeff'),h*asp,h);gl.uniform1f(loc('night'),night);gl.uniform1f(loc('viewHeight'),cv.height);
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
 gl.drawArrays(gl.POINTS,0,lights.length/7);gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);
}
