from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
prefix=sys.argv[1] if len(sys.argv)>1 else 'a'
p=Path('Kaplan-Mobile-V10.html').read_text()
block="""window.Q={
 get career(){return career},get mode(){return mode},get units(){return units},get stage(){return game.t},at:unitPose,auto(n,best){
for(let j=0;j<n*4&&nowGame();j++){
 if(panel.open){ if(panel.dataset.page==='choice')$('path1').click();else break }
 advance(.25);
 if(best&&nowGame()&&!panel.open) for(const a of game.open){
 if(chosen(a))continue;
 const pair=units.map((u,i)=>[i,game.busy[i]>game.t?Infinity:journey(a,i).delay+a.need/(1.54*matchTeam(i,a.id))]).sort((a,b)=>a[1]-b[1])[0];
 if(Number.isFinite(pair[1]))dispatch(a.id,pair[0])
 }}refresh();dirty=true},
 paths(){let maxStep=0,bad=0;
 for(const p of Object.values(routeBank)){
   let last=p[0],len=lengthOf(p);
   for(let i=.4;i<len;i+=.4){let q=along(p,i);if(!q.every(Number.isFinite))bad++;maxStep=Math.max(maxStep,gap(last,q));last=q}
 }
 return [Object.keys(routeBank).length,maxStep,bad]},
 get g(){return game},get pos(){return [x,y,z,yaw,pitch]}, get err(){return gl.getError()},get travel(){return travel?.d},get loc(){return atPost()},
 go:toSite,show:report,sim(t){for(let i=0;i<t*10;i++){if(panel.open||!nowGame())break;advance(.1);clock+=.25;keepWalking(.1);follow(.1)}refresh();dirty=true},
 view(a,b,h,ang,v){x=a;y=b;z=h;yaw=ang;pitch=v;refresh();dirty=true},
 run(t){for(let i=0;i<t*10;i++){keepWalking(.1);follow(.1)}refresh();dirty=true},
 tick(t){advance(t);refresh();dirty=true},refresh,cache,dist,active,dispatch,
 walk:walkTo,desk,close:closeRadio,jobPoint,journey,openCase,point:points
};size();shadowPass();home();draw();"""
p=p.replace('size();shadowPass();home();draw();',block).replace('advance(stepTime*pace);','advance(0);').replace('keepWalking(dt);follow(dt);','follow(dt);')
path=Path(prefix+'see.html');path.write_text(p)
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=br.new_page(viewport={'width':880,'height':416},device_scale_factor=.49,has_touch=True,is_mobile=True)
 errors=[];page.on('pageerror',lambda e:(print(e),errors.append(str(e))));page.on('console',lambda m:print(m.text[:380]))
 page.set_default_timeout(90000)
 page.goto(path.resolve().as_uri()+'#still')
 print(page.locator('#load').count(),page.locator('body').inner_text()[-120:])
 page.wait_for_selector('#load',state='detached')
 def shot(f):
  page.wait_for_timeout(250);page.screenshot(path=prefix+f+'.jpg',quality=96);print(f,flush=True)
 def tap(v):page.locator('#'+v).tap()
 ev=page.evaluate
 tap('start')
 assert page.inner_text('#hour')=='20:00'
 assert ev('Q.units.length===6&&Q.g.busy.every(n=>n<=Q.g.t)')
 tap('join');tap('resumeBtn')
 pos=ev('Q.pos')
 tap('join');ev('Q.run(.1)')
 assert ev('Q.travel')<.49 and pos!=ev('Q.pos')
 ev('Q.run(10)')
 assert not ev("Q.loc") and ev('Q.travel')==None
 tap('liaison');tap('plan0');assert ev('Q.g.prep===0')
 ev('Q.sim(19)');assert ev('Q.active().prepared')
 assert ev("Q.active().id")=='family'
 start=ev('Q.pos')
 tap('radio');tap('unit1')
 assert start==ev('Q.pos')
 p=ev('Q.at(1)')
 ev('Q.sim(2.3)')
 assert p!=ev('Q.at(1)') and start==ev('Q.pos')
 ev('Q.cache()')
 page.reload();page.wait_for_selector('#load',state='detached')
 tap('start')
 assert start==ev('Q.pos') and ev('Q.g.open[0].crew[0].n')==1 and ev('Q.g.prep===0 && Q.active().prepared')
 print('resumed',ev('Q.at(1)'))
 ev('Q.auto(320,true)')
 print(ev('[Q.mode,Q.career,Q.g.log.length,Q.g.decisions.length,Q.g.score,Q.g.log.filter(e=>e.ok).length,Q.err]'))
 assert ev('Q.mode==="result"&&Q.g.log.length===14&&Q.g.decisions.length===3&&Q.career.best>75')
 tap('replay');tap('hard');tap('radio');tap('resumeBtn')
 ev('Q.auto(320,false)')
 print(ev('[Q.mode,Q.career,Q.g.log.length,Q.g.decisions.length,Q.g.score,Q.g.log.filter(e=>e.ok).length,Q.err]'))
 assert ev('Q.mode==="result"&&Q.g.log.length===14&&Q.g.log.every(e=>!e.ok)&&Q.err===0')
 number,step,bad=ev('Q.paths()')
 print(number,step,bad)
 assert step<.41 and not bad
 assert not errors
 br.close()
path.unlink()
