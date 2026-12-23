// Upload only the two display layers after their contents change.
let lastRoster='';
function displayPost(){
 if(!nowGame()||Math.hypot(x+56,y-5)>9.5)return;
 const statuses=units.map((u,i)=>{
   const task=game.open.find(e=>e.crew.some(c=>c.n===i)),q=task?.crew.find(c=>c.n===i);
   return task?q.at>game.t?'בדרך':'בטיפול':game.busy[i]>game.t?'בסיום':'פנוי'
 });
 const key=statuses.join()+'|'+game.open.map(e=>e.id).join()+'|'+minutes(game.t);
 if(key===lastRoster)return;
 lastRoster=key;
 let old=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0);
 for(let layer of [62,63]){
  const tile=postBase[layer],ctx=tile.getContext('2d');
  ctx.fillStyle='#204a69';ctx.fillRect(0,0,512,64);ctx.fillStyle='white';ctx.font='bold 32px Arial';
  ctx.fillText(layer===63?'צוותים  /  '+minutes(game.t):'קריאות פעילות  /  '+game.open.length,256,32,450);
  if(layer===63){
   statuses.forEach((line,j)=>{
     const y=74+71*j;
     ctx.fillStyle='#16334a';ctx.fillRect(12,y,485,63);
     ctx.fillStyle='white';ctx.fillText(units[j][0],354,y+31,252);
     ctx.fillStyle=line==='פנוי'?'#89ffcf':'#ffbe66';ctx.fillRect(24,y+23,15,15);
     ctx.fillText(line,117,y+31,132)
   })
  }else{
   ctx.drawImage(postBase.map,0,64,512,448,0,64,512,448);
   for(let e of game.open){
    const p=eventPos(e),a=clamp(178+p.u*.81,32,480),b=clamp(257-p.v*.97,100,480);
    ctx.beginPath();ctx.arc(a,b,17,0,Math.PI*2);ctx.fillStyle=chosen(e)?'#78ffca':'#ffb648';ctx.fill();ctx.strokeStyle='#f3ffff';ctx.lineWidth=3;ctx.stroke()
   }
  }
  for(let n=512,l=0;n;n>>=1,l++){
    ct.clearRect(0,512-n,n,n);ct.drawImage(tile,0,512-n,n,n);
    gl.texSubImage3D(tt,l,0,0,layer,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,ct.getImageData(0,0,n,n).data)
  }
 }
 gl.activeTexture(old)
}
