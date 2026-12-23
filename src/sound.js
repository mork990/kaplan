let murmur=[],beatAt=0,beatNo=0,spread;
function crowdAudio(){
 if(!soundCtx||!opt.sound||!murmur.length)return;
 const ctx=soundCtx,t=ctx.currentTime,at=nowGame()?game.t:-30;
 const near=Math.exp(-Math.hypot(x+12,y+3)*.015);
 const amount=nowGame()&&opt.gather?near*(.08+.92*clamp((at+14)/108))*clamp((236-at)/45):0;
 spread.pan.setTargetAtTime(.77*Math.sin(Math.atan2(-12-x,-3-y)-yaw),t,.19);
 murmur.forEach((gain,i)=>gain.setTargetAtTime((.3+.7*Math.pow(.5+.5*Math.sin(t*1.84+.8*Math.cos(t*2.71)+i*.54),2))*amount*[.43,.35,.13][i],t,.12));
 if(amount<.095||t<beatAt||paused())return;
 const kick=beatNo%4===0,f=kick?133:174,o=ctx.createOscillator(),g=ctx.createGain();
 o.connect(g).connect(spread);
 o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.53,t+.086);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime((kick?.148:.08)*amount,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+.31);
 o.start();o.stop(t+.36);beatNo++;beatAt=t+.59+Math.random()*.034+(beatNo%8===0?.57:0)
}
