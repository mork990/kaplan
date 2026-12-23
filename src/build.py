from pathlib import Path
import json,base64
s=Path('viewer.html').read_text()
def replace(a,b):
 global s
 assert a in s,a
 s=s.replace(a,b)
def enc(p):return base64.b64encode(Path(p).read_bytes()).decode('ascii')
def uri(p):return ('data:image/png;base64,' if p.endswith('png') else 'data:image/jpeg;base64,')+enc(p)
replace('@tex@',json.dumps([uri('tex/%d.'%i+('png' if i==19 else 'jpg')) for i in range(48)]))
replace('@mesh@',enc('mesh.gz'));replace('@sky@',enc('kloofendal_48d_partly_cloudy_puresky.hdr.jpg'));replace('@ao@',enc('ao.jpg'));replace('@walk@',uri('traffic.png'))
replace('@face@',enc('faces.png'))
Path('Kaplan-Mobile-V9.html').write_text(s)
