from pathlib import Path
s=Path('ready').read_text()
def edit(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
edit('קפלן • בגין ואיילון 06','לילה בקפלן • מפקד האירוע')
edit('</style>',Path('style.css').read_text()+'</style>')
edit('<div id=load>',Path('layout.html').read_text()+'<div id=load>')
edit('vec4 sample0=T<48.?','vec4 sample0=(T<48.||T>=53.)?')
edit('if(T>=45.&&T<48.)','if(T>=53.)col=albedo*(.8+.2*lit);\n if(T>=45.&&T<48.)')
edit('float k=round(U.x)','float k=T>=53.?0.:round(U.x)')
edit('float hipZ=.884-bob*.82;', '''float hipZ=.884-bob*.82;
   if(phase< -90.){footX=.011;footZ=.0;hipZ=.956;ang=1.57;phase=1.57;}''')
edit('P.xy=rot*(P.xy-pivot)','if(walkPose.y<0.)P.z+=walkPose.z; P.xy=rot*(P.xy-pivot)')
edit('<button id=sound></button>','<button id=sound></button><button id=voice></button>')
edit('dialog button:last-child{','dialog:not(.ui) button:last-child{')
edit('512,512,48);','512,512,66);')
edit('gl.generateMipmap(tt);',"""for(let [no,txt,bg] of [[53,'משטרה','#183457'],[54,'משטרה','#132843'],[55,'רפואה','#78262b'],[56,'קהילה','#195da2'],[57,'סיור','#152b44'],[58,'העם בוחר','#173869'],[59,'ימין','#164a92'],[60,'ישראל','#173869']]){
  ct.fillStyle=bg;ct.fillRect(0,0,512,512);ct.save();ct.translate(256,256);ct.scale(1,1.74);
  ct.font='bold 148px Arial';ct.textAlign='center';ct.textBaseline='middle';ct.direction='rtl';ct.fillStyle='#ffffff';ct.fillText(txt,0,0,455);ct.restore();
  gl.texSubImage3D(tt,0,0,0,no,512,512,1,gl.RGBA,gl.UNSIGNED_BYTE,ct.getImageData(0,0,512,512).data)
 }
 gl.generateMipmap(tt);""")
edit('if(!visible(2,30,0,128))return;', 'streetCast(visible,tf,pv,ps,axl);if(!visible(2,30,0,128))return;')
edit('if(idx!==4&&x<154&&y<168&&y>-98){','if(idx!==4&&(nowGame()||x<154&&y<168&&y>-98)){')
edit('let sx=interp(tab,sy)+lane;', '''if(!train&&stopped(road)){
    let dir=road===0?1:-1;sy=(road===0?-150:-142)+dir*(k*10+(id%3)*1.45);
   }
   let sx=interp(tab,sy)+lane;''')
edit('let r=dt*(k.ShiftLeft?7:3.9)','let r=dt*(k.ShiftLeft?7:3.9)')
edit('function step(now){listen();', '\n'.join(Path(a+'.js').read_text() for a in ('campaign','cuts','crowd','sound','monitor','bank','path','control','patrol','world','options'))+'''
 function step(now){listen();''')
edit('previous=now;let turn=',"""previous=now;
 updateGame(dt,now);
 if(mode==='home'||mode==='result'||paused()){if(dirty)draw();requestAnimationFrame(step);return}
 let turn=""")
edit("size();shadowPass();choose(0);draw();","size();shadowPass();home();draw();")
edit('let opt={quality:true,wet:true','let opt={quality:true,wet:false')
edit('opt.quality?1830000:640000','opt.quality?1370000:570000')
edit("if(i===4&&idx===4)","if(i===4&&nowGame())return;if(i===4&&idx===4)")
edit('body.shift #where','body.shift #opts button:nth-child(5){display:none}body.shift #where')
edit('function launch(resume){','function launch(resume){')
edit('window.onkeydown=e=>{k[e.code]=1;', 'window.onkeydown=e=>{if(paused())return;k[e.code]=1;')
edit("let g=game,a=active(),slots", "let g=game,a=active(),slots")
edit("let n=idx;","let n=idx;")
edit('$(\'radio\').onclick=report;',"""$('radio').onclick=report;""")
edit('document.addEventListener(\'visibilitychange\',()=>{if(soundCtx)',"document.addEventListener('visibilitychange',()=>{if(soundCtx)")
edit('function floorAt(px,py,ref){','function floorAt(px,py,ref){if(fixtures(px,py))return NaN;')
edit('gl.generateMipmap(tt);',Path('screen.js').read_text()+'gl.generateMipmap(tt);')
edit('uniform sampler2D occ;', 'uniform float tick;uniform sampler2D occ;')
edit('if(T>=53.)col=albedo*(.8+.2*lit);',Path('shade.glsl').read_text())
edit('if(opt.gather&&visible(0,114,1,47))renderBatch(...dyn[27]);', '''if(opt.gather&&visible(0,114,1,47))renderBatch(dyn[27][0],portion(27,nowGame()?Math.min((game.t+3)/80,(224-game.t)/31):1));''')
edit('if(i===4&&nowGame())return;', 'if(nowGame()&&game.loc&&i!==game.loc[5])return;if(i===4&&nowGame())return;')
edit('const g=game;\n if(visible(-49,5,3,20))', 'const g=game;gl.uniform4f(tf,1,0,0,0);gl.uniform4f(ps,0,0,0,0);gl.uniform2f(pv,0,0);\n if(visible(-49,5,3,20))')
edit("listenX=x;listenY=y\n  }","""spread=ctx.createStereoPanner();spread.connect(master);
   murmur=[band(347,3.8,-.3),band(596,4,.25),band(1270,6,.06)];listenX=x;listenY=y
  }""")
edit('function listen(){','function listen(){crowdAudio();')
edit('if(walkPose.y<0.)P.z+=walkPose.z;',"""if(walkPose.y<0.){
  if(walkPose.x>0.){
   float cycle=pose*2.06+walkPose.x;
   float weight=smoothstep(.0,.7,P.z);
   P.z+=weight*.027*sin(cycle*2.);
   P.xy+=vec2(.036,.052)*weight*sin(cycle);
  }
  P.z+=walkPose.z;
 }""")
edit("function draw(){footIndex=0;", "function draw(){displayPost();footIndex=0;")
exec(Path('upgrade.py').read_text())
Path('viewer.html').write_text(s)