async function boot(){
 if(!gl||!window.DecompressionStream)throw Error('יש לפתוח את הקובץ בגרסה עדכנית של Chrome עם WebGL 2');
 let [data,tiles,mask,panorama,ao]=await Promise.all([gunzip(raw),Promise.all(tex.map(img)),img(walk),img(skyUrl),img(aoUrl)]);
 const off=document.createElement('canvas');off.width=2200;off.height=2100;let ct=off.getContext('2d',{willReadFrequently:true});ct.drawImage(mask,0,0);let pixels=ct.getImageData(0,0,2200,2100).data;
 const facePhoto=await img('data:image/png;base64,@@b64:assets/faces.png@@');
 const world=shader(vs,fs),back=shader('out vec2 k;void main(){k=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(k,1.,1.);}',common+uniforms+skies+'in vec2 k;out vec4 color;void main(){vec3 d=normalize(front+side*k.x*coeff.x+up*k.y*coeff.y);color=vec4(skyLayer(d),1.);}');
 let shadow=shader(common+'layout(location=0)in vec3 pos;layout(location=1)in vec2 uv;layout(location=2)in vec4 nt;out vec2 U;flat out float T;void main(){T=nt.w;U=uv/256.;gl_Position=vec4(project(pos),1.);}','in vec2 U;flat in float T;uniform highp sampler2DArray atlas;void main(){if(T==19.&&texture(atlas,vec3(U,T)).a<.51)discard;}');
