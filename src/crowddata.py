from pathlib import Path
# Reconstruct the layout of the original staging groups for near-field animation.
s=Path('scenery.py').read_text()
s=s[s.index('def poly('):s.index('for index,src')]+s[s.index('# Street groups'):s.index("Path('mesh.gz')")]
s=s.replace('buf=bytearray()','buf=bytearray();crowd[key]=[]').replace('   for k in [-1,1]:','   crowd[key].append([round(x,4),round(y,4),round(h,4),round(angle,4),1 if flag else 2 if board else 0]);\n   for k in [-1,1]:').replace(' add(key,buf)','')
import struct,json,random
from math import *
import numpy as np
R=random.Random(476);packer=struct.Struct('<fffhhbbbB4B');crowd={}
exec(s)
print([len(c) for c in crowd.values()])
Path('crowd.js').write_text('const casting='+json.dumps(crowd)+';\n')
