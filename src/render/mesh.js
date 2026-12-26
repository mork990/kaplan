 for(let [i,size,type,o] of [[0,3,gl.FLOAT,0],[1,2,gl.SHORT,12],[2,4,gl.BYTE,16],[3,3,gl.UNSIGNED_BYTE,20],[4,1,gl.UNSIGNED_BYTE,23]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,type,false,24,o)}
 let tx=gl.createTexture(),tt=gl.TEXTURE_2D_ARRAY;gl.bindTexture(tt,tx);gl.texStorage3D(tt,10,gl.RGBA8,512,512,66);
 off.width=off.height=512;ct.translate(0,512);ct.scale(1,-1)
 tiles.forEach((im,i)=>{ct.clearRect(0,0,512,512);ct.drawImage(im,0,0,512,512);gl.texSubImage3D(tt,0,0,0,i,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,ct.getImageData(0,0,512,512).data)});
 for(let [no,txt,bg] of [[53,'משטרה','#183457'],[54,'משטרה','#132843'],[55,'רפואה','#78262b'],[56,'קהילה','#195da2'],[57,'סיור','#152b44'],[58,'העם בוחר','#173869'],[59,'ימין','#164a92'],[60,'ישראל','#173869']]){
  ct.fillStyle=bg;ct.fillRect(0,0,512,512);ct.save();ct.translate(256,256);ct.scale(1,1.74);
  ct.font='bold 148px Arial';ct.textAlign='center';ct.textBaseline='middle';ct.direction='rtl';ct.fillStyle='#ffffff';ct.fillText(txt,0,0,455);ct.restore();
  gl.texSubImage3D(tt,0,0,0,no,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,ct.getImageData(0,0,512,512).data)
 }
