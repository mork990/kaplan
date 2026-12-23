import struct,json,random,gzip
from math import *
from pathlib import Path
import numpy as np
s=Path('base8').read_text()
raw=s.split('const [split,count,stat,batches,dyn]=')[1].split(';let ebo')[0]
split,count,stat,batches,dyn=json.loads(raw)
data=gzip.decompress(Path('stage8.gz').read_bytes())
vertices=bytearray(data[:split]);indices=bytearray(data[split:])
packet=struct.Struct('<fffhhbbbB4B')
coords={}
def begin():
 global lut,seq,before
 lut={};seq=[];before=len(vertices)//24
def end(id):
 off=len(indices)//4
 indices.extend(np.asarray(seq,dtype='<u4').tobytes());dyn[str(id)]=[off,len(seq)]
def tint(color,amount):
 return bytes([min(255,max(0,round(i*amount))) for i in bytes.fromhex(color)]).hex()
def vertex(a,b,z,normal,color,mat=52,k=0,uv=None):
 m=sqrt(sum(i*i for i in normal)) or 1
 U,V=uv or (k,0)
 p=packet.pack(x+h*(a*ca-b*sa),y+h*(a*sa+b*ca),base+h*z,round(U*256),round(V*256),round(127*(normal[0]*ca-normal[1]*sa)/m),round(127*(normal[0]*sa+normal[1]*ca)/m),round(127*normal[2]/m),mat,*bytes.fromhex(color),0)
 if p not in lut:
  lut[p]=len(vertices)//24;vertices.extend(p)
 return lut[p]
def rings(profile,c,n=12,k=0,t=52,cloth=0):
 prev=None
 for j,(a,b,z,r,w,*extra) in enumerate(profile):
  u=profile[max(0,j-1)];v=profile[min(len(profile)-1,j+1)];dz=max(v[2]-u[2],.00001);row=[]
  for i in range(n):
   ang=tau*i/n;dx=cos(ang);dy=sin(ang)
   slope=((v[0]-u[0])*dx+(v[1]-u[1])*dy+(v[3]-u[3])*dx*dx+(v[4]-u[4])*dy*dy)/dz
   ripple=cloth*sin(ang*4.+8*z)*sin(ang*2.-14*z)
   col=tint(c,(extra[0] if extra else 1)*(1+ripple*2))
   row.append(vertex(a+r*dx*(1+ripple),b+w*dy*(1+ripple),z,(dx*w/max(.002,r),dy,-slope),col,t,k))
  if prev:
   for i in range(n):seq.extend((prev[i-1],prev[i],row[i],prev[i-1],row[i],row[i-1]))
  else:
   for i in range(2,n):seq.extend((row[0],row[i],row[i-1]))
  prev=row
 for i in range(2,n):seq.extend((prev[0],prev[i-1],prev[i]))
def panel(pts,col,t=52,k=0,mapped=False):
 a,b,d=pts[:3];u,v,w=[b[j]-a[j] for j in range(3)];f,g,l=[d[j]-a[j] for j in range(3)]
 n=(v*l-w*g,w*f-u*l,u*g-v*f)
 row=[vertex(*p,n,col,t,k,uv if mapped else None) for p,uv in zip(pts,[(0,0),(1,0),(1,1),(0,1)])]
 seq.extend([row[j] for j in (0,1,2,0,2,3)])
def box(a,b,z,r,w,d,col,t=52,k=0):
 low=[(a+i*r/2,b+j*w/2,z-d/2) for i,j in [(1,1),(-1,1),(-1,-1),(1,-1)]]
 high=[(u,v,Z+d) for u,v,Z in low]
 panel(high,col,t,k);panel(low[::-1],col,t,k)
 for j in range(4):panel([low[j-1],low[j],high[j],high[j-1]],col,t,k)
def bulb(a,b,z,rx,ry,rz,col,n=8,k=0):
 rings([(a,b,z+rz*sin(r),rx*cos(r),ry*cos(r)) for r in [-1.52,-.8,0,.8,1.52]],col,n,k)
def start(actor):
 global x,y,h,ca,sa,base
 _,ax,ay,bx,by,_,_,dr,x,y,base,h,_=actor
 ang=atan2((by-ay)*dr,(bx-ax)*dr);ca=cos(ang);sa=sin(ang)
