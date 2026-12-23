"""Confirm the game inside the test APK matches the standalone game."""
from pathlib import Path
from zipfile import ZipFile
import hashlib,struct,subprocess
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
html=(dist/'Kaplan-Mobile-V10.html').read_bytes()
assert b'kaplan10.' in html and b'function j10Report(' in html
script=html.split(b'<script>',1)[1].split(b'</script>',1)[0]
subprocess.run(['node','--check'],input=script,check=True)
apk=dist/'Kaplan-V10-Test.apk'
with ZipFile(apk) as z, apk.open('rb') as fh:
    assert z.testzip() is None
    assert z.read('assets/index.html')==html
    assert 'classes.dex' in z.namelist()
    for i in z.infolist():
        if not i.compress_type:
            fh.seek(i.header_offset+26)
            nl,xl=struct.unpack('<HH',fh.read(4))
            assert (i.header_offset+30+nl+xl)%4==0, i.filename
    print("Passed ZIP, HTML equality, syntax and 4-byte alignment")
for p in [dist/'Kaplan-Mobile-V10.html',apk]:
    print(hashlib.sha256(p.read_bytes()).hexdigest(),p.name)
