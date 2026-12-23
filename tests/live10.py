from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME','/tmp/chromium'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 page=b.new_page(viewport={'width':838,'height':395},device_scale_factor=.45,has_touch=True,is_mobile=True)
 page.set_default_timeout(100000)
 errors=[];page.on('pageerror',lambda e:(print(e),errors.append(str(e))));page.on('console',lambda m:print(m.text[:160]))
 page.goto(Path('Kaplan-Mobile-V10.html').resolve().as_uri())
 page.wait_for_selector('#load',state='detached')
 def tap(v):page.locator('#'+v).tap()
 ev=page.evaluate
 tap('start')
 assert page.inner_text('#hour')=='20:00'
 tap('radio');tap('resumeBtn')
 loc="JSON.parse(localStorage['kaplan10.shift']).loc"
 start=ev(loc)
 tap('join')
 page.wait_for_selector('#route8',state='visible')
 print('walking',page.inner_text('#route8'))
 page.wait_for_timeout(1150)
 c=page.context.new_cdp_session(page)
 def finger(k,pts):c.send('Input.dispatchTouchEvent',dict(type=k,touchPoints=[dict(x=a,y=b,id=i) for i,(a,b) in enumerate(pts)]))
 q=page.locator('#pad').bounding_box()
 x,y=(q['x']+q['width']/2,q['y']+q['height']/2)
 finger('touchStart',[(x,y)]);finger('touchMove',[(x+31,y)])
 page.wait_for_selector('#route8',state='hidden');finger('touchEnd',[])
 tap('freeze');end=ev(loc)
 print('walk and turn',start,end)
 assert start[:2]!=end[:2] and end[3]>start[3]
 tap('home7');tap('start');tap('freeze')
 assert ev(loc)==end
 tap('resumeBtn');tap('desk8')
 print('desk',page.locator('#panel').inner_text()[:170])
 assert not errors
 b.close()