actors=json.load(open('reference/actors.json'))
skin=['c58e6c','cc9676','8d563c','c29980','d79877','e2ad8e','cf906e','b07a5b','c78562','d09f84','b37656','c38b6c','85543e','ad7553','e5b79f','c59985']
hair=['1b1513','211c1a','181313','62564f','20181a','a57d51','402721','2c1c15','241e1d','a7a19b','34251a','1d1716','201918','362018','261e1a','807774']
def head(f,cap=False):
 tone=skin[f];hc=hair[f];woman=f//4%2
 rings([(0,0,1.36,.073,.069,.58),(.009,0,1.446,.06,.056,.82),(.025,0,1.535,.062,.061,.68)],tone)
 # Sculpted cheek, jaw, eye socket and nose cross sections, with portrait UVs
 profile=[(1.452,.049,.029,.024,0),(1.467,.04,.057,.052,0),(1.48,.026,.069,.067,.001),(1.499,.022,.077,.074,.005),(1.513,.016,.078,.08,.008),(1.532,.012,.086,.084,.027),(1.549,.011,.087,.086,.021),(1.574,.01,.082,.085,.013),(1.59,.011,.089,.085,.006),(1.605,.009,.087,.086,.002),(1.638,.006,.09,.085,0),(1.665,.002,.08,.074,0),(1.69,.002,.057,.052,0),(1.701,0,.01,.01,0)]
 prev=[]
 for j,(z,a,r,w,nose) in enumerate(profile):
  row=[]
  for i in range(-14,15):
   A=i*pi/14;co=cos(A);si=sin(A);b=si*w
   shift=nose*exp(-((b/.017)**2)) if co>0 else 0
   lateral=.9*si+shift*b*2600
   norm=(co,lateral,-.8 if j<2 else (-.54 if j==5 else .29 if j in (6,7) else .76 if j>=11 else .04))
   u=[.529,.508,.5,.515,.544,.528,.53,.534,.539,.51,.533,.525,.535,.51,.52,.556][f]+.262*b/.086
   v=.841-(z-1.452)*3.485
   mat=66+f
   row.append(vertex(a+co*r+shift,b,z,norm,tone,mat,uv=(u*16,(v+(2 if co<-.0001 else 0))*16)))
  if prev:
   for i in range(1,len(row)):seq.extend((prev[i-1],prev[i],row[i],prev[i-1],row[i],row[i-1]))
  prev=row
 for sign in [-1,1]:
  bulb(-.001,sign*.085,1.546,.022,.014,.034,tint(tone,.91))
  bulb(.004,sign*.094,1.546,.011,.005,.018,tint(tone,.69),6)
  if woman:bulb(.004,.096*sign,1.519,.005,.005,.006,'d4b488',6)
 rings([(-.058,0,1.506,.028,.061),(-.043,0,1.554,.056,.088),(-.031,0,1.592,.068,.093),(-.012,0,1.641,.104,.094),(-.006,0,1.682,.092,.079),(.008,0,1.708,.055,.051),(.017,0,1.715,.017,.018)],hc,16,cloth=.046)
 if woman:
  if f in (4,6,14):
   bulb(-.113,0,1.554,.052,.057,.061,hc,12)
   rings([(-.167,0,1.277,.018,.025),(-.134,0,1.438,.032,.045),(-.126,0,1.541,.037,.04)],hc,9,cloth=.08)
  else:
   for side in [-1,1]:
    rings([(-.061,.097*side,1.336,.047,.029),(-.055,.093*side,1.463,.075,.031),(-.024,.084*side,1.597,.087,.032),(-.022,.055*side,1.655,.076,.047)],hc,10,cloth=.087)
 if cap:
  cloth='152437'
  rings([(-.006,0,1.615,.112,.102,.55),(-.006,0,1.633,.115,.104),(-.009,0,1.68,.113,.102),(-.005,0,1.712,.096,.089),(-.008,0,1.735,.053,.051),(-.01,0,1.74,.01,.013)],cloth,20,cloth=.026)
  rings([(.105,0,1.607,.086,.099),(.105,0,1.616,.088,.099),(.09,0,1.628,.077,.085)],cloth,20)
  box(.107,0,1.661,.005,.037,.024,'152039')
  for j in range(6):
   ang=j*pi/3
   bulb(.115,.013*sin(ang),1.668+.012*cos(ang),.002,.005,.005,'cab884',6)
  box(.114,0,1.646,.004,.046,.004,'c6c4ae')
  for j in range(14):
   a=j*pi/14.
   bulb(.1+.084*sin(a),.096*cos(a),1.614,.003,.003,.002,'8f9fab',5)
