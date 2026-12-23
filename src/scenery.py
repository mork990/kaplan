import numpy as np, gzip,struct,json,random
from pathlib import Path
from math import *
s=Path('origin').read_text();raw=s.split('const [split,count,stat,batches,dyn]=')[1].split(';let ebo')[0]
split,count,stat,batches,dyn=json.loads(raw);data=gzip.decompress(Path('old.gz').read_bytes());v=data[:split];ix=data[split:]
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
 if uv is None:uv=[(0,0),(1,0),(1,1),(0,1)][:len(p)] if t else [(0,0)]*len(p)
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
for index,src in enumerate([1,4,9,10,13]):
 id,ax,ay,bx,by,t,off,dr,x,y,z,h,_=actors[src]
 angle=atan2((by-ay)*dr,(bx-ax)*dr)
 def pt(a,b,e):return [x+h*(a*cos(angle)-b*sin(angle)),y+h*(a*sin(angle)+b*cos(angle)),z+h*e]
 start,n=dyn[str(id)];j=np.frombuffer(ix,dtype='<u4',count=n,offset=start*4)
 q=np.frombuffer(v,dtype='V24')[j].copy();r=q.view('u1').reshape(-1,24)
 for a in range(0,len(q),3):
  part=abs(struct.unpack_from('<h',q[a],12)[0]/256)
  height=(np.mean([struct.unpack_from('<f',q[l],8)[0] for l in range(a,a+3)])-z)/h
  if part in (1,2,3,4) or (part==0 and (.77<height<1.405 or height>1.66)):
   if part==4 and height<1.19:continue
   col=('202d42' if part!=3 else '121720') if height<.93 else ['263c58','232f46','268887','345480','224967'][index]
   r[a:a+3,20:23]=list(bytes.fromhex(col))
 buf=bytearray(q.tobytes())
 chest=['182634','1a2d40','e5e4d2','2260a2','bdb641'][index]
 oval([(.0,0,1.02,.156,.201),(.01,0,1.24,.172,.222),(.01,0,1.369,.159,.22)],chest,12)
 oval([(0,0,.935,.16,.21),(0,0,1.007,.157,.21)],'141a23',12)
 oval([(.05,0,1.653,.153,.118),(.084,0,1.68,.202,.126),(.026,0,1.696,.123,.113),(.018,0,1.76,.067,.081)],chest,12)
 for side in [-1,1]:
  a=.182 if side==1 else -.335
  poly([pt(a,-.144*side,1.158),pt(a,.144*side,1.158),pt(a,.144*side,1.284),pt(a,-.144*side,1.284)],'ffffff',53+index)
  tube(pt(.162,side*.105,1.11),pt(.146,side*.12,1.4),.02,'9dced9',n=5)
 for e in [1.35,1.064]:oval([(.01,0,e,.171,.218),(.01,0,e+.024,.171,.218)],'b2d4db',12)
 add(100+index,buf)
# Street groups in their local reference frames
for key,ncols,nrows in [(110,9,5),(111,8,4),(112,6,3),(113,3,2),(114,5,2),(115,3,1)]:
 buf=bytearray()
 for row in range(nrows):
  for col in range(ncols):
   x=(col-ncols*.5+.5)*1.04+R.uniform(-.21,.21);y=row*1.22+R.uniform(-.23,.23)
   if row==0 and abs(x)<.7 and key in [110,111]:continue
   h=.635 if key==115 and col==1 else R.uniform(.911,1.079);angle=R.uniform(-2.6,-.74) if key<113 else R.uniform(0,tau)
   phase=R.randint(1,15)*16+R.randint(8,15)
   def pt(a,b,e):return [x+h*(a*cos(angle)-b*sin(angle)),y+h*(a*sin(angle)+b*cos(angle)),h*e]
   cloth=R.choice(['e2e6ed','b2bbc8','223667','fdf5e9','182131','10151d','304157','303031','d2d9de','2a3c75','8a4336','353745','274a5e'])
   legs=R.choice(['2b3041','34465c','36383b','171d2a','c5b184']);skin=R.choice(['ca9976','b57f63','e5b498','ab7454']);hair=R.choice(['302721','151313','845736','281c16'])
   flag=(col+2*row+key)%5==0 and key!=115
   board=(col+5*row+key)%9==1 and key<113
   for k in [-1,1]:
    foot=k*R.uniform(.122,.184)
    tube(pt(.04,foot,.041),pt(-.011,k*.099,.88),.068,legs,.102)
    tube(pt(-.062,foot,.067),pt(.158,foot,.052),.068,'191f2a',.049)
    raised=(flag or board or key==114) and k==1
    elbow=pt(.105,k*.263,1.165 if not raised else 1.35)
    tube(pt(.0,k*.179,1.376),elbow,.084,cloth,.068)
    tube(elbow,pt(.176,k*.3,1.58 if raised else .928),.052,skin,.038)
   oval([(-.007,0,.83,.149,.192),(.01,0,1.27,.16,.226),(.008,0,1.408,.11,.166)],cloth,7)
   tube(pt(.02,0,1.36),pt(.033,0,1.537),.065,skin)
   oval([(.065,0,1.469,.056,.065),(.033,0,1.596,.112,.098),(.026,0,1.686,.09,.086)],skin)
   oval([(-.022,0,1.527,.061,.091),(.004,0,1.644,.127,.109),(.009,0,1.718,.069,.065)],hair)
   if R.random()<.32:oval([(-.088,0,1.298,.045,.079),(-.063,0,1.618,.069,.107)],hair)
   if flag or board:
    a,b,_=pt(.17,.31,0);top=R.uniform(2.62,3.52) if flag else 2.35
    tube([a,b,1.08],[a,b,top],.014,'c5bfaf',n=4)
    if flag:
     for i in range(7):
      pts=[];uv=[]
      for u,f in [(i/7,0),((i+1)/7,0),((i+1)/7,1),(i/7,1)]:
       pts.append([a+u*1.16,b+.09*sin(u*6.5)+.2*u,top-.758+f*.758-.119*u]);uv.append((u,f))
      poly(pts,'ffffff',12,uv)
    else:poly([[a-.373,b,top-.474],[a+.373,b,top-.474],[a+.373,b,top],[a-.373,b,top]],'ffffff',R.choice([58,59,60]))
 add(key,buf)
Path('mesh.gz').write_bytes(gzip.compress(v+ix,compresslevel=6))
Path('ready').write_text(s.replace(raw,json.dumps([len(v),len(ix)//4,stat,batches,dyn])))
print(len(ix)//12)
