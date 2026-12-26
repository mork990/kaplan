const shader=(vs,fs)=>{let p=gl.createProgram();for(let [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){let a=gl.createShader(t);gl.shaderSource(a,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(a);if(!gl.getShaderParameter(a,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(a));gl.attachShader(p,a)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p};
const common=`@@file:src/shaders/common.glsl@@`;
const uniforms=`@@file:src/shaders/uniforms.glsl@@`;
const vs=uniforms+`@@file:src/shaders/world.vert@@`;
const skies=`@@file:src/shaders/sky.glsl@@`;
const fs=common+uniforms+skies+`@@file:src/shaders/world.frag@@`;
