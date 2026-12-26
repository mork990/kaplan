 const postBase={};
 // Original bilingual mobile command displays, baked into the texture array.
 for(let i=61;i<=65;i++){
  const tile=document.createElement('canvas');tile.width=tile.height=512;
  const p=tile.getContext('2d',{willReadFrequently:true});p.fillStyle=i===65?'#e8ebec':'#112741';p.fillRect(0,0,512,512);
  p.direction='rtl';p.textAlign='center';p.textBaseline='middle';
  function textAt(t,a,b,px,col='#fff',w=455){p.font='bold '+px+'px Arial';p.fillStyle=col;p.fillText(t,a,b,w)}
  function rect(a,b,w,h,c){p.fillStyle=c;p.fillRect(a,b,w,h)}
  if(i===61){
    rect(0,0,512,16,'#93ccff');rect(0,493,512,19,'#93ccff');
    p.scale(1,4.3);textAt('חפ״ק   /   ניהול האירוע',256,59,99)
  }else if(i===65){
    rect(0,12,512,29,'#173775');rect(0,481,512,25,'#3983bc');
    textAt('משטרה',256,152,166,'#143565');textAt('חפ״ק נייד',256,333,117,'#173053')
  }else{
    rect(0,0,512,512,'#081823');rect(0,0,512,64,'#204a69');textAt(i===62?'תמונת מצב   /   תל אביב':'יומן קשר   /   משמרת ערב',269,31,35);
    if(i===62){
     for(let a=0;a<19;a++)for(let b=0;b<14;b++)rect(a*28,71+b*31,24,26,(b*a)%3?'#193146':'#253f50');
     for(let [a,b,c,d] of [[0,234,512,309],[231,67,96,511],[380,66,397,512],[0,315,425,465]]){
      p.strokeStyle='#537896';p.lineWidth=8;p.beginPath();p.moveTo(a,b);p.lineTo(c,d);p.stroke()
     }
     for(let [x,y] of [[131,251]]){p.beginPath();p.arc(x,y,14,0,Math.PI*2);p.fillStyle=x>300?'#ffb85e':'#65dbb9';p.fill()}
     textAt('קפלן',237,220,29);textAt('בגין',108,341,26);textAt('איילון',427,146,26)
    }else{
     const n=['מד״א','צוות הידברות','סיור','אגף התנועה','מג״ב','נתיבי איילון'];
     n.forEach((t,j)=>{rect(12,74+71*j,485,63,'#16334a');textAt(t,379,104+j*71,32);textAt('פעיל',92,104+j*71,28,'#89ffcf');rect(25,96+j*71,12,15,'#70e1be')})
    }
  }
  if(i===62||i===63)postBase[i]=tile;
  if(i===62){postBase.map=document.createElement('canvas');postBase.map.width=postBase.map.height=512;postBase.map.getContext('2d').drawImage(tile,0,0)}
  ct.clearRect(0,0,512,512);ct.drawImage(tile,0,0);gl.texSubImage3D(tt,0,0,0,i,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,ct.getImageData(0,0,512,512).data)
 }
