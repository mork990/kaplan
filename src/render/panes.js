// Glass, and leaves cut out by their picture, go to the end of the list and are drawn on their own.
// The rest is solid, so the card can skip whatever is hidden before it works out its colour.
const paneRun=(()=>{
 const I=new Uint32Array(data,split,count),U8=new Uint8Array(data,0,split),S8=new Int8Array(data,0,split),F=new Float32Array(data,0,split/4),end=(cells.find(q=>q[7])||[stat])[0],out=[];
 const like=(o,r,g,b,e)=>Math.hypot(U8[o+20]-r,U8[o+21]-g,U8[o+22]-b)<e;
 for(let i=0;i<end;i+=3){const o=I[i+2]*24,T=S8[o+19];if(T!==0&&T!==16&&T!==19)continue;
  const wall=Math.abs(S8[o+18])<44,px=F[o/4],py=F[o/4+1];
  if(T===19||wall&&(T===16?like(o,168,182,188,3):like(o,103,132,148,3.4)&&px>-17.4&&px<-1.6&&py>-30.4&&py<-20.6)){out.push(I[i],I[i+1],I[i+2]);I[i+1]=I[i+2]=I[i]}}
 const all=new Uint32Array(count+out.length);all.set(I);all.set(out,count);
 gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ebo);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,all,gl.STATIC_DRAW);
 return [count,out.length]
})();
