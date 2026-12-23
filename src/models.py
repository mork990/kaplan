import numpy as np, gzip,struct,json,random
from pathlib import Path
from math import *
s=Path('ready7').read_text();raw=s.split('const [split,count,stat,batches,dyn]=')[1].split(';let ebo')[0]
split,count,stat,batches,dyn=json.loads(raw);data=gzip.decompress(Path('old7.gz').read_bytes());v=data[:split];ix=data[split:]
actors=json.load(open('reference/actors.json'))
def add(key,p):
 global v,ix
 a=np.frombuffer(p,dtype='V24');u,i=np.unique(a,return_inverse=True)
 dyn[str(key)]=[len(ix)//4,len(a)]
 ix+=(i.ravel()+len(v)//24).astype('<u4').tobytes()
 v+=u.tobytes()
packer=struct.Struct('<fffhhbbbB4B')
R=random.Random(476)
def poly(p,c,t=0,uv=None,limb=None):
 n=np.cross(np.subtract(p[1],p[0]),np.subtract(p[2],p[0]));n=np.rint(127*n/max(1.e-10,np.linalg.norm(n))).astype(int)
 if uv is None:uv=[(0,0),(1,0),(1,1),(0,1)][:len(p)] if t and len(p)<=4 else [(0,0)]*len(p)
 for j in range(1,len(p)-1):
  for k in [0,j,j+1]:
   buf.extend(packer.pack(*p[k],round(256*uv[k][0]),round(256*uv[k][1]),*n,t,*bytes.fromhex(c),phase))
def tube(a,b,r,c,r2=None,n=5):
 a,b=np.array(a),np.array(b);d=b-a;d=d/np.linalg.norm(d);u=np.cross(d,[0,0,1] if abs(d[2])<.91 else [0,1,0]);u=u/np.linalg.norm(u);f=np.cross(d,u)
 h=[cos(tau*i/n)*u+sin(tau*i/n)*f for i in range(n)]
 lo=[a+r*w for w in h];hi=[b+(r2 or r)*w for w in h]
 for i in range(n):poly([lo[i-1],lo[i],hi[i],hi[i-1]],c)
 poly(hi,c);poly(lo[::-1],c)
def oval(L,c,n=8):
 prev=[]
 for x,y,z,w,l in L:
  h=[pt(x+w*cos(tau*i/n),y+l*sin(tau*i/n),z) for i in range(n)]
  if prev:
   for i in range(n):poly([prev[i-1],prev[i],h[i],h[i-1]],c)
  else:poly(h[::-1],c)
  prev=h
 poly(prev,c)
phase=0
# Local axes. The mobile headquarters occupies a fictional closed section of the level.
def grd(x,y):
 u=x-.355*y
 return (.74+(-42-u)*(3.41/49) if u<-42 else .74+(-42-u)*.5/21)+y*(.18/22 if y<0 else -.14/30)
buf=bytearray()
base=grd(-56,5)
def P(x,y,z):return (x-56,y+5,z+base-.0696*x+.020*y)
def face(pts,c,t=0,uv=None):poly([P(*w) for w in pts],c,t,uv)
def box(x,y,z,l,w,h,c,t=0):
 a=[(x+l*i/2,y+w*j/2,z) for i,j in [(1,1),(-1,1),(-1,-1),(1,-1)]]
 b=[(u,v,z+h) for u,v,_ in a];face(a[::-1],c,t);face(b,c,t)
 for i in range(4):face([a[i-1],a[i],b[i],b[i-1]],c,t)
def rod(a,b,r,c,t=0,n=8,r2=None):
 global phase
 u=np.array(P(*a));v=np.array(P(*b));d=(v-u)/np.linalg.norm(v-u);w=np.cross(d,[0,0,1] if abs(d[2])<.95 else [0,1,0]);w=w/np.linalg.norm(w);q=np.cross(d,w)
 pts=[w*cos(tau*j/n)+q*sin(tau*j/n) for j in range(n)]
 l=[u+r*k for k in pts];h=[v+(r2 or r)*k for k in pts]
 for i in range(n):poly([l[i-1],l[i],h[i],h[i-1]],c,t)
 poly(h,c);poly(l[::-1],c)
def board(x,y,z,w,h,t,axis=0,tilt=0):
 a,b=(0,-w/2) if not axis else (w/2,0)
 face([(x-a,y-b,z),(x+a,y+b,z),(x+a+tilt,y+b,z+h),(x-a+tilt,y-b,z+h)],'ffffff',t)
navy='16316a';dark='0c1726';steel='99adbc';white='efefed';electric='1878ff'
# Canopy with short valance, ribs, folded fabric and telescopic supports
for sx in [-1,1]:
 for sy in [-1,1]:
  a=sx*3.8;b=sy*2.21
  box(a,b,.012,.36,.36,.12,'28343c');box(a,b,.1,.093,.093,2.65,steel,50)
  for k in [.19,1.64,2.42]:box(a,b,k,.131,.131,.114,'223451')
  rod((a,b,2.4),(sx*2.7,b,2.9),.036,steel,50)
  rod((a,b,2.73),(sx*1.46,0,3.54),.042,'abb3ba',50)
  rod((a,b,2.48),(a,sy*1.24,2.98),.038,steel,50)
  for v0 in (a*.92,a*.84):
   box(v0,b,2.55,.145,.046,.28,'3d95cb',49)
for side in [-1,1]:
 y=side*2.21;x=side*3.8
 box(0,y,2.59,7.67,.044,.334,navy,49);box(0,y,2.583,7.68,.06,.027,'66a8d4',50)
 box(x,0,2.59,.044,4.44,.33,navy,49);box(x,0,2.581,.061,4.44,.028,white)
 face([(-3.84,y,2.917),(3.84,y,2.917),(1.42,0,3.57),(-1.42,0,3.57)],'1e447f',49)
 face([(x,-2.24,2.916),(x,2.24,2.916),(1.42*side,0,3.57)],'2d5593',49)
 for u in range(10):
  a=-3.75+u*.75;rod((a,y,2.57),(a+.74,y,2.89),.016,'85919a',50)
 box(1.23*side,0,2.66,.136,2.96,.077,'616a77',50);box(1.23*side,0,2.625,.111,2.89,.037,'fbf6dd',51)
board(0,-2.246,2.614,3.23,.291,61,1)
board(-3.836,0,2.6,3.14,.294,61)
# Main station
for a,b,l,w in [(1.03,1.03,.94,2.13),(-.71,1.78,2.62,.68)]:
 box(a,b,.77,l,w,.07,'4f6070',50);box(a,b,.834,l,w,.033,'cdd2d0',49)
 for i in [-1,1]:
  for j in [-1,1]:
   m=a+i*(l*.5-.069);n=b+j*(w*.5-.071);rod((m,n,.01),(m,n,.79),.025,'747f87',50)
  rod((a-.29*l,b+i*w*.37,.32),(a+.29*l,b+i*w*.37,.706),.014,'404850')
for i,b in enumerate([.52,1.51]):
 box(1.31,b,.87,.32,.44,.029,dark);box(1.319,b,.89,.077,.08,.27,dark)
 box(1.29,b,1.035,.082,.91,.563,dark);board(1.245,b,1.062,.857,.504,62+i)
 box(.82,b,.868,.183,.44,.021,'172028')
 for u in range(4):
  for j in range(11):box(.765+u*.036,b-.185+j*.036,.892,.029,.029,.006,'526170')
 for j in range(4):box(1.244,b+.33+j*.017,1.044,.007,.01,.008,'52e5a1',51)
# dispatch terminals
for i in [-1.59,-.61]:
 box(i,1.73,.871,.72,.45,.036,dark);box(i,1.921,.902,.724,.037,.441,dark)
 board(i,1.898,.925,.667,.397,62 if i< -1 else 63,1)
 for u in range(5):
  for j in range(11):box(i-.259+j*.052,1.59+u*.046,.91,.043,.034,.006,'526170')
for y in [.088,1.01,1.985]:
 x=.739
 box(x,y,.87,.121,.079,.211,'1c2127')
 box(x-.061,y,.996,.011,.059,.045,'5bc7ed',51)
 rod((x,y,1.08),(x,y,1.23),.009,'111721')
for x,y in [(-1.85,1.5),(-1.02,1.67),(.31,1.78)]:
 rod((x,y,.873),(x,y,.995),.036,white,0,12,.048)
 rod((x,y,.993),(x,y,1.012),.052,'38302b',0,12)
for k in range(3):
 a=-2.89;b=1.63
 box(a,b,.31*k,.83,.65,.296,'3f4d58',50)
 box(a,b,.31*k+.237,.87,.68,.031,'192636')
 for sy in [-1,1]:box(a+sy*.32,b-.34,.31*k+.17,.063,.024,.146,'bcc2cb',50)
for x,y in [(-.66,.99),(-1.66,1.1)]:
 box(x,y,.436,.436,.449,.064,'203153');box(x,y-.19,.495,.43,.054,.46,'1d385e')
 for u in [-1,1]:
  for k in [-1,1]:rod((x+.207*k,y+.211*u,.03),(x-.18*k,y+.186*u,.46),.016,steel,50)
# Command van and two smaller assistance vehicles, set on the virtual road.
def van(X,Y,l,w,h,band,txt,lights):
 def part(x,y,z,a,b,c,col,t=0):box(X+x,Y+y,z,a,b,c,col,t)
 H=l*.5;W=w*.5
 def shell(rows,c,t):
  old=None
  for z,front,back,width in rows:
   A=[]
   for i,(ax,ay) in enumerate([(front,width),(back,width),(back,-width),(front,-width)]):
    for j in range(4):
     ang=(i+j/3)*pi*.5;A.append((X+ax-.15*copysign(1,ax)+.15*cos(ang),Y+ay-.15*copysign(1,ay)+.15*sin(ang),z))
   if old:
    for i in range(len(A)):face([old[i-1],old[i],A[i],A[i-1]],c,t)
   else:face(A[::-1],c,t)
   old=A
  face(A,c,t)
 shell([(.196,H-.08,-H+.04,W-.046),(.39,H,-H,W),(.88,H-.045,-H,W),(.991,H-.225,-H,W-.012)],white,49)
 shell([(.97,H-.25,-H,W-.014),(h-.15,H-1.06,-H+.03,W-.071)],'213649',48)
 shell([(h-.19,H-1.,-H+.019,W-.063),(h,H-1.1,-H+.06,W-.116)],white,49)
 if h>2.1:part(-.62,0,1.06,l-1.48,w-.103,h-1.04,white,49)
 for k in [-1,1]:
  for x in [-H+.84,H-.82]:
   for r,d,c,t in [(.416,.015,'0f1824',0),(.369,.04,'1d2226',0),(.242,.048,'c6cad2',50),(.19,.053,'515965',50),(.084,.062,'b1bdc3',50)]:
    rod((X+x,Y+k*(W-.172),.391),(X+x,Y+k*(W+d),.391),r,c,t,20)
   for i in range(6):
    a=2*pi*i/6
    rod((X+x,Y+k*(W+.071),.391),(X+x+.2*cos(a),Y+k*(W+.071),.391+.2*sin(a)),.021,steel,50,5)
  part(-.07,k*W,.775,l-.49,.049,.197,band,49)
  part(-.07,k*W,.692,l-.49,.048,.04,'71b4ed',50)
  for j in range(3):
   part(-H+.28+j*(l-2.62)*.5,k*(W-.037),1.03,.092,.037,h-1.14,white,49)
  part(H-.84,k*(W+.081),1.176,.21,.231,.161,dark)
  part(H-.018,k*W*.64,.662,.113,.445,.118,'fff4dd',51)
  part(-H-.018,k*W*.83,.46,.086,.18,.443,'e83d2a',51)
  part(-.24,k*.276,h+.188,.38,.493,.14,lights,64)
  part(.036,k*.27,h+.125,.5,.56,.068,'20293a')
 part(H+.013,0,.384,.074,.525,.124,'f3ad25',49)
 for j in range(4):part(H+.009,0,.56+.055*j,.042,1.04,.033,dark)
 if h>2.1:
  part(-.74,0,h+.04,1.49,1.34,.227,'b2bbcb',50)
  board(X-.64,Y-W+.021,1.18,2.26,.81,txt,1)
  board(X-H-.05,Y,1.19,1.55,.63,txt)
 else:board(X,Y-W-.031,.51,1.76,.351,txt,1)
van(-.15,3.555,6.16,2.12,2.61,'184c85',65,'318aff')
van(9.2,-2.8,4.6,1.92,1.694,'1c4a8c',53,'1672ff')
van(19,1.,5.57,2.04,2.357,'952f37',55,'ff463e')
for x,y in [(-3.89,-2.72),(-1.23,-2.72),(1.21,-2.72),(3.93,-2.72),(7.18,-4.18),(11.5,-4.18),(17,-.42),(21,-.42)]:
 box(x,y,.01,.356,.356,.051,'222831');rod((x,y,.059),(x,y,.53),.131,'f36f31',49,10,.039)
 for i,r in [(.23,.103),(.385,.075)]:rod((x,y,i),(x,y,i+.067),r,white,50,10,r-.013)
# Equipment, documentation, radio chargers, and table wiring
for x,y,d in [(-1.19,1.56,.923),(.32,1.634,.877),(.83,.982,.874)]:
 box(x,y,d,.203,.262,.01,'c4c7bd')
 box(x,y,d+.011,.212,.263,.004,'d8dbd0')
 for i in range(12):box(x,y-.096+i*.016,d+.015,.139 if i%3 else .094,.0023,.001,'445463')
 box(x,y+.105,d+.016,.15,.019,.002,'28466e')
for x,y in [(.8,.245),(.839,1.807)]:
 box(x,y,.875,.099,.06,.025,'232833')
 box(x,y,.897,.073,.051,.012,'373b47')
for x,y in [(1.446,.473),(1.443,1.39),(-.624,1.899),(-1.641,1.902)]:
 for j in range(17):
  def line(t):return x+.112*sin(3.9*t),y+.397*t,.889+.36*exp(-9*t)-.897*t**3
  rod(line(j/17),line((j+1)/17),.008,'141827',0,6)
for j in range(3):
 x=-2.9+.168*j;y=1.54
 rod((x,y,.93),(x,y,1.14),.057,'4b7779',48,12,.049)
 rod((x,y,1.129),(x,y,1.168),.049,'81babe',48,12,.024)
 rod((x,y,1.16),(x,y,1.192),.027,'366eab',49,12)
 rod((x,y,.988),(x,y,1.057),.059,'e0e4e8',49,12)
for X,Y,l,w,h,col in [(-.15,3.555,6.16,2.12,2.61,'234d82'),(9.2,-2.8,4.6,1.92,1.694,'224582'),(19,1.,5.57,2.04,2.357,'8f1f2b')]:
 H=l/2;W=w/2
 rear=X-H
 box(rear-.043,Y,.186,.186,w-.12,.121,'242935',50)
 box(rear-.062,Y,.362,.062,.592,.158,'171c21')
 box(rear-.101,Y,.379,.018,.509,.121,'d7a230',49)
 for j in range(7):box(rear-.111,Y-.187+j*.062,.395,.004,.029,.076,'3a372c')
 box(rear-.038,Y,.529,.048,w-.22,.067,col,49)
 box(rear-.034,Y,.674,.022,.014,h-.846,'1d242c')
 box(rear-.037,Y-.189,.779,.045,.172,.047,'202d39')
 box(rear-.057,Y,h-.139,.032,.394,.044,'ee391b',51)
 for sign in [-1,1]:
  a=Y+sign*(W-.173)
  box(rear-.055,a,.41,.06,.183,.482,'1f2431')
  for j,c in enumerate(['bb1c1e','c1302f','eee4d2','e96423','d11f1e']):
   box(rear-.087,a,.426+.088*j,.037,.153,.077,c,51 if j==0 or j==4 else 49)
  if h<2.:
   box(rear-.029,Y+sign*.39,1.048,.04,.747,.373,'152231',48)
  for j in [-.206,.994]:
   box(X+j,Y+sign*(W+.003),.91,.192,.031,.049,'272d30')
  for j in range(4):
   box(X-H+.4+j*(l-.7)/4,Y+sign*(W+.002),.78,.234,.015,.066,'d6deea')
  box(X-.14,Y+sign*.64,h+.014,.89,.037,.085,'1f2226')
 for j in range(13):
  box(X+.148,Y-.478+j*.078,h+.189,.045,.057,.107,'498cfe' if h<2.4 else '99bbdd',64)
add(120,buf)
Path('stage8.gz').write_bytes(gzip.compress(v+ix,compresslevel=6))
Path('base8').write_text(s.replace(raw,json.dumps([len(v),len(ix)//4,stat,batches,dyn])))
print(len(ix)//12,'triangles')
