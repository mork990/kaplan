from pathlib import Path
from zipfile import ZipFile
import hashlib
p=Path('Kaplan-V9.apk')
with ZipFile(p) as a:
 assert a.testzip()==None
 assert a.read('assets/index.html')==Path('Kaplan-Mobile-V9.html').read_bytes()
 print(a.namelist()[:10])
print("APK",len(p.read_bytes()),hashlib.sha256(p.read_bytes()).hexdigest())
