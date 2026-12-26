"""Straight-down picture of the modelled city, used as the map on the tablet.
python3 tools/map/aerial.py -> assets/gear/map.webp (x -230..430, y -390..270)
"""
import subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image
HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[1]; sys.path.insert(0, str(ROOT / 'tools/bake'))
from scene import mesh
v, idx, stat, dyn = mesh(); t = idx[:stat].reshape(-1, 3); p = v['p'][t]; T = v['nt'][t[:, 0], 3].astype(int); uv = v['uv'][t] / 256.; c = v['c'][t].mean(1) / 255.
lo, hi = p.min(1), p.max(1); near = (lo[:, 0] < 460) & (hi[:, 0] > -260) & (lo[:, 1] < 300) & (hi[:, 1] > -420); p, T, uv, c = p[near], T[near], uv[near], c[near]
W = ROOT / 'work'; rec = np.concatenate([p.reshape(-1, 9), uv.reshape(-1, 6), c, T[:, None]], 1).astype('<f4'); (W / 'air.bin').write_bytes(np.uint32(len(rec)).tobytes() + rec.tobytes())
tex = np.zeros((48, 256, 256, 4), 'u1')
for k in range(48): tex[k] = np.asarray(Image.open(ROOT / f'assets/tex/{k:02d}.{"png" if k == 19 else "jpg"}').convert('RGBA').resize((256, 256), Image.BOX))
tex.tofile(W / 'air.tex')
subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', str(HERE / 'aerial.c'), '-I', str(ROOT / 'tools/bake'), '-lm', '-o', str(W / 'aerial')], check=True)
subprocess.run([str(W / 'aerial'), str(W / 'air.bin'), str(W / 'air.tex'), str(W / 'air.rgb')], check=True)
im = Image.fromarray(np.fromfile(W / 'air.rgb', 'u1').reshape(1980, 1980, 3)); im.save(ROOT / 'assets/gear/map.webp', quality=80, method=6); im.resize((990, 990), Image.LANCZOS).save('/home/claude/lab/map.jpg', quality=85)
print((ROOT / 'assets/gear/map.webp').stat().st_size)
