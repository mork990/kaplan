// People: twenty photographed bodies with recorded movement, four levels of detail each, drawn in groups by the graphics chip.
// Bodies and motion come from Microsoft Rocketbox (MIT licence, see docs/THIRD_PARTY.md).
const peopleInfo=@@file:assets/people/people.json@@;
const peopleRaw="@@b64:assets/people/people.gz@@",peopleBody=@@webps:assets/people/body@@,peopleHead=@@webps:assets/people/head@@,peopleExtra=@@webps:assets/people/extra@@,peopleNrm=@@webps:assets/people/nrm@@;
// packed data is either base64 inside the page or, in the web build, the address of a file beside it
async function packed(s){
 if(!s.startsWith('file:'))return Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 const r=await fetch(s.slice(5),{cache:'no-cache'});if(!r.ok)throw Error('קובץ חסר: '+s.slice(5));
 const parts=[],read=r.body.getReader();for(let v;!(v=await read.read()).done;){parts.push(v.value);packed.got=(packed.got||0)+v.value.length;const l=$('load');if(l)(l.querySelector('i')||l.firstElementChild.appendChild(document.createElement('i'))).textContent=' '+(packed.got/1e6).toFixed(1)+' MB'}
 return new Uint8Array(await new Blob(parts).arrayBuffer())
}
async function gunzip(s){
 const b=await packed(s);if(b[0]!==31||b[1]!==139)return b.buffer;      // some hosts unpack on the way
 return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
// a list of pictures is either base64 inside the page or one packed file: how many, their sizes, then the pictures
async function pictures(l){
 if(Array.isArray(l))return Promise.all(l.map(b=>img('data:image/webp;base64,'+b)));
 const b=await gunzip(l),n=new Uint32Array(b.slice(0,4))[0],z=new Uint32Array(b.slice(4,4+n*4));let at=4+n*4;
 return Promise.all([...z].map(s=>{const u=URL.createObjectURL(new Blob([new Uint8Array(b,at,s)],{type:'image/webp'}));at+=s;return img(u).finally(()=>URL.revokeObjectURL(u))}))
}
const CROWD_MAX=1700;
function textureArray(unit,size,images,layers=images.length){
 const tex=gl.createTexture(),a=gl.TEXTURE_2D_ARRAY;gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(a,tex);
 gl.texStorage3D(a,Math.log2(size)+1,gl.RGBA8,size,size,layers);
 images.forEach((im,i)=>gl.texSubImage3D(a,0,0,0,i,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,im));
 gl.generateMipmap(a);gl.texParameteri(a,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(a,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(a,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(a,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(a,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
 return tex
}
function quatRows(q,o){
 const w=q[o],x=q[o+1],y=q[o+2],z=q[o+3],n=2/(w*w+x*x+y*y+z*z);
 return [1-n*(y*y+z*z),n*(x*y-w*z),n*(x*z+w*y),n*(x*y+w*z),1-n*(x*x+z*z),n*(y*z-w*x),n*(x*z-w*y),n*(y*z+w*x),1-n*(x*x+y*y)]
}
// pose every body in every frame once, so drawing only has to look matrices up
const SLOTS=38,PEAK={};
function poseTable(raw,off,layer){
 const {frames:F,bones:B,parent,people,names,clips,hipRef,palm}=peopleInfo,ids=Object.keys(people).filter(k=>!people[k].horse),ROW=SLOTS*12,out=new Float32Array(F*ROW),at=n=>names.indexOf(n);
 const q=new Int16Array(raw.slice(off,off+F*B*8)),hip=new Int16Array(raw.slice(off+F*B*8,off+F*B*8+F*6));
 const R=new Float32Array(F*B*9);for(let i=0;i<F*B;i++)R.set(quatRows(q,i*4),i*9);
 const kind=new Array(F).fill('');for(const [n,[s,l]] of Object.entries(clips))kind.fill(n,s,s+l);
 const P=new Float32Array(B*3),HR=at('R Hand'),HL=at('L Hand'),HD=at('Head'),CH=at('Spine2'),[pf,pn,pt]=palm;
 ids.forEach((id,v)=>{
  const J=people[id].joints,rest=people[id].rest,k=J[0][2]/hipRef,step=new Float32Array(B*3);
  for(let b=1;b<B;b++){const p=parent[b],m=rest[p],d=[0,1,2].map(i=>J[b][i]-J[p][i]);for(let a=0;a<3;a++)step[b*3+a]=m[0][a]*d[0]+m[1][a]*d[1]+m[2][a]*d[2]}
  const top11={};for(let f=0;f<F;f++){
   const base=f*ROW,g=f*B*9;
   for(let b=0;b<B;b++){
    const r=g+b*9,p=parent[b],o=base+b*12,m=rest[b],[x,y,z]=J[b];
    for(let a=0;a<3;a++){
     if(p<0)P[a]=hip[f*3+a]/1e4*k;else{const s=g+p*9+a*3;P[b*3+a]=P[p*3+a]+R[s]*step[b*3]+R[s+1]*step[b*3+1]+R[s+2]*step[b*3+2]}
     const u=R[r+a*3],w=R[r+a*3+1],h=R[r+a*3+2],c=o+a*4,A=u*m[0][0]+w*m[0][1]+h*m[0][2],C=u*m[1][0]+w*m[1][1]+h*m[1][2],D=u*m[2][0]+w*m[2][1]+h*m[2][2];
     out[c]=A;out[c+1]=C;out[c+2]=D;out[c+3]=P[b*3+a]-A*x-C*y-D*z
    }
   }
   if(!v){const e=P[HR*3+2],q=kind[f];if(!(top11[q]>e)){top11[q]=e;PEAK[q]=f}}
   // the last slot carries whatever is held: flag pole, placard or phone
   const turn=(h,d)=>[0,1,2].map(a=>R[g+h*9+a*3]*d[0]+R[g+h*9+a*3+1]*d[1]+R[g+h*9+a*3+2]*d[2]),spot=(h,s,l,n)=>{const d=turn(h,[0,1,2].map(i=>pf[i]*l-pn[i]*s*n));return d.map((c,a)=>c+P[h*3+a])},c=base+CH*12,K=kind[f];
   let o=spot(HR,1,.085,.028),up=turn(HR,pt),fw=[out[c],out[c+4],0],first=up;
   if(K==='text'||K==='film'){o=spot(HR,1,.10,.035);if(K==='film'){const l=[P[HL*3],P[HL*3+1],P[HL*3+2]];o=o.map((e,i)=>e*.6+l[i]*.4);o[2]+=.05}fw=first=[o[0]-P[HD*3]-.06,o[1]-P[HD*3+1],o[2]-P[HD*3+2]-.09];up=[0,0,1]}
   if(K==='guard'||K==='push'){const m=[0,1,2].map(a=>(P[HL*3+a]+P[HR*3+a])/2);o=[m[0]+fw[0]*.075,m[1]+fw[1]*.075,P[CH*3+2]-.10];up=first=[-.10*fw[0],-.10*fw[1],1]}
   if(K==='call'){o=spot(HR,1,.05,.03);up=first=turn(HR,pf);fw=turn(HR,pn)}
   const unit=e=>{const n=Math.hypot(...e)||1;return e.map(i=>i/n)},less=(e,d)=>{const n=e[0]*d[0]+e[1]*d[1]+e[2]*d[2];return unit(e.map((i,j)=>i-n*d[j]))};
   if(first===up){up=unit(up);fw=less(fw,up)}else{fw=unit(fw);up=less(up,fw)}
   const s=[up[1]*fw[2]-up[2]*fw[1],up[2]*fw[0]-up[0]*fw[2],up[0]*fw[1]-up[1]*fw[0]];
   for(let a=0;a<3;a++){const e=base+(SLOTS-1)*12+a*4;out[e]=fw[a];out[e+1]=s[a];out[e+2]=up[a];out[e+3]=o[a]}
  }
  layer(v,out)
 })
}
// the horses have a skeleton of their own and share the table: their layers hold a walk and a stand
function horseTable(raw,off,layer){
 const {people,horse}=peopleInfo,F=horse.frames,B=horse.parent.length,ROW=SLOTS*12,q=new Int16Array(raw.slice(off,off+F*B*8)),hip=new Int16Array(raw.slice(off+F*B*8,off+F*B*8+F*6)),P=new Float32Array(B*3);
 Object.keys(people).forEach((id,v)=>{if(!people[id].horse)return;const J=people[id].joints,out=new Float32Array(F*ROW),R=[];
  for(let f=0;f<F;f++)for(let b=0;b<B;b++){
   const r=R[b]=quatRows(q,(f*B+b)*4),p=horse.parent[b],[x,y,z]=J[b],o=f*ROW+b*12;
   for(let a=0;a<3;a++){if(p<0)P[a]=hip[f*3+a]/1e4;else P[b*3+a]=P[p*3+a]+R[p][a*3]*(x-J[p][0])+R[p][a*3+1]*(y-J[p][1])+R[p][a*3+2]*(z-J[p][2]);
    const c=o+a*4;out[c]=r[a*3];out[c+1]=r[a*3+1];out[c+2]=r[a*3+2];out[c+3]=P[b*3+a]-r[a*3]*x-r[a*3+1]*y-r[a*3+2]*z}
  }
  layer(v,out,F)})
}
function propMeshes(){
 const V=[],I=[],at={};
 const vert=(x,y,z,u,v,part,n)=>V.push(x,y,z,part,255,n[0],n[1],n[2],u,v);
 const open=()=>[V.length/10,I.length],close=(name,[,i])=>at[name]=[i,I.length-i];
 const tube=(r,z0,z1,part)=>{const b=V.length/10,k=7;for(let i=0;i<=k;i++){const a=i/k*Math.PI*2;for(const z of [z0,z1])vert(r*Math.cos(a),r*Math.sin(a),z,0,0,part,[Math.cos(a),Math.sin(a),0])}for(let i=0;i<k;i++){const a=b+i*2;I.push(a,a+2,a+1,a+1,a+2,a+3)}};
 const sheet=(w,h,x,z,nx,nz,part)=>{const b=V.length/10;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)vert(x+w*i/nx,0,z+h*j/nz,i/nx,1-j/nz,part,[0,1,0]);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=b+j*(nx+1)+i;I.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}};
 let o=open();tube(.0105,-.62,1.55,11);sheet(1.12,.80,0,.72,12,6,10);close('flag',o);
 o=open();tube(.0105,-.62,1.55,11);sheet(1.12,.80,0,.72,5,2,10);close('flagFar',o);
 o=open();tube(.0125,-.34,.74,11);{const b=V.length/10,w=.37,h=.27,e=.34;for(const [y,z] of [[-w,e],[w,e],[w,e+h*2],[-w,e+h*2]])vert(.016,y,z,.5+y/w*.5,1-(z-e)/(h*2),12,[1,0,0]);I.push(b,b+1,b+2,b,b+2,b+3)}close('sign',o);
 o=open();{const w=.037,h=.078,d=.0045,r=.011,L=[];for(const [cy,cz,a0] of [[w-r,h-r,0],[-w+r,h-r,1],[-w+r,-h+r,2],[w-r,-h+r,3]])for(let i=0;i<=3;i++){const a=(a0+i/3)*Math.PI/2;L.push([cy+r*Math.cos(a),cz+r*Math.sin(a),Math.cos(a),Math.sin(a)])}const N=L.length;
  for(const s of [-1,1]){const b=V.length/10;for(const [y,z] of L)vert(s*d+.02,y,z+.05,s<0?2.5+y/w*.5:-1.5+y/w*.5,s<0?2.5-z/h*.5:.5+z/h*.5,13,[s,0,0]);for(let i=1;i<N-1;i++)s>0?I.push(b,b+i,b+i+1):I.push(b,b+i+1,b+i)}
  const b=V.length/10;for(const [y,z,ny,nz] of L)for(const s of [-1,1])vert(s*d+.02,y,z+.05,-3,.5,13,[0,ny,nz]);for(let i=0;i<N;i++){const p=b+i*2,q=b+(i+1)%N*2;I.push(p,q,p+1,p+1,q,q+1)}}close('phone',o);
 // a news camera: body, lens, viewfinder, light
 o=open();{const block=(cx,cy,cz,sx,sy,sz)=>{for(const [n,u,v] of [[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]]){const b=V.length/10,s=[sx,sy,sz];for(const [p,q] of [[-1,-1],[1,-1],[1,1],[-1,1]])vert(...[0,1,2].map(i=>[cx,cy,cz][i]+s[i]*(n[i]+u[i]*p+v[i]*q)),0,0,13,n);I.push(b,b+1,b+2,b,b+2,b+3)}};
  block(.02,0,.06,.13,.055,.075);block(.21,0,.06,.065,.042,.042);block(.285,0,.06,.02,.052,.052);block(-.02,.085,.10,.045,.03,.025);block(.05,0,.165,.07,.014,.014);block(.10,0,.20,.028,.035,.022)}close('camera',o);
 // a riot shield: clear plastic, bent round the one who holds it
 o=open();{const w=.27,h=.50,N=8,b=V.length/10;for(let j=0;j<=1;j++)for(let i=0;i<=N;i++){const u=i/N*2-1,y=w*u;vert(-.11*u*u,y,(j*2-1)*h,i/N,1-j,16,[.93,.36*u,0])}for(let i=0;i<N;i++){const a=b+i;I.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}}close('shield',o);
 // an umbrella: eight ribs, cloth that hangs a little between them
 o=open();tube(.007,-.10,.70,11);tube(.013,-.12,-.02,18);{const N=24,M=4,b=V.length/10,R_=.53;for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,t=j/M,s=Math.abs(Math.cos(a*4)),r=R_*Math.sin(t*1.25)/Math.sin(1.25)*(1-.085*(1-s)*t),zz=.70-.215*(1-Math.cos(t*1.25))/(1-Math.cos(1.25))-.018*(1-s)*t;vert(r*Math.cos(a)-.06,r*Math.sin(a),zz,i/N,t,17,[Math.cos(a)*.75*t,Math.sin(a)*.75*t,1-.35*t])}for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=b+j*(N+1)+i;I.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2)}}close('umbrella',o);
 for(const [name,tip] of [['flare',14],['flareOn',15]]){o=open();tube(.0135,-.06,.21,14);tube(.0150,-.07,-.055,14);tube(.0145,.205,.225,tip);close(name,o)}
 return {V:new Float32Array(V),I:new Uint16Array(I),at}
}
function propArt(photo){
 const pics=[],pic=f=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');f(g);pics.push(c)};
 pic(g=>{g.fillStyle='#f4f5f3';g.fillRect(0,0,512,512);g.fillStyle='#1c49a8';g.fillRect(0,48,512,80);g.fillRect(0,384,512,80);g.strokeStyle='#1c49a8';g.lineWidth=13;for(const s of [1,-1]){g.beginPath();for(let i=0;i<3;i++){const a=-Math.PI/2*s+i*Math.PI*2/3;g[i?'lineTo':'moveTo'](256+61*Math.cos(a),256+84*Math.sin(a))}g.closePath();g.stroke()}});
 const board=(bg,ink,lines,line2)=>pic(g=>{g.fillStyle=bg;g.fillRect(0,0,512,512);const n=g.createLinearGradient(0,0,512,512);n.addColorStop(0,'rgba(255,255,255,.10)');n.addColorStop(1,'rgba(0,0,0,.12)');g.fillStyle=n;g.fillRect(0,0,512,512);g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';g.direction='rtl';lines.forEach((s,i)=>{let z=190;do{g.font='900 '+z+'px Arial,"Noto Sans Hebrew",sans-serif';z-=6}while(g.measureText(s).width>452);g.save();g.translate(256,256+(i-(lines.length-1)/2)*200);g.scale(1,1.36);g.fillText(s,0,0);g.restore()});if(line2){g.fillStyle=line2;g.fillRect(40,470,432,14)}});
 board('#f3f1ea','#14357f',['העם','החליט'],'#14357f');board('#173a86','#ffffff',['משילות','עכשיו']);board('#f5f3ee','#1b1b1d',['הרוב','קובע'],'#c02a2a');board('#b8232a','#fff7ea',['לא מוותרים','על המדינה']);board('#ffffff','#1d4fae',['עם אחד','דגל אחד'],'#1d4fae');board('#f0c53a','#16181d',['צדק','לכולם']);
 pic(g=>{const n=g.createLinearGradient(0,0,0,512);n.addColorStop(0,'#1a1f2c');n.addColorStop(.45,'#6b5a4c');n.addColorStop(1,'#23211f');g.fillStyle=n;g.fillRect(0,0,512,512);for(let i=0;i<60;i++){g.fillStyle=i%5?'rgba(20,18,20,.7)':'rgba(255,214,150,.9)';const s=i%5?46:9;g.fillRect(i*79%512,i%5?250+i*37%200:70+i*41%180,s,s*1.5)}g.fillStyle='#e33';g.beginPath();g.arc(256,455,26,0,7);g.fill()});
 // the screen on the stage, drawn squeezed: it is twice as wide as it is high
 const wide=f=>pic(g=>{g.save();g.scale(.5,1);f(g);g.restore()}),line=(g,s,y,z,c)=>{g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.direction='rtl';do{g.font='900 '+z+'px Arial,"Noto Sans Hebrew",sans-serif';z-=6}while(g.measureText(s).width>930);g.fillText(s,512,y)};
 wide(g=>{const n=g.createLinearGradient(0,0,1024,512);n.addColorStop(0,'#0b2f86');n.addColorStop(.55,'#1650c4');n.addColorStop(1,'#0a2464');g.fillStyle=n;g.fillRect(0,0,1024,512);g.globalAlpha=.16;g.fillStyle='#fff';for(let i=0;i<9;i++){g.beginPath();g.moveTo(i*150-160,512);g.lineTo(i*150-60,512);g.lineTo(i*150+190,0);g.lineTo(i*150+90,0);g.fill()}g.globalAlpha=1;line(g,'העם החליט',205,250,'#fff');line(g,'עצרת בקפלן · הערב 20:30',395,86,'#ffd76a')});
 wide(g=>{g.fillStyle='#eef0f2';g.fillRect(0,0,1024,512);g.fillStyle='#1746b0';g.fillRect(0,52,1024,78);g.fillRect(0,382,1024,78);g.strokeStyle='#1746b0';g.lineWidth=15;for(const s of [1,-1]){g.beginPath();for(let i=0;i<3;i++){const a=-Math.PI/2*s+i*Math.PI*2/3;g[i?'lineTo':'moveTo'](512+92*Math.cos(a),256+92*Math.sin(a))}g.closePath();g.stroke()}});
 wide(g=>{g.fillStyle='#0a1a3c';g.fillRect(0,0,1024,512);line(g,'העצרת הסתיימה',190,170,'#fff');line(g,'סעו הביתה בזהירות',360,120,'#ffd76a')});
 wide(g=>{g.fillStyle='#17110c';g.fillRect(0,0,1024,512);line(g,'קפה הפינה',262,104,'#ffd79a')});
 // the words on vests and shields, white on black: two columns, four rows
 pic(g=>{g.fillStyle='#000';g.fillRect(0,0,512,512);['סדרן','הידברות','מתנדב','מד״א','כבאות','נתיבי/איילון','תיעוד','משטרה'].forEach((s,i)=>{const l=s.split('/');g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.direction='rtl';l.forEach((t,j)=>{let z=l.length>1?66:104;do{g.font='900 '+z+'px Arial,"Noto Sans Hebrew",sans-serif';z-=4}while(g.measureText(t).width>232);g.fillText(t,128+256*(i%2),66+128*(i>>1)+(j-(l.length-1)/2)*58)})})});
 if(photo)mapSheet(photo,pic);return pics
}
@@file:src/render/map-sheet.js@@
const TOPS=['#2b3342','#3c434d','#1d1f23','#626b58','#7a3335','#47607f','#8c877b','#a3a6aa','#4d5a6d','#6d6050','#d6d2c8','#29425f','#4b4b50','#7f6549','#31524a','#83403a','#e2dfd8','#46566f','#7d8794','#51597a'].map(rgbHex),SUITS=['#262a33','#2c2d30','#3a3c40','#1c1d20','#4a4640','#3b3f38','#5b5c5e','#2a3444','#51483d','#33343c'].map(rgbHex),SHIRTS=['#e4e7ea','#c6d2e2','#ece9e1','#a9bcd4','#d3d8dc','#8fa3bd','#dcd2c2','#3f4c60'].map(rgbHex),LOWS=['#3d4a62','#2f3a4c','#202226','#4c586c','#5e5648','#33343a','#65708a','#28303f'].map(rgbHex);
function rgbHex(h){return [1,3,5].map(i=>parseInt(h.substr(i,2),16))}
// clips that women do their own way, and names used by older scenes
const HERS={idle:'idlef',idle2:'idlef',talk:'talkf',talk2:'talkf',cheer:'cheerf',cheer2:'cheerf',clap:'clapf',walk:'walkf',walk2:'walkf',run:'runf'},WALKS={walkflag:'walk2',walkhl:'walk2',walkhr:'walk2',walkumb:'walk2'},SHELTER={idle:1,idle2:1,idlef:1,hips:1,listen:1,talk:1,talk2:1,clap:1,cheer:1,cheer2:1,walk:2,walk2:2},PACE=['walk','walk2','walkf','run','runf'];
// how much a mouth moves: below a half it is talk, above it shouting
const VOICE={talk:.4,talkf:.4,talk2:.4,call:.3,angry:.95,angry2:.95,cheer:1,cheer2:1,cheerf:1,fist:1};
// Data that changes from picture to picture goes through several buffers in turn: the card may still be reading the last ones
function bufferRing(bytes,copies=8){
 const all=Array.from({length:copies},()=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.DYNAMIC_DRAW);return b});let i=0;
 const R={now:all[0],fill(view,len){R.now=all[i=(i+1)%copies];gl.bindBuffer(gl.ARRAY_BUFFER,R.now);gl.bufferSubData(gl.ARRAY_BUFFER,0,view,0,len)}};return R
}
async function createPeople(light){
 const bytes=await gunzip(peopleRaw),weak=(navigator.deviceMemory||8)<6,pics=async(l,size)=>{const a=await pictures(l),w=weak?size/2:size;return a.map(im=>{if(im.naturalWidth===w)return im;const c=document.createElement('canvas');c.width=c.height=w;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,0,0,w,w);return c})},SZ=weak?.5:1;
 const [body,head,extra,nrm]=await Promise.all([pics(peopleBody,768),pics(peopleHead,768),pics(peopleExtra,512),pics(peopleNrm,512)]);
 const info=peopleInfo,ids=Object.keys(info.people),list=ids.map(k=>Object.assign(info.people[k],{tone:info.people[k].avg.map(a=>Math.pow(a/255,2.2)),formal:' m2 f2 f3 f8 '.includes(' '+k+' '),shirt:k==='m9'||k==='m11',afro:k==='m10'?1:0})),clips=info.clips,vb=info.verts*24,ib=info.indices*4;
 const U={bones:16,body:17,head:18,nrm:19,props:20,extra:28};
 textureArray(U.body,768*SZ,body);textureArray(U.head,768*SZ,head);textureArray(U.extra,512*SZ,extra);textureArray(U.nrm,512*SZ,nrm);textureArray(U.props,512,propArt(await img(mapPhoto).catch(()=>null)));
 gl.activeTexture(gl.TEXTURE0+U.bones);gl.bindTexture(gl.TEXTURE_2D_ARRAY,gl.createTexture());gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA16F,SLOTS*3,info.frames,ids.length);
 const laid=(v,out,F=info.frames)=>gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,v,SLOTS*3,F,1,gl.RGBA,gl.FLOAT,out);poseTable(bytes,vb+ib,laid);horseTable(bytes,vb+ib+info.frames*(info.bones*8+6),laid);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D_ARRAY,p,gl.NEAREST);
 const SIZES='const float SPAN='+info.span.toFixed(3)+';const int BODIES='+ids.length+';\n',who=new Float32Array(ids.length*4),look=new Float32Array(ids.length*4);list.forEach((p,i)=>{who.set([...(p.horse?[0,0,0]:p.joints[6]),p.i],i*4);look.set([...p.tone,p.horse?2:1,0],i*4)});
 const each=p=>{gl.useProgram(p);gl.uniform4fv(gl.getUniformLocation(p,'who[0]'),who);gl.uniform4fv(gl.getUniformLocation(p,'look[0]'),look)};
 // the same program twice: `prog` can leave holes (hair, mirror), `solid` never does and lets the card skip what is hidden
 const build=def=>shader(uniforms+SIZES+`@@file:src/shaders/night/people.vert@@`,def+uniforms+nightLight+`@@file:src/shaders/night/people.frag@@`),prog=build(''),solid=build('#define SOLID\n');
 const shade=shader(uniforms+`@@file:src/shaders/night/contact.vert@@`,`@@file:src/shaders/night/contact.frag@@`);
 const dark=shader(uniforms+SIZES+`@@file:src/shaders/night/people.vert@@`,'void main(){}');
 const loc=(p,names)=>Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(p,n)])),PARTS=['detail','tick','wind','torch'],L=loc(prog,PARTS),Lq=loc(solid,PARTS),Ls=loc(shade,['kind']),Ld=loc(dark,['tick','wind']);let me=-1,stalls=[];      // stalls: where the horses stand, so that nobody walks through one
 for(const q of [prog,solid,dark]){each(q);for(const [n,u] of Object.entries(U))gl.uniform1i(gl.getUniformLocation(q,n),u)}
 const data=new ArrayBuffer(CROWD_MAX*3*44),F32=new Float32Array(data),U8=new Uint8Array(data),insts=bufferRing(data.byteLength);
 const buffer=(target,d)=>{const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,d,gl.STATIC_DRAW);return b};
 const instanceAt=o=>{gl.bindBuffer(gl.ARRAY_BUFFER,insts.now);gl.vertexAttribPointer(6,4,gl.FLOAT,false,44,o);gl.vertexAttribPointer(7,4,gl.FLOAT,false,44,o+16);gl.vertexAttribIPointer(8,3,gl.UNSIGNED_INT,44,o+32)};
 const bodyVao=gl.createVertexArray();gl.bindVertexArray(bodyVao);buffer(gl.ARRAY_BUFFER,new Uint8Array(bytes,0,vb));
 gl.vertexAttribPointer(0,3,gl.SHORT,true,24,0);gl.vertexAttribPointer(1,2,gl.UNSIGNED_BYTE,false,24,6);gl.vertexAttribPointer(2,4,gl.BYTE,true,24,8);gl.vertexAttribPointer(3,2,gl.UNSIGNED_SHORT,true,24,12);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,false,24,16);gl.vertexAttribPointer(5,4,gl.UNSIGNED_BYTE,true,24,20);
 for(let i=0;i<9;i++){gl.enableVertexAttribArray(i);if(i>5)gl.vertexAttribDivisor(i,1)}instanceAt(0);
 buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(bytes,vb,ib));gl.bindVertexArray(null);
 const pm=propMeshes(),propVao=gl.createVertexArray();gl.bindVertexArray(propVao);buffer(gl.ARRAY_BUFFER,pm.V);
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0);gl.vertexAttribPointer(1,2,gl.FLOAT,false,40,12);gl.vertexAttribPointer(2,3,gl.FLOAT,false,40,20);gl.vertexAttribPointer(3,2,gl.FLOAT,false,40,32);
 for(let i=0;i<9;i++){if(i!==4&&i!==5)gl.enableVertexAttribArray(i);if(i>5)gl.vertexAttribDivisor(i,1)}instanceAt(0);buffer(gl.ELEMENT_ARRAY_BUFFER,pm.I);gl.bindVertexArray(null);
 const quad=buffer(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1])),castData=new Float32Array(CROWD_MAX*8+64),castBufs=bufferRing(castData.byteLength),castVao=gl.createVertexArray();
 gl.bindVertexArray(castVao);gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);
 for(const i of [1,2]){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null);
 const horses=ids.map((k,i)=>i).filter(i=>list[i].horse),men=ids.map((k,i)=>i).filter(i=>!list[i].police&&!list[i].female&&!list[i].horse),women=ids.map((k,i)=>i).filter(i=>!list[i].police&&list[i].female),police=ids.map((k,i)=>i).filter(i=>list[i].police);
 const X=new Float32Array(CROWD_MAX*4),A=new Float32Array(CROWD_MAX*4),K=new Uint8Array(CROWD_MAX*12),W=new Uint8Array(CROWD_MAX),H=new Uint8Array(CROWD_MAX),O=new Uint8Array(CROWD_MAX);let n=0;const stats={people:0,drawn:0,calls:0,tris:0,count:()=>n};
 const rnd=(s,k)=>{const v=Math.sin(s*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)},pick=(l,r)=>l[Math.min(l.length-1,Math.floor(r*l.length))];
 // the clothes of somebody: colour of the top and whether it is dyed, then the same for the trousers. Near and far agree, so nobody changes clothes on the way
 const dress=(v,s)=>{const p=list[v];return [pick(p.shirt?SHIRTS:p.formal?SUITS:TOPS,rnd(s,2)),!p.police&&p.avg[0]>48&&rnd(s,8)<(p.shirt?.6:p.formal?.75:.76),pick(LOWS,rnd(s,3)),!p.police&&p.avg[1]>44&&rnd(s,10)<.5]};
 // held: 0 nothing, 1 flag, 2 placard, 3 phone, 8 umbrella (it opens by itself when it rains)
 let wetHour=0;const habits=new Map;
 function add(v,px,py,pz,yaw,clip,time,seed,held=0,size=0,top=null,only=false){
  if(n>=CROWD_MAX)return;if(clip!=='ride'&&clip!=='bike')for(const m of stalls){const a=px-m[0],b=py-m[1],c=Math.cos(m[2]),s=Math.sin(m[2]),u=(a*c+b*s-.1)/1.95,w=(b*c-a*s)/.92,r=Math.hypot(u,w);if(r<1){const k=(w<0?-1:1)*(Math.sqrt(1-u*u)-Math.abs(w))*.92;px-=s*k;py+=c*k}}
  if(keepOut.length&&only!==1)for(const m of keepOut){const q=moved(m,px,py,seed,list[v].police||top||seed>149&&seed<250?.14:.6);if(q)[px,py]=q}
  const p=list[v],moving=clip.startsWith('walk')||clip.startsWith('run'),near=talk11&&(seed&255)===talk11.seed&&!moving&&Math.abs(px-talk11.x)+Math.abs(py-talk11.y)<.8;
  if(near){const e=clamp((clock-talk11.from)*2.2)*clamp((talk11.until-clock)*1.6),k=e*e*(3-2*e),to=Math.atan2(y-py,x-px);yaw+=Math.atan2(Math.sin(to-yaw),Math.cos(to-yaw))*k;if(k>.5&&held!==1&&held!==2)clip='talk'}
  if(wetHour&&!held&&!p.police&&!top&&SHELTER[clip]&&!(size&&size<.8)&&brolly(seed,wetHour)){held=8;clip=SHELTER[clip]>1?'walkumb':'umb'}
  if(moving&&(held===1||held===2)&&clip[0]==='w')clip='walkflag';else if(p.female&&HERS[clip])clip=HERS[clip];
  // walking is timed by the metres covered, so that feet stay where they are put
  const [s,l,fps]=clips[clip]||clips.idle,frame=moving?time/info.walk[Math.max(0,PACE.indexOf(WALKS[clip]||clip))]*fps:time*fps,t=(frame%l+l)%l,f=Math.floor(t),i=n*4,o=n*12;
  // from one movement to the next in a third of a second: the last picture of the old one melts into the new one
  let f0=s+f,f1=s+(f+1)%l,mix=t-f;{const key=v*1e6+(seed|0),q=habits.get(key)||{at:-99};if(q.at<-90)habits.set(key,q);
   if(clock-q.at>.6||clock<q.at||Math.abs(px-q.x)+Math.abs(py-q.y)>1.5){q.clip=clip;q.from=-99}else if(q.clip!==clip){q.clip=clip;q.from=clock;q.old=q.now;q.turn=q.yaw}
   const k=(clock-q.from)*3.1;q.now=mix>.5?f1:f0;q.at=clock;q.x=px;q.y=py;if(k<1){f0=q.old;f1=q.now;mix=k*k*(3-2*k);yaw=q.turn+Math.atan2(Math.sin(yaw-q.turn),Math.cos(yaw-q.turn))*mix}q.yaw=yaw}
  X[i]=px;X[i+1]=py;X[i+2]=pz;X[i+3]=yaw;A[i]=f0;A[i+1]=f1;A[i+2]=v+Math.min(.99,mix);A[i+3]=size||(.965+.075*rnd(seed,1));
  // most keep the clothes they were photographed in; the rest get the same cloth in another colour
  const suit=dress(v,seed);K.set(suit[0],o);K[o+3]=255*(near&&!moving?.45:(VOICE[clip]??(held===1||held===2?rnd(seed,6)<.55?.8:0:0))*(clip in VOICE&&VOICE[clip]>.6?.55+.45*rnd(seed,6):1));K.set(suit[2],o+4);K[o+7]=Math.floor(Math.pow(rnd(seed,7),2.)*(p.police?.35:.70)*255);
  K[o+8]=suit[1]?Math.min(239,255*(.72+.28*rnd(seed,9))):0;{const bare=p.kippah&&!p.afro&&rnd(seed,4)<.62,cap=p.cap&&p.afro!==1&&!bare&&rnd(seed,11)<(p.female?.12:.34);K[o+9]=(suit[3]?120:0)+(cap?10+12*Math.floor(rnd(seed,12)*7.99):0)}K[o+10]=p.kippah&&!p.afro&&rnd(seed,4)<.62?20+30*Math.floor(rnd(seed,5)*7.99):0;if(top){K.set(top.slice(0,3),o);K[o+8]=top[4]?240+top[4]:250;K[o+9]=K[o+9]%120;if(top[3]){K.set(top.slice(0,3),o+4);K[o+9]+=120}}if(size&&size<.8){K[o+10]=0;K[o+9]-=K[o+9]%120}K[o+11]=seed&255;W[n]=v;H[n]=held;O[n]=only===true?1:0;n++
 }
 // a mounted officer: metres walked move the legs, otherwise the horse stands and shifts its weight
 function mount(i,px,py,pz,yaw,metres,going,seed){
  if(n>=CROWD_MAX-1)return;const h=info.horse,grey=i===1,j=n*4,o=n*12,[s,l]=going?h.walk:h.stand,t=((going?metres/h.stride*l:clock*15+seed*31)%l+l)%l,f=Math.floor(t);
  X[j]=px;X[j+1]=py;X[j+2]=pz;X[j+3]=yaw;A[j]=s+f;A[j+1]=s+(f+1)%l;A[j+2]=horses[i===2?1:0]+Math.min(.99,t-f);A[j+3]=[1.,1.03,.97][i%3];K.fill(0,o,o+12);K.set([186,182,176],o);K[o+8]=grey?235:0;K[o+11]=seed;W[n]=horses[i===2?1:0];H[n]=0;O[n]=0;n++;
  const bob=going?.014*Math.sin(t/l*12.566+.4):.003*Math.sin(clock*1.3+seed),k=n,b=[1.,1.03,.97][i%3];add(police[i===1?1:4]??police[0],px-.06*Math.cos(yaw),py-.06*Math.sin(yaw),pz+(1.50+bob)*b,yaw,'ride',clock*.9+seed,seed+7,0,.98);if(n>k)K[k*12+10]=255
 }
 // somebody on a motorcycle: the place is the seat
 function rider(v,px,py,pz,yaw,time,seed,top){const k=n;add(v,px,py,pz,yaw,'bike',time,seed,0,.97,top);if(n>k)K[k*12+10]=255}
 // who stands under the finger: people as upright capsules
 function touch(o,d,reach=9,fine=1){
  let best=null,at=reach;for(let i=0;i<n;i++){if(i===me||O[i]||list[W[i]].horse)continue;const j=i*4,ax=X[j]-o[0],ay=X[j+1]-o[1],h=d[0]*d[0]+d[1]*d[1],t=(ax*d[0]+ay*d[1])/h;if(t<.3||t>at)continue;const zz=o[2]+d[2]*t-X[j+2];if(zz<-.1||zz>1.95||Math.hypot(ax-d[0]*t,ay-d[1]*t)>.30+.012*t*fine)continue;at=t;best={i,v:W[i],x:X[j],y:X[j+1],z:X[j+2],seed:K[i*12+11],d:t}}return best}
 // how many bodies stand between two places
 function between(ax,ay,bx,by){const u=bx-ax,v=by-ay,l=Math.hypot(u,v);let m=0;for(let i=0;i<n;i++){if(i===me)continue;const a=X[i*4]-ax,b=X[i*4+1]-ay,s=(a*u+b*v)/l;if(s>.5&&s<l-.5&&Math.abs(a*v-b*u)/l<(list[W[i]].horse?1.1:.34)+.05)m++}return m}
 const slots=[];
 function plan(cam,mirror){
  const groups=new Map(),put=(k,i)=>{let g=groups.get(k);if(!g)groups.set(k,g=[]);g.push(i)};let shown=0;const q=(opt.quality&&tier<2?1:.62)*clamp(330/Math.max(1,n),.74,1);      // the thicker the crowd, the sooner a body gets lighter
  for(let i=0;i<n;i++){
   if(i===me&&!cam.lamp)continue;
   const j=i*4,dx=X[j]-cam.x,dy=X[j+1]-cam.y,dz=X[j+2]+1-cam.z,D=dx*cam.sn+dy*cam.cs,F=D*cam.cp+dz*cam.sp,r=H[i]===1?2.9:list[W[i]].horse?2.3:1.5;
   if(F<-r||Math.abs(dx*cam.cs-dy*cam.sn)>F*cam.w+r*cam.hw||Math.abs(dz*cam.cp-D*cam.sp)>F*cam.h+r*cam.hh)continue;
   const d=(!cam.lamp&&!cam.coarse11&&zoom11<.62?Math.max(zoom11,.46):1)*(cam.lamp?Math.hypot(X[j]-x,X[j+1]-y,X[j+2]+1-z):Math.hypot(dx,dy,dz))*(cam.coarse||1);if(!cam.lamp&&d<.36||mirror&&d>(tier<1?34:22)||cam.lamp&&Math.hypot(X[j]-cam.fx,X[j+1]-cam.fy)>cam.r)continue;
   const p=list[W[i]],l=p.horse&&!cam.lamp&&!mirror?(d<6*q?0:d<12*q?1:d<20*q?2:d<38*q?3:4):cam.lamp?(d<2.2?2:d<6?3:4):mirror?(d<3.5?3:4):d<2.9*q?0:d<5.4*q?1:d<12*q?2:d<25*q?3:4;if(!O[i]){put(l*1000+W[i],i);shown++}else if(d>78||mirror||cam.lamp)continue;
   if(H[i]&&!(H[i]===7&&(mirror||cam.lamp)))put(9000+(H[i]===1?(d<22&&!mirror?0:1):H[i]),i)
  }
  if(!mirror&&!cam.lamp)stats.drawn=shown;return groups
 }
 // who is drawn and where, sent to the card before the picture is opened; then painted in two goes: bodies from near to far, and later the hair
 function prepare(cam,mirror){
  if(!n)return null;const groups=[...plan(cam,mirror)].sort((a,b)=>a[0]-b[0]),runs=[];let o=0;
  for(const [k,g] of groups){runs.push([k,o,g.length]);for(const i of g){const b=o*11;for(let j=0;j<4;j++){F32[b+j]=X[i*4+j];F32[b+4+j]=A[i*4+j]}const c=o*44+32,e=i*12;for(let j=0;j<12;j++)U8[c+j]=K[e+j];o++}}
  if(o)insts.fill(U8,o*44);return {cam,mirror,runs,from:insts.now}
 }
 function paint(job,hair=false,cover=false){
  if(!job||!job.runs.length)return;const {cam,mirror,runs}=job,cut=hair||mirror,p_=cam.lamp?dark:cut?prog:solid,Q=cam.lamp?Ld:cut?L:Lq;insts.now=job.from;
  gl.useProgram(p_);gl.uniform1f(Q.tick,clock);if(!cam.lamp)gl.uniform1f(Q.torch,torches());gl.uniform2f(Q.wind,.93+.2*Math.sin(clock*.21),-.35+.3*Math.sin(clock*.13));let detail=-1,vao=null,props_=false;const cull=!cut&&!cam.lamp;if(cull)gl.enable(gl.CULL_FACE);
  for(const [k,at,m] of runs){
   if(k<9000){const p=list[k%1000],l=Math.floor(k/1000),[s,all,loose]=p.lods[l],h=p.horse?0:loose,c=cam.lamp||mirror?all:hair?h:all-h;if(!c)continue;
    if(vao!==bodyVao)gl.bindVertexArray(vao=bodyVao);instanceAt(at*44);
    if(!cam.lamp){const d=l<3&&!mirror?1:0;if(d!==detail)gl.uniform1f(Q.detail,detail=d)}
    gl.drawElementsInstanced(gl.TRIANGLES,c,gl.UNSIGNED_INT,(hair?s+all-h:s)*4,m);stats.tris+=c/3*m}
   else if(hair===(k===9007)){if(cull)gl.disable(gl.CULL_FACE);const [s,c]=pm.at[['flag','flagFar','sign','phone','camera','flare','flareOn','shield','umbrella'][k-9000]];if(hair&&cover){gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.uniform1f(Q.detail,detail=2)}if(vao!==propVao)gl.bindVertexArray(vao=propVao);instanceAt(at*44);if(!props_){gl.vertexAttrib4f(4,SLOTS-1,0,0,0);gl.vertexAttrib4f(5,1,0,0,0);props_=true}if(!cam.lamp&&detail!==0&&detail!==2)gl.uniform1f(Q.detail,detail=0);gl.drawElementsInstanced(gl.TRIANGLES,c,gl.UNSIGNED_SHORT,s*2,m);stats.tris+=c/3*m}
   else continue;stats.calls++
  }
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.disable(gl.CULL_FACE);gl.bindVertexArray(null)
 }
 function shadows(cam,more){
  let m=0;for(let i=0;i<n;i++){if(i===me||O[i]||K[i*12+10]===255)continue;const j=i*4,dx=X[j]-cam.x,dy=X[j+1]-cam.y;if(dx*cam.sn+dy*cam.cs<-3||dx*dx+dy*dy>3600)continue;for(const e of list[W[i]].horse?[-.62,.5]:[0]){const l=light(X[j],X[j+1],1),b=m*8;castData[b]=X[j]+e*Math.cos(X[j+3]);castData[b+1]=X[j+1]+e*Math.sin(X[j+3]);castData[b+2]=X[j+2];castData[b+3]=0;const h=Math.hypot(l[0],l[1])||1e-3,k=Math.min(3.4,1.7*h/Math.max(.25,l[2]));castData[b+4]=-l[0]/h;castData[b+5]=-l[1]/h;castData[b+6]=Math.max(.45,k);castData[b+7]=Math.min(.62,1.05*Math.hypot(...l))*(cam.live?cam.live(X[j],X[j+1]):1);m++}}
  if(more)for(const [a,b,c,r,h_] of more){if(m>=CROWD_MAX)break;const l=light(a,b,1),o=m*8,h=Math.hypot(l[0],l[1])||1e-3;castData.set([a,b,c,r/.34-1,-l[0]/h,-l[1]/h,Math.max(.3,Math.min(2.6,h_*h/Math.max(.25,l[2]))),Math.min(.55,.95*Math.hypot(...l))],o);m++}
  if(m)castBufs.fill(castData,m*8);return m
 }
 function paintShadows(m){
  if(!m)return;gl.useProgram(shade);gl.bindVertexArray(castVao);gl.bindBuffer(gl.ARRAY_BUFFER,castBufs.now);for(const i of [1,2])gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,(i-1)*16);gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.SRC_COLOR);gl.depthMask(false);
  for(const k of [1,0]){gl.uniform1f(Ls.kind,k);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,m);stats.calls++}
  gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null)
 }
 // a picture of every civilian in a few poses from eight sides: colour in one layer; in the other the shape and which cloth may be dyed
 function atlas(poses){
  const bodies=[...men,...women],src=`@@file:src/shaders/night/people.frag@@`,cut=src.indexOf(' vec3 c,d;probe(P,n,c,d);vec3 all_'),fs=src.slice(0,cut).replace('out vec4 color;','layout(location=0)out vec4 color;layout(location=1)out vec4 shape;')+'float cloth=0.,upper=0.;if(id==1||id==2){cloth=clamp((texture(body,vec3(uv,layer)).a-.25)*1.334,0.,1.);upper=smoothstep(.35,.65,texture(nrm,vec3(uv,layer)).b);}color=vec4(sqrt(clamp(alb*shade_,0.,1.)),1.);shape=vec4(n.y*.5+.5,n.z*.5+.5,cloth*upper,cloth*(1.-upper));}';
  function bake(unit){
   const p=shader(uniforms+SIZES+`@@file:src/shaders/night/people.vert@@`,uniforms+nightLight+fs),Lb=loc(p,['detail','tick','wind','eye','front','up','side','coeff','mirrorPass','bones','body','head','nrm','extra','props']),A2=gl.TEXTURE_2D_ARRAY;
   const size=weak?1024:2048,S=size/32,T=size/16,tall=T*bodies.length,tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(A2,tex);gl.texStorage3D(A2,5,gl.RGBA8,size,tall,2);gl.texParameteri(A2,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(A2,gl.TEXTURE_MAG_FILTER,gl.LINEAR);for(const q of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(A2,q,gl.CLAMP_TO_EDGE);
   // drawn twice as large, one body at a time, then shrunk into the sheet
   const big=gl.createFramebuffer(),rb=[gl.RGBA8,gl.RGBA8,gl.DEPTH_COMPONENT24].map((f,i)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,f,size*2,T*2);gl.bindFramebuffer(gl.FRAMEBUFFER,big);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1,gl.DEPTH_ATTACHMENT][i],gl.RENDERBUFFER,r);return r}),to=gl.createFramebuffer();
   each(p);for(const [k,u] of Object.entries(U))if(Lb[k])gl.uniform1i(Lb[k],u);gl.uniform3f(Lb.eye,30,0,1.11);gl.uniform3f(Lb.front,-1,0,0);gl.uniform3f(Lb.up,0,0,1);gl.uniform3f(Lb.side,0,1,0);gl.uniform2f(Lb.coeff,.575/30,1.15/30);gl.uniform1f(Lb.mirrorPass,0);gl.uniform1f(Lb.tick,0);gl.uniform1f(Lb.detail,1);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
   bodies.forEach((v,row)=>{
    const q=list[v],[s,c]=q.lods[1];gl.bindFramebuffer(gl.FRAMEBUFFER,big);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.viewport(0,0,size*2,T*2);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    poses.forEach((name,k)=>{const clip=clips[q.female&&HERS[name]&&name!=='fist'?HERS[name]:name],f=name==='fist'?PEAK.cheer2:clip[0]+Math.floor(clip[1]*({walk:.27}[name]??.1));for(let a=0;a<8;a++){const o=(k*8+a)*11;F32.set([0,0,0,a*Math.PI/4,f,f,v,1],o);U8.fill(0,o*4+32,o*4+44)}});
    insts.fill(U8,32*44);gl.useProgram(p);gl.bindVertexArray(bodyVao);
    for(let k=0;k<poses.length*8;k++){gl.viewport(k*S*2,0,S*2,T*2);instanceAt(k*44);gl.drawElementsInstanced(gl.TRIANGLES,c,gl.UNSIGNED_INT,s*4,1)}
    for(let l=0;l<2;l++){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,big);gl.readBuffer(gl.COLOR_ATTACHMENT0+l);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,to);gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,tex,0,l);gl.blitFramebuffer(0,0,size*2,T*2,0,row*T,size,(row+1)*T,gl.COLOR_BUFFER_BIT,gl.LINEAR)}
   });
   gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(A2,tex);gl.generateMipmap(A2);rb.forEach(r=>gl.deleteRenderbuffer(r));gl.deleteFramebuffer(big);gl.deleteFramebuffer(to);gl.deleteProgram(p)
  }
  return {bodies,bake}
 }
 const means=l=>new Float32Array(l.flatMap(v=>list[v].avg.map(a=>Math.pow(a/255,2.2))));
 return {atlas,means,dress,prog,solid,shade,dark,add,mount,rider,touch,between,far:i=>i<n?Math.hypot(X[i*4]-x,X[i*4+1]-y):99,prepare,paint,paintShadows,self(...a){me=n;add(...a)},shadows,stats,ids,men,women,police,walk:info.walk,begin(){n=0;me=-1;wetHour=nowGame()?rainNow():0;stalls=nowGame()||proof?[0,1,2].map(i=>pathHorse(i,clock)):[];stats.calls=0;stats.tris=0},end(){stats.people=n}}
}
