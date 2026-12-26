"""Lay the road pieces at the head of the southern slip road on the slope itself: they were flat steps that hid people's feet.

python tools/city/ramp.py      (changes assets/city.mesh.gz in place; running it again changes nothing)
"""
import gzip, sys
from pathlib import Path
import numpy as np
R = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(R / 'tools/bake'))
from scene import tables
split, count, stat, *_ = tables(); f = R / 'assets/city.mesh.gz'; raw = bytearray(gzip.decompress(f.read_bytes())); rec = np.frombuffer(raw, '<u1', split).reshape(-1, 24); pos = np.ndarray((split // 24, 3), '<f4', raw, 0, (24, 4)); idx = np.frombuffer(raw, '<u4', count, split)[:stat].reshape(-1, 3)
slope = lambda y: -.42 - 10.43 * np.clip((-y - 57) / 207, 0, 1) + .052
P = pos[idx]; c = P.mean(1); up = P[:, :, 2] - slope(P[:, :, 1]); m = (rec[idx[:, 0], 19] == 1) & (c[:, 0] > 196) & (c[:, 0] < 222) & (c[:, 1] < -62) & (c[:, 1] > -100) & (up.max(1) > .03) & (up.max(1) < 1.5); v = np.unique(idx[m]); pos[v, 2] = slope(pos[v, 1]) + .012
print(m.sum(), 'triangles,', len(v), 'vertices'); f.write_bytes(gzip.compress(bytes(raw), 9, mtime=0))
