"""Lamp heads of the streets outside the baked square: src/data/far-lamps.js  ([x,y,z,r,g,b,cut] like lampHeads)"""
import gzip, json, sys
from pathlib import Path
import numpy as np
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
ROOT = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(Path(__file__).parent))
from scene import tables
from lamps import grade
split, count, stat, *_ = tables(); raw = gzip.decompress((ROOT / 'work/city.v10.mesh.gz').read_bytes()); R = np.frombuffer(raw[:split], '<u1').reshape(-1, 24); P = R[:, :12].copy().view('<f4'); t = np.frombuffer(raw[split:split + stat * 4], '<u4').reshape(-1, 3)
c = R[t[:, 0], 20:23] / 255; m = P[t].mean(1).astype(float); q = (R[t[:, 0], 19] == 0) & (c[:, 0] > .985) & (c[:, 1] > .905) & (c[:, 1] < .975) & (c[:, 2] > .6) & (c[:, 2] < .81) & ((m[:, 2] > 5.2) | (m[:, 0] > 200) & (m[:, 2] > 1.9)); m = m[q]
lab = connected_components(cKDTree(m).sparse_distance_matrix(cKDTree(m), 1., output_type='coo_matrix'), False)[1]; L = np.array([m[lab == k].mean(0) for k in range(lab.max() + 1)])
src = (ROOT / 'src/data/lamps.js').read_text(); near = np.array([r[:3] for r in json.loads(src[src.index('[['):src.index(']]') + 2])]); L = L[cKDTree(near).query(L)[0] > 1.5]; L = L[(L[:, 0] > -330) & (L[:, 0] < 440) & (np.abs(L[:, 1]) < 330)]
rng = np.random.default_rng(5); out = []
for x, y, z in L:
    low = z < 5.2; h = z + 10.8 if low and x > 200 else max(3., z - float(grade(x, y))); tone = np.array([1, .72, .42] if low else [1, .60, .24] if h < 6.2 else [1, .80, .55]) * (1 + .06 * rng.standard_normal(3)); out.append([round(float(v), 1) for v in (x, y, z - .12, *(tone * 1.15 * h ** 2), min(60, 5.2 * h + 10))])
(ROOT / 'src/data/far-lamps.js').write_text(' // street lamps outside the baked square, down to the highway\n const farLamps=' + json.dumps(out, separators=(',', ':')) + ';\n'); print(len(out), 'lamps', sum(o[2] < 5 for o in out), 'over the highway', np.ptp(np.array(out)[:, 2]))
