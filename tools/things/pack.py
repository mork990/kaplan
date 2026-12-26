"""Pack vehicles and trees for the game: assets/things/{things.gz,things.json,*.webp}"""
import gzip, json, subprocess
from pathlib import Path
import numpy as np
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]; SRC = ROOT / 'work/things'; DST = ROOT / 'assets/things'; DST.mkdir(parents=True, exist_ok=True)
CARS = ['command', 'patrol', 'rescue', 'cannon', 'hatch', 'sedan', 'engine', 'truck', 'moto', 'medbike', 'transport', 'bus']; TWIN = {'medbike'}; FAR = ['maptable', 'hatchf', 'sedanf', 'tower', 'fence', 'roof0', 'roof1', 'roof2', 'roof3', 'seat', 'wheel', 'water', 'heli', 'stage', 'pile', 'pit', 'kiosk', 'bin', 'tow', 'drone', 'bag', 'tape'] + [q + f for q in ('bench', 'cabinet', 'scooter', 'bike', 'skip') for f in ('', 'f')]; TREES = [f'tree{k}{f}' for k in range(3) for f in ('', 'f')] + ['palm', 'palmf']
buf, ind, info, nv = [], [], {}, 0               # info: first index, count, size, count that is enough for a reflection
# light copies for whoever is seen from afar: name: triangles of the middle copy (0: none), triangles of the far copy
LIGHT = dict(maptable=(0, 420), command=(5200, 1700), patrol=(5200, 1600), rescue=(5200, 1700), cannon=(6200, 2200), hatch=(4600, 1500), sedan=(4600, 1500), engine=(7000, 2400), stage=(9000, 3600), kiosk=(3800, 1300), tower=(3400, 900), truck=(6400, 2200), tow=(6000, 2100),
             heli=(0, 1500), roof0=(0, 260), pile=(0, 500), fence=(0, 240), roof1=(0, 520), roof3=(0, 420), bench=(0, 260), cabinet=(0, 160), scooter=(0, 300), bike=(0, 620), skip=(0, 420), moto=(3600, 1000), transport=(5200, 1700), bus=(5600, 1900))
NODE = str(ROOT / 'work/node/node_modules/meshoptimizer/index.js'); FAR = [n for n in FAR if n[-1] != 'f']
for name, (mid, far) in LIGHT.items():
    d = np.load(SRC / f'{name}.npz'); v = np.concatenate([d['p'], d['n'], d['uv'], d['part'][:, None], d['ao'][:, None]], 1).astype('<f4'); v.tofile('/tmp/car.v'); d['t'].astype('<u4').tofile('/tmp/car.i')
    for tag, want in (('m', mid), ('f', far)):
        if not want: continue
        print(name + tag, end=' '); subprocess.run(['node', str(Path(__file__).parent / 'far.mjs'), '/tmp/car', str(want), NODE], check=True); v = np.fromfile('/tmp/car.fv', '<f4').reshape(-1, 10); np.savez(SRC / f'{name}{tag}.npz', p=v[:, :3], n=v[:, 3:6], uv=v[:, 6:8], part=v[:, 8].round().astype(int), ao=v[:, 9], t=np.fromfile('/tmp/car.fi', '<u4').reshape(-1, 3)); FAR.append(name + tag)
for name in [q for q in CARS if q not in TWIN] + FAR + TREES:
    d = np.load(SRC / f'{name}.npz'); p = d['p']; k = float(np.abs(p).max() * 1.0001); a = np.zeros(len(p), np.dtype([('p', '<i2', 3), ('part', 'u1'), ('ao', 'u1'), ('n', 'i1', 4), ('uv', '<u2', 2)])); a['p'] = np.round(p / k * 32767); a['part'] = d['part']; a['ao'] = np.round(np.clip(d['ao'], 0, 1) * 255); a['n'][:, :3] = np.round(d['n'] / np.maximum(np.linalg.norm(d['n'], axis=1, keepdims=True), 1e-9) * 127); a['uv'] = np.round(np.clip(d['uv'] / 8, 0, 1) * 65535)
    t = d['t']; small = np.isin(d['part'][t[:, 0]], [1, 2, 3, 4]) if name in CARS + FAR else d['part'][t[:, 0]] == 21; t = t[np.argsort(small, kind='stable')]; info[name] = [sum(map(len, ind)), int(t.size), round(k, 5), int((~small).sum() * 3) if name in CARS + FAR else int(t.size)]; ind.append((t + nv).ravel().astype('<u4')); nv += len(a); buf.append(a.tobytes())
I = np.concatenate(ind); (DST / 'things.gz').write_bytes(gzip.compress(b''.join(buf) + I.tobytes(), 9, mtime=0)); trees = json.loads((ROOT / 'work/things/trees.json').read_text())
json.dump(dict(verts=nv, indices=len(I), at=info, trees=trees, roofs=json.loads((ROOT / 'work/things/roofs.json').read_text()), palms=json.loads((ROOT / 'work/things/palms.json').read_text()), cars=json.loads((ROOT / 'work/things/cars.json').read_text()), street=json.loads((ROOT / 'work/things/street.json').read_text()), buses=json.loads((ROOT / 'work/things/buses.json').read_text())), open(DST / 'things.json', 'w'), separators=(',', ':'))
for i, name in enumerate(CARS):
    Image.open(SRC / f'{name}.png').save(DST / f'car{i:02}.webp', quality=86, method=6); Image.open(SRC / f'{name}.mask.png').resize((768, 768), Image.BOX).save(DST / f'mask{i:02}.webp', quality=88, method=6)
Image.open(SRC / 'leaves.png').save(DST / 'leaves.webp', quality=84, method=6, exact=True)
print(nv, 'verts', len(I) // 3, 'tris', len(trees), 'trees', {f.name: f.stat().st_size for f in sorted(DST.iterdir())})
