"""Ways between the posts of the game: on foot (src/data/route-bank.js) and by car (src/data/road-bank.js).

python3 build.py && python3 tools/nav/bank.py 4 5 11 12     only what touches these posts is worked out again; without numbers, everything
Runs the game's own path finder in a browser. CHROME points at it.
"""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
R = Path(__file__).resolve().parents[2]; new = [int(a) for a in sys.argv[1:]]
s = (R / 'dist/Kaplan-Mobile-V11.html').read_text(); a = "requestAnimationFrame(step);console.log('ready'"; assert s.count(a) == 1; s = s.replace(a, 'window.__eval=s=>eval(s);window.__stop=1;' + a).replace('function step(now){', 'function step(now){if(window.__stop){requestAnimationFrame(step);return}')
k = " if((street===222||street===64)&&!(mode==='tour'&&night<=.3&&!proof))return NaN;"; assert s.count(k) == 1
# a car needs a metre of road on every side, and through the rally it keeps to the lane of the ambulances
s = s.replace(k, """ if(window.__road){const at=(u,v)=>{const o=((Math.floor((345-v)*3))*2200+Math.floor((u+260)*3))*4,a=pixels[o];return (a===110||a===50||pixels[o+1]>0||pixels[o+2]>0)};for(const [u,v] of [[0,0],[1.1,0],[-1.1,0],[0,1.1],[0,-1.1],[.8,.8],[-.8,.8],[.8,-.8],[-.8,-.8]])if(!at(px+u,py+v))return NaN;if(window.__road>1&&ref>-3&&px>-25&&px<37&&Math.abs(py+10.6)>1.5&&Math.hypot(px-9,py+29)<62)return NaN;return floorAt0(px,py,ref)}""" + k)
s = s.replace(' function floorAt(px,py,ref){', ' function floorAt0(px,py,ref){const o=(Math.floor((345-py)*3)*2200+Math.floor((px+260)*3))*4,street=pixels[o],ramp=pixels[o+1],lower=pixels[o+2];let level=NaN,delta=1.12;const consider=t=>{let d=Math.abs(t-ref);if(d<delta){level=t;delta=d}};if(street)consider(street<100?-.42:grade(px,py));if(lower)consider(lower==3?grade(px,py)+interp(tunnel,py):-10.85);if(ramp){let [a,b]=spans[ramp-1],s=(ramp==1||ramp==4?-py:py),h=-.42-10.43*Math.min(1,Math.max(0,(s-a)/(b-a)))+.052;if(street&&s>a+2&&Math.abs(h-ref)<.65&&!lower)level=h;else consider(h)}return level}\n function floorAt(px,py,ref){', 1)
page = Path('/tmp/bank.html'); page.write_text(s)
JS = """(W=>{window.__road=0;const r1=v=>Math.round(v*100)/100,N=levelsNav.length,hit=(i,j)=>!W.length||W.includes(i)||W.includes(j),bank={},bad=[];
 for(let i=0;i<N;i++)for(let j=i;j<N;j++){const k=i+','+j,l=j+','+i;if(!hit(i,j)){if(routeBank[k])bank[k]=routeBank[k];if(routeBank[l])bank[l]=routeBank[l];continue}const p=i===j?[levelsNav[i],levelsNav[i]]:roadPath(levelsNav[i],levelsNav[j]);if(!p){bad.push(k);continue}const q=p.map(a=>a.slice(0,3));bank[k]=q;bank[l]=q.slice().reverse()}
 window.__road=1;const stop=levelsNav.map((n,i)=>{if(W.length&&!W.includes(i))return carStops[i];for(let r=0;r<26;r+=.5)for(let k=0;k<24;k++){const a=k*Math.PI/12,u=n[0]+r*Math.cos(a),v=n[1]+r*Math.sin(a),f=floorAt(u,v,n[2]);if(Number.isFinite(f)&&Math.abs(f-n[2])<1.1)return [r1(u),r1(v),r1(f)]}return null});
 const cars={},none=[];for(let i=1;i<N-1;i++)for(let j=i+1;j<N-1;j++){const k=i+','+j;if(!hit(i,j)){if(roadBank[k])cars[k]=roadBank[k];continue}if(!stop[i]||!stop[j])continue;window.__road=2;let p=null;try{p=roadPath(stop[i],stop[j])}catch(e){}if(!p){window.__road=1;p=roadPath(stop[i],stop[j]);none.push([i,j,!!p])}if(p)cars[k]=p.map(a=>a.slice(0,3).map(r1))}
 window.__road=0;return JSON.stringify({bank,bad,stop,cars,none,nav:levelsNav.map(n=>n.map(r1))})})"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 300, 'height': 150}); pg.set_default_timeout(580000); pg.on('pageerror', lambda e: print('ERR', str(e)[:900])); pg.goto(page.as_uri()); pg.wait_for_selector('#load', state='detached'); d = json.loads(pg.evaluate('([s,w])=>__eval(s)(w)', [JS, new])); b.close()
print('posts', list(enumerate(d['nav']))); print('no way', d['bad'], 'no lane', [n for n in d['none'] if not n[2]]); f = lambda o: json.dumps(o, separators=(',', ':'))
(R / 'src/data/route-bank.js').write_text(' const routeBank=' + f(d['bank']) + ';\n')
(R / 'src/data/road-bank.js').write_text('// where vehicles stand near every post, and how they drive between two of them: on the road, along the ambulance lane through the crowd\nconst carStops=' + f(d['stop']) + ',roadBank=' + f(d['cars']) + ';\n')
