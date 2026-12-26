// The two displays at the command post: the open calls on a map, and the state of the sectors. They have a picture of their own,
// two copies in turn, so that the card never waits; and each new picture is made over three beats, one piece at a time.
let lastRoster='';
const boards=(()=>{
 const T2=gl.TEXTURE_2D,UNIT=8,c=document.createElement('canvas');c.width=512;c.height=1152;const q=c.getContext('2d',{willReadFrequently:true}),old=gl.getParameter(gl.ACTIVE_TEXTURE);let k=0,stage=0,job=null;
 const half=(layer,tile)=>{q.save();q.translate(0,(layer-62)*512+512);q.scale(1,-1);q.drawImage(tile,0,0,512,512);q.restore()};
 const send=i=>{const was=gl.getParameter(gl.ACTIVE_TEXTURE);gl.activeTexture(gl.TEXTURE0+UNIT);gl.bindTexture(T2,tex[i]);gl.texSubImage2D(T2,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(T2);gl.activeTexture(was)};
 const tex=[0,1].map(()=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+UNIT);gl.bindTexture(T2,t);gl.texStorage2D(T2,10,gl.RGBA8,512,1152);gl.texParameteri(T2,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(T2,gl.TEXTURE_MAG_FILTER,gl.LINEAR);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T2,p,gl.CLAMP_TO_EDGE);return t});gl.activeTexture(old);
 // the lit sign of the bus, dot by dot, in the strip above them; it stands upside down here like the rest
 {const s=document.createElement('canvas');s.width=100;s.height=20;const g=s.getContext('2d');g.fillStyle='#fff';g.textBaseline='middle';g.font='bold 17px Arial,"Noto Sans Hebrew"';g.direction='rtl';g.textAlign='right';g.fillText('תל אביב',97,11,66);g.direction='ltr';g.textAlign='left';g.fillText('66',3,11);const d=g.getImageData(0,0,100,20).data;q.fillStyle='#0b0805';q.fillRect(0,1024,512,128);for(let j=0;j<20;j++)for(let i=0;i<100;i++){const on=d[(j*100+i)*4+3]>110;q.fillStyle=on?'#ffb020':'#1a1209';q.beginPath();q.arc(6+i*5.05,1152-(8+j*5.9),on?2.5:1.7,0,7);q.fill()}}
 half(62,postBase[62]);half(63,postBase[63]);send(1);send(0);
 return {unit:UNIT,bind(){gl.activeTexture(gl.TEXTURE0+UNIT);gl.bindTexture(T2,tex[k])},ask(f){job=f;stage=0},step(){if(!job)return;if(stage<2)job(62+stage,half);else{k^=1;send(k);job=null}stage++}}
})();
function displayPost(){
 if(!nowGame()||Math.hypot(x+56,y-5)>14)return;
 boards.step();
 const statuses=sectors.map((q,i)=>heatWord(game.heat?.[i]??.2)[0]+' · '+strength(i)),hour=minutes(Math.floor(game.t/2)*2),key=statuses.join()+'|'+game.open.map(e=>e.id).join()+'|'+hour;
 if(key===lastRoster)return;
 lastRoster=key;
 boards.ask((layer,done)=>{
  const tile=postBase[layer],ctx=tile.getContext('2d');
  ctx.fillStyle='#204a69';ctx.fillRect(0,0,512,64);ctx.fillStyle='white';ctx.font='bold 32px Arial';
  ctx.fillText(layer===63?'גזרות  /  '+hour:'אירועים פתוחים  /  '+game.open.length,256,32,450);
  if(layer===63){
   statuses.forEach((line,j)=>{
     const y=74+71*j;
     ctx.fillStyle='#16334a';ctx.fillRect(12,y,485,63);
     ctx.fillStyle='white';ctx.fillText(sectors[j].name,354,y+31,252);
     ctx.fillStyle=line.startsWith('שקט')?'#89ffcf':line.startsWith('לחץ')?'#ff8674':'#ffbe66';ctx.fillRect(24,y+23,15,15);
     ctx.fillText(line,117,y+31,132)
   })
  }else{
   ctx.drawImage(postBase.map,0,64,512,448,0,64,512,448);
   for(let e of game.open){
    const p=eventPos(e),a=clamp(178+p.u*.81,32,480),b=clamp(257-p.v*.97,100,480);
    ctx.beginPath();ctx.arc(a,b,17,0,Math.PI*2);ctx.fillStyle=chosen(e)?'#78ffca':'#ffb648';ctx.fill();ctx.strokeStyle='#f3ffff';ctx.lineWidth=3;ctx.stroke()
   }
  }
  done(layer,tile)
 })
}
