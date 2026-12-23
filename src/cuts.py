from pathlib import Path
import gzip,numpy as np,json
s=Path('ready').read_text()
offset,_,_,_,dyn=json.loads(s.split('const [split,count,stat,batches,dyn]=')[1].split(';let ebo')[0]);data=gzip.decompress(Path('mesh.gz').read_bytes());v=np.frombuffer(data[:offset],np.uint8).reshape(-1,24);ix=np.frombuffer(data[offset:],'<u4');cuts={}
for k in (27,110,111,112,113):
 i,n=dyn[str(k)]; phase=v[ix[i:i+n],23]//(16 if k==27 else 1); cuts[k]=[0]+(np.flatnonzero(phase[1:]!=phase[:-1])+1).tolist()+[n]
 print(k,n,len(cuts[k]),cuts[k][:12],np.unique(phase)[:60])
 assert all(q%3==0 for q in cuts[k])
Path('cuts.js').write_text('const cutTable='+json.dumps(cuts)+';\nfunction portion(id,p){let c=cutTable[id];return c?c[Math.round((c.length-1)*clamp(p))]:dyn[id][1]}\n')
