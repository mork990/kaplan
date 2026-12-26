// How long the card needs for one picture. No browser on a phone tells it, so the same picture is drawn a few times in a row and then waited for.
const bench11={
 busy:false,told:'',px:new Uint8Array(4),
 // the call that reads one point back returns only when everything before it is done
 wait(){gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,this.px)},
 time(n){draw();draw();this.wait();const t=performance.now();for(let i=0;i<n;i++)draw();this.wait();return (performance.now()-t)/n},
 // the test always looks at the same piece of street, with the crowd in the junction and no tablet in the way
 from(f){const keep=[x,y,z,yaw,pitch,idx,night,gear?.off];[x,y,yaw,pitch,idx,night]=[-34,-8,1.2,0,0,1];z=eyeLevel(x,y);if(gear)gear.off=true;const back=()=>{[x,y,z,yaw,pitch,idx,night]=keep;if(gear)gear.off=keep[7];dirty=true};let r;try{r=f()}catch(e){back();throw e}return r&&r.then?r.finally(back):(back(),r)},
 // pictures drawn on every beat the browser gives: [mean, middle, one in ten is longer than], in milliseconds
 async rhythm(n,each,skip=5){
  const beat=()=>new Promise(r=>requestAnimationFrame(r)),d=[];let t=await beat();for(let i=0;i<n+skip;i++){each();const u=await beat();if(i>=skip)d.push(u-t);t=u}
  const m=d.reduce((p,q)=>p+q,0)/d.length;d.sort((p,q)=>p-q);return [m,d[n>>1],d[Math.floor(n*.9)]]},
 // once, while the game loads: the sharpest picture that this phone draws with time to spare. A slow one is only guessed at
 async first(){
  if(!night11)return;const tried=[];let stop=false;
  const pick=async()=>{draw();this.wait();const t=performance.now();draw();this.wait();const one=performance.now()-t;tried.push(one);if(one>75||document.hidden)return pace60.guess(one);
   const beat=(await this.rhythm(12,()=>{},2))[1];pace60.fast=beat<11.8;const slow=beat>=11.8;
   for(let r=0;r<5;r++){resScale=RUNGS[r][1];tier=0;size();const m=(await this.rhythm(20,()=>{clock+=.016;draw()},6))[0];tried.push(m);if(stop)return null;if(slow?m<17.6&&r>=1:m<13.4)return r;if(m>30)break}
   return pace60.guess(tried.at(-1)*.9)};
  const r=await Promise.race([this.from(pick),new Promise(q=>setTimeout(()=>q(null),6000))]).catch(()=>null);stop=true;
  this.card=tried;pace60.start(r??FULL)},
 // the whole test, about six seconds: each part of the picture is left out in turn, and then the beat of the screen is taken
 async run(tell){
  if(!night11||this.busy)return this.told;this.busy=true;const rung=pace60.rung,o=[],c=night11.cfg,beat=()=>new Promise(requestAnimationFrame),f=v=>v.toFixed(1);
  const rhythm=async(n,each)=>(await this.rhythm(n,each)).map(f).join('/');
  try{await this.from(async()=>{
   resScale=1;tier=0;size();tell?.('בודק את הכרטיס הגרפי');await beat();await beat();
   const full=this.time(6);o.push('card full '+f(full));
   if(full<400){for(const [k,n] of [['aa','aa'],['cast','lampshade'],['bodies','people'],['things','cars'],['city','city']]){await beat();c[k]=0;o.push('no '+n+' '+f(this.time(5)));c[k]=1}
    await beat();resScale=.5;size();o.push('quarter '+f(this.time(5)));
    if(full<120)for(const k of [1.4,1.2]){resScale=k;size();o.push(cv.width+'x'+cv.height+' '+await rhythm(40,()=>{clock+=.016;draw()}))}resScale=1;size()}
   tell?.('בודק את קצב המסך');
   o.push('beat empty '+await rhythm(40,()=>{}),'clear '+await rhythm(40,()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clear(gl.COLOR_BUFFER_BIT)}));
   if(full<120){o.push(cv.width+'x'+cv.height+' '+await rhythm(50,()=>{clock+=.016;draw()}));const st=document.body.classList;st.add('bare');o.push('alone '+await rhythm(50,()=>{clock+=.016;draw()}));st.remove('bare')}
  })}catch(e){o.push('failed '+String(e.message).slice(0,60))}
  for(const k in c)c[k]=1;document.body.classList.remove('bare');this.busy=false;pace60.start(rung);meter11.now=[];previous=performance.now();dirty=true;
  let phone='';try{phone=window.KaplanAudio?.phone?.()||''}catch{}return this.told=o.join(', ')+(phone?' | '+phone:'')}
};
