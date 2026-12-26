function attachKaplanMesh(gl){
 const assets=buildKaplanAssets(),draw={};let parts=0;
 const vertexArray=gl.createVertexArray(),previous=gl.getParameter(gl.VERTEX_ARRAY_BINDING),bound=gl.getParameter(gl.ARRAY_BUFFER_BINDING);
 gl.bindVertexArray(vertexArray);
 let total=Object.values(assets).reduce((n,a)=>n+a.V.length,0),vertices=new ArrayBuffer(total*24),dv=new DataView(vertices),indices=[];
 for(let [id,{V,I}] of Object.entries(assets)){
  if(+id>=320)continue;
  let begin=indices.length;
  for(let n of I)indices.push(parts+n);
  draw[id]=[I.length,begin*4];
  let index=0;
  for(let row of V){
   let p=(parts+index)*24;
   for(let j=0;j<3;j++){
    dv.setFloat32(p+4*j,row[j],true);dv.setInt8(p+16+j,Math.round(row[j+3]*127));dv.setUint8(p+20+j,(row[6]>>((2-j)*8))&255)
   }
   dv.setUint8(p+19,row[7]);dv.setInt16(p+12,256*(row[7]===53?[0,1,1,0][index%4]:row[8]),true);dv.setInt16(p+14,256*(row[7]===53&&index%4>=2?1:0),true);
   index++
  }
  parts+=V.length
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
 for(let [i,n,t,o] of [[0,3,gl.FLOAT,0],[1,2,gl.SHORT,12],[2,4,gl.BYTE,16],[3,3,gl.UNSIGNED_BYTE,20],[4,1,gl.UNSIGNED_BYTE,23]]){
  gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,false,24,o)
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);
 gl.bindVertexArray(previous);gl.bindBuffer(gl.ARRAY_BUFFER,bound);
 return {vertexArray,draw}
}
let fleet=null,air=null,beatId=-1;
function extraStreet(visible,tf,pv,ps,axl,squad){
 if(!nowGame()&&!proof)return;
 if(!fleet)fleet=attachKaplanMesh(gl);
 const current=gl.getParameter(gl.VERTEX_ARRAY_BINDING);
 if(castMode!==1){gl.bindVertexArray(fleet.vertexArray);gl.uniform2f(pv,0,0)}
 function emit(id,X,Y,rot,t,r){
  if(castMode===1||mirrorNow&&id<310&&Math.hypot(X-x,Y-y)>20)return;let height=grade(X,Y);
  if(!visible(X,Y,height+1.4,r))return;
  let a=Math.cos(rot),b=Math.sin(rot),[count,ptr]=fleet.draw[id];
  gl.uniform4f(tf,a,b,X,Y);
  gl.uniform2f(axl,grade(X+a,Y+b)-height,grade(X-b,Y+a)-height);
  gl.uniform4f(ps,t,id===310?-8:-9,height+.016,0);
  gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,ptr)
 }
 if(!castMode)emit(310,-32.5,-3.83,Math.PI,0,6.4);
 for(let i=0;i<3;i++){const [a,b,rot,met,go,at_]=pathHorse(i,clock);if(castMode===1)crowd.mount(i,a,b,(at_??grade(a,b))+.012,rot,met,go,i*41+3);else if(!castMode&&night<.3)emit(300+i,a,b,rot,clock*2,2.41)}
 gl.bindVertexArray(current);
 if(castMode!==1){gl.uniform4f(tf,1,0,0,0);gl.uniform4f(ps,0,0,0,0)}
 const line=[[-45,-3.61],[-39,-6.8],[-33,1.3],[-29,-7.4],[-24,9.5],[-17,-12],[6,69],[3,97],[51,-9],[101,-6],[221,-69],[293,-143]];
 for(let j=0;j<line.length;j++){
  let [x0,y0]=line[j],a=j*.34;
  let patrol=j%3===1?1.8*Math.sin(.57*clock+a):0;
  for(let i=0;i<2;i++){
   let u=x0+patrol,v=y0+i*1.05;
   let f=j===11?-10.85:grade(u,v);
   if(!visible(u,v,f+1,2))continue;
   let h=Math.atan2(y-v,x-u);
   let theta=j%3===1?Math.PI*.5*(1-Math.tanh(4*Math.cos(.57*clock+a))):Math.hypot(x-u,y-v)<3?h:a+i*2.4+.19*Math.sin(.56*clock+i+j);
   squad([0,1,3,0,1,4][(i+j)%6],u,v,f,theta,4.29*patrol+i*2,j%3===1?1:0)
  }
 }
}
function extraPublic(visible,squad){
 if(!nowGame()||!opt.gather)return;
 let t=game.t;
 for(let j=0;j<(opt.quality?128:58);j++){
  let u=Math.min(1,(t+18-(j%33)*2.72)/12),v=Math.min(1,Math.max(0,(t-194-j%26)/15));
  if(u<=0||v>=1)continue;
  let b=2.53*j,at=j%3===0;
  let X=at?2+Math.sin(b)*5.6:-12+Math.cos(b)*13.2,Y=at?40+Math.sin(4.77*j)*44:13.6+Math.sin(b*.91)*3.6;
  let d=24*(1-u+v),a=at?.75:2.84;
  let px=X-d*Math.cos(a),py=Y-d*Math.sin(a),walking=u<1||v>0;
  let D=Math.hypot(px-x,py-y),push=clamp((1.62-D)/.94);
  if(D>.001&&D<1.62){px+=push*(px-x)/D*.66;py+=push*(py-y)/D*.66}
  let z0=floorAt(px,py,grade(px,py));if(!Number.isFinite(z0))continue;
  if(Math.hypot(x-px,y-py)>(opt.quality?58:34)||!visible(px,py,z0+1,2))continue;
  let angle=walking?a+(v?Math.PI:0):b+.25*Math.sin(clock*.94+b);
  if(!walking&&D<3.1&&j%3!==0){const da=Math.atan2(y-py,x-px)-angle;angle+=Math.atan2(Math.sin(da),Math.cos(da))*.66*clamp((3.1-D)/1.88)}
  squad(10+(j*5+3)%22,px,py,z0,angle,4.24*(v?d:-d)+b,walking?1:0)
 }
}