def person(f,shirt,trouser,cop=None,flag=False):
 tone=skin[f];woman=f//4%2
 width=.94 if woman else 1
 n=12;shoe='171b22' if cop!=None else ['343942','deddd8','22232b'][f%3];sole='12151a' if cop!=None else 'b0aba1'
 for d in [-1,1]:
  b=d*.096
  rings([(.046,b,.014,.143,.054),(.046,b,.041,.144,.055),(.033,b,.055,.136,.055)],sole,n,d*3)
  rings([(.041,b,.046,.141,.054),(.036,b,.073,.137,.054),(.021,b,.093,.096,.052),(-.018,b,.134,.079,.058),(-.012,b,.17,.069,.054)],shoe,n,d*3)
  for j in range(4):
   box(.092-.013*j,b,.094+.006*j,.009,.068,.009,tint(shoe,1.58),52,d*3)
  rings([(-.01,b,.106,.078,.071,.62),(-.008,b,.14,.09,.077),(.003,b,.174,.071,.067,.77),(-.009,b,.219,.082,.072),(-.011,b,.325,.086,.073),(.005,b,.391,.079,.071,.75),(.01,b,.417,.086,.076),(.012,b,.462,.081,.072,.86)],trouser,n,2*d,cloth=.063)
  rings([(.012,b,.431,.081,.074),(.014,b,.486,.086,.079),(.001,b,.527,.084,.073,.82),(.012,b,.591,.098,.082),(.017,b,.72,.111,.09),(.006,b,.84,.113,.093,.82),(.002,b,.907,.112,.091,.73)],trouser,n,d,cloth=.035)
  shoulder=d*.198*width
  raised=flag and d==1
  rings([(.008,shoulder*1.24,1.134,.059,.056,.53),(.009,shoulder*1.24,1.164,.071,.063),(.01,shoulder*1.237,1.18,.071,.066,.71),(.011,shoulder*1.2,1.239,.077,.071),(.004,shoulder*1.18,1.27,.075,.071,.76),(0,shoulder*1.1,1.342,.083,.083),(.007,shoulder*.97,1.397,.07,.067),(.005,shoulder*.95,1.418,.031,.042)],shirt,n,d*4,cloth=.042)
  rings([(.069,d*.256,.893,.036,.033),(.049,d*.253,.957,.043,.039),(.018,d*.25,1.057,.059,.049),(.008,d*.247,1.097,.054,.051),(.009,shoulder*1.24,1.182,.052,.048,.72)],tone,n,d*5)
  bulb(.084,d*.256,.857,.046,.029,.066,tone,10,d*5)
  for j in range(4):bulb(.056+.02*j,d*.25,.818+(j-1.8)**2*.006,.012,.017,.045,tint(tone,.94),6,d*5)
  bulb(.122,d*.24,.875,.019,.021,.035,tone,6,d*5)
  if d==-1:
   rings([(.059,d*.256,.915,.043,.039),(.061,d*.256,.943,.044,.039)],'14202d',10,d*5)
   box(.05,d*.292,.931,.043,.013,.039,'243542',52,d*5)
  if cop!=None:
   box(.008,d*(.21*width+.083),1.309,.069,.012,.077,'132844',52,d*4)
   for j,c in enumerate(('e4ebf6','437ec2','e3e7ee','437ec2','e4ebf6')):
    box(.008,d*(.21*width+.091),1.334-.008*j,.054,.007,.008,c,52,d*4)
 rings([(-.008,0,.79,.117,.173),(-.014,0,.876,.14,.182),(-.009,0,.965,.13,.164,.68)],trouser,16)
 rings([(-.009,0,.894,.137,.183,.74),(.003,0,.935,.147,.183),(-.004,0,.975,.135,.174,.76),(.004,0,1.02,.135,.163),(.001,0,1.087,.121,.155,.81),(.004,0,1.171,.133,.166),(.011,0,1.25,.144,.189),(.01,0,1.308,.135,.206),(.008,0,1.366,.113,.217),(.008,0,1.4,.096,.186),(.008,0,1.434,.079,.088,.78)],shirt,18,cloth=.045)
 if cop is None:
  rings([(.007,0,1.421,.095,.103),(.007,0,1.44,.082,.089)],tint(shirt,.68),14)
  if f%3==1:
   for d in [-1,1]:box(.146,d*.119,1.269,.035,.037,.181,'273649')
   rings([(-.183,0,.994,.058,.151),(-.184,0,1.075,.084,.168),(-.174,0,1.316,.078,.15),(-.133,0,1.399,.048,.124)],'373d41')
 else:
  vest=['202b39','172937','247671','173e68','435344'][cop]
  belt='151c25';light='d1dedf'
  rings([(0,0,.92,.155,.193),(0,0,.971,.151,.184)],belt,18)
  box(.155,0,.944,.021,.087,.052,'6c747b')
  for d in [-1,1]:
   for a in (-.086,.018,.099):box(a,d*(.193-.42*abs(a)),.935,.067,.077,.106,belt)
   box(.008,.144*d,1.407,.13,.061,.035,'1b2e41')
   for j in range(2):box(.006,(.145+.016*j)*d,1.427,.04,.007,.004,'d0dcdf')
  rings([(.002,0,.995,.154,.188,.66),(.003,0,1.036,.161,.192),(.003,0,1.203,.168,.203),(.007,0,1.302,.165,.214),(.005,0,1.352,.149,.192),(.005,0,1.389,.108,.171)],vest,18,cloth=.013)
  for zz in [1.047,1.333]:
   rings([(.003,0,zz,.164,.206),(.003,0,zz+.012,.164,.206)],light,18)
  for d in [-1,1]:
   box(.154,d*.074,1.159,.066,.126,.134,tint(vest,.86))
   box(.155,d*.074,1.211,.082,.13,.046,tint(vest,1.32))
   for j in range(3):box(-.157,d*.067,1.093+j*.023,.024,.128,.014,tint(vest,1.19))
  box(.181,.079,1.268,.019,.118,.049,'121d22')
  box(-.163,0,1.239,.029,.286,.109,'0f2130')
  panel([(-.179,.138,1.19),(-.179,-.138,1.19),(-.179,-.138,1.286),(-.179,.138,1.286)],'ffffff',53+cop,mapped=True)
  panel([(.192,-.054+ .079,1.248),(.192,.133,1.248),(.192,.133,1.287),(.192,.025,1.287)],'ffffff',53+cop,mapped=True)
  box(.171,-.094,1.302,.056,.067,.135,'121b21')
  for j in range(6):box(.201,-.094,1.32-j*.009,.004,.053,.004,'485963')
  box(.185,-.117,1.397,.009,.009,.087,'18202a')
 if cop is not None:
  for d in [-1,1]:
   panel([(.011,d*.14,1.411),(.129,d*.085,1.339),(.111,d*.029,1.401),(.004,d*.069,1.467)],tint(shirt,1.09))
   box(.165,d*.129,1.221,.012,.009,.144,'11171e')
   box(.183,d*.091,1.14,.016,.104,.008,'3a4751')
   for j in range(5):
    box(-.162,d*.075,1.062+.023*j,.019,.129,.003,'5c6265')
   for i in range(3):box(.2,-.113+.012*i,1.354,.005,.008,.009,['9ecd8b','838798','e8bbb4'][i])
  for j in range(10):box(.177,0,1.077+j*.022,.008,.009,.01,'5c6970')
  box(.172,0,1.181,.01,.014,.237,'17232b')
  box(.157,-.047,1.34,.035,.078,.039,'101419')
  bulb(.175,-.033,1.34,.013,.012,.012,'304555')
 if not flag and cop==None and f in (6,9,11,14):
  box(.086,.254,.806,.019,.078,.161,'141820',52,5)
  box(.075,.254,.806,.005,.067,.142,'77b7e1',52,5)
  box(.095,.274,.756,.007,.024,.041,'344252',52,5)
 if flag:
  pole=.324;trans=.252
  top=2.77+f*.039
  rings([(pole,trans,.63,.014,.014),(pole,trans,top,.012,.012)],'c0bdae',7,9)
  if flag==1:
   for j in range(12):
    def knot(a,f):return vertex(pole+a*.86,trans+.55*a+.079*sin(a*7),top-.69+.69*f-.106*a,(.55,-.86,0),'ffffff',12,uv=(a,f))
    a=j/12;b=(j+1)/12
    seq.extend([knot(a,0),knot(b,0),knot(b,1),knot(a,0),knot(b,1),knot(a,1)])
  else:
   panel([(pole,-.108,top-.41),(pole,.627,top-.41),(pole,.627,top),(pole,-.108,top)],'ffffff',58+f%3,mapped=True)
 head(f,cop in (0,1,3))
for i,a in enumerate(actors):
 start(a);begin()
 person([4,3,6,1,0,5,7,9,10,11,8,12,13,14,15,0,2,5,7,11,6,8][i],['d3c499','29344b','dcded4','525962','2a2934','84615e','a4aab2','4c6e86','423939','282f51','c0bbb2'][i%11],['283346','2e3b52','493e39','28262a'][i%4])
 end(200+i)
for i,src in enumerate([1,4,9,10,13]):
 start(actors[src]);begin();person([0,4,1,2,3][i],['344e6c','30465e','e0e1de','36709a','a4ac59'][i],'1c2736',i);end(230+i)
for i in range(8):
 start(actors[i])
 begin();person([3,5,8,14,6,11,12,7][i],['b9c7d1','263458','344256','a6b0b4','cbd2d6','242935','344967','cac9b8'][i],'263448',flag=1 if i<6 else 2);end(250+i)
Path('mesh.gz').write_bytes(gzip.compress(vertices+indices,compresslevel=5,mtime=0))
Path('ready').write_text(s.replace(raw,json.dumps([len(vertices),len(indices)//4,stat,batches,dyn])))
print('added',len(vertices)//24-split//24,'vertices',len(indices)//12-count//3,'triangles')
