// The printed map on the table of the command post, with the plan of the evening drawn on it by hand. Two pictures side by side, each square.
function mapSheet(photo,pic){
 const W=1024,H=512,S=document.createElement('canvas');S.width=W;S.height=H;const g=S.getContext('2d'),x0=-118,y1=126,w=492,h=248,X=u=>16+(u-x0)/w*(W-32),Y=v=>16+(y1-v)/h*(H-32);
 g.fillStyle='#e9e7e0';g.fillRect(0,0,W,H);g.imageSmoothingQuality='high';g.drawImage(photo,(x0+230)*3,(270-y1)*3,w*3,h*3,16,16,W-32,H-32);g.globalCompositeOperation='screen';g.fillStyle='#565a60';g.fillRect(16,16,W-32,H-32);g.globalCompositeOperation='saturation';g.globalAlpha=.4;g.fillStyle='#777';g.fillRect(16,16,W-32,H-32);g.globalAlpha=1;g.globalCompositeOperation='source-over';
 const text=(t,u,v,z,ink,back)=>{g.font='800 '+z+'px Heebo,Arial,"Noto Sans Hebrew",sans-serif';g.textAlign='center';g.textBaseline='middle';g.direction='rtl';if(back){const q=g.measureText(t).width+14;g.fillStyle=back;g.fillRect(u-q/2,v-z*.66,q,z*1.32)}g.fillStyle=ink;g.fillText(t,u,v)};
 // the six sectors, ringed with a marker that was a little dry
 const ring=(u,v,r,ink)=>{g.strokeStyle=ink;g.lineCap='round';for(let k=0;k<3;k++){g.globalAlpha=.55;g.lineWidth=4.5-k;g.beginPath();for(let i=0;i<=44;i++){const a=i/42*6.283+.4,q=r*(1+.05*Math.sin(a*3+u)+.012*k);g[i?'lineTo':'moveTo'](u+q*Math.cos(a)*1.12,v+q*Math.sin(a))}g.stroke()}g.globalAlpha=1};
 sectors.forEach((q,i)=>{const p=points[q.at],u=X(p.u),v=Y(p.v),hot=i===3||i===4;ring(u,v,hot?44:36,hot?'#c8202a':'#1d49b4');text(String(i+1),u,v,34,hot?'#c8202a':'#1d49b4');text(q.name,u,v+(i===5?58:hot?-60:-52),19,'#fff',hot?'#a81a22':'#173a90')});
 // the way they are expected to go, the trucks, the reserve
 const arrow=(l,ink)=>{g.strokeStyle=g.fillStyle=ink;g.lineWidth=6;g.lineJoin='round';g.globalAlpha=.88;g.beginPath();l.forEach(([a,b],i)=>g[i?'lineTo':'moveTo'](X(a),Y(b)));g.stroke();const [a,b]=l.at(-2),[c,d]=l.at(-1),t=Math.atan2(Y(d)-Y(b),X(c)-X(a));g.beginPath();g.moveTo(X(c)+15*Math.cos(t),Y(d)+15*Math.sin(t));for(const k of [2.5,-2.5])g.lineTo(X(c)+15*Math.cos(t+k),Y(d)+15*Math.sin(t+k));g.fill();g.globalAlpha=1};
 arrow([[14,-6],[90,-22],[168,-48],[200,-62]],'#d4262f');arrow([[120,-24],[232,-34],[318,-50]],'#d4262f');arrow([[-52,4],[-22,1]],'#1d49b4');
 for(const [a,b,t] of [[-78,26,'חפ״ק'],[-30,-34,'במה'],[34,40,'פרשים'],[-26,64,'מד״א']])text(t,X(a),Y(b),17,'#14161a','#f5e37a');
 text('עצרת קפלן · פריסת כוחות · 12.12',W*.5,H-32,22,'#fff','#12151bdd');g.strokeStyle='#12151b';g.lineWidth=2;g.strokeRect(16,16,W-32,H-32);
 for(const k of [0,1])pic(q=>q.drawImage(S,k*512,0,512,512,0,0,512,512))
}
