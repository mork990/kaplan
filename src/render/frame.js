let lastPlace=0;
function draw(){if(gear){const t=performance.now();gear.place(Math.min(.05,(t-lastPlace)/1000));lastPlace=t}const baselineZ=z,baselinePitch=pitch;z+=Math.sin(stride*2)*lean*.014;pitch+=Math.sin(stride)*lean*.0034;const baseYaw=yaw,hit=shaken();if(hit){pitch+=hit[0];yaw+=hit[1];z+=hit[2]}displayPost();const dark=night11&&night>.3&&idx!==4;footIndex=0;nearbyFeet.fill(999);if(!dark)drawPedShadow();
 gl.useProgram(world);gl.uniform2fv(feetLoc,nearbyFeet);
 let cs=Math.cos(yaw),sn=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 let asp=cv.width/cv.height,h=idx==4&&!aerial?Math.max(.763,.86/asp):lens11(asp);if(dark){castStrength=.22;night11.draw(h,asp,sn,cs,sp,cp);castStrength=1}else{const on=opt.wet&&idx!==4;
 if(on){
  if(mw!==cv.width||mh!==cv.height)createMirror();
  gl.activeTexture(gl.TEXTURE4);gl.bindTexture(t,null);gl.bindFramebuffer(gl.FRAMEBUFFER,reflectFBO);
  gl.viewport(0,0,rw,rh);
  drawPass(true,h,asp,sn,cs,sp,cp);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);
 }
 gl.activeTexture(gl.TEXTURE4);gl.bindTexture(t,mirrorTexture);beginFilm();drawPass(false,h,asp,sn,cs,sp,cp);glow(h,asp,sn,cs,sp,cp);gradeFilm();if(gear&&!gear.off&&gear.state.turn)gear.draw(true,sn,cs,sp,cp)}z=baselineZ;pitch=baselinePitch;yaw=baseYaw;
dirty=false}
