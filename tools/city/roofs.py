"""Find flat roofs near the junction and spread the equipment that stands on them: work/things/roofs.json
Every row is kind, x, y, z, turn, size. Kinds: 0 solar boiler, 1 chiller, 2 stair head, 3 mast."""
import gzip, json, sys
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / 'tools/bake'))
from scene import tables
split, count, stat, *_ = tables(); raw = gzip.decompress((ROOT / 'work/city.v10.mesh.gz').read_bytes()); R = np.frombuffer(raw[:split], '<u1').reshape(-1, 24); pos = R[:, :12].copy().view('<f4')
t = np.frombuffer(raw[split:split + stat * 4], '<u4').reshape(-1, 3); p = pos[t].astype(float); T = R[t[:, 0], 19]
S, X0, Y0, N = .75, -330., -330., 840; top = np.full((N, N), -99.); flat = np.zeros((N, N), bool); n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); a = np.linalg.norm(n, axis=1); up = np.abs(n[:, 2]) / np.maximum(a, 1e-9)
keep = (up > .2) & ~np.isin(T, (18, 19)) & (p[:, :, 2].max(1) > 3)
for q, u in zip(p[keep], up[keep]):
    lo = np.floor((q[:, :2].min(0) - (X0, Y0)) / S).astype(int); hi = np.ceil((q[:, :2].max(0) - (X0, Y0)) / S).astype(int); lo = np.maximum(lo, 0); hi = np.minimum(hi, N - 1)
    if (hi < lo).any(): continue
    gx, gy = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1), indexing='ij'); x, y = X0 + gx * S, Y0 + gy * S; A, B, C = q; d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
    if abs(d) < 1e-9: continue
    w0 = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / d; w1 = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / d; z = w0 * A[2] + w1 * B[2] + (1 - w0 - w1) * C[2]; ok = (w0 >= 0) & (w1 >= 0) & (w0 + w1 <= 1) & (z > top[gx, gy]); top[gx[ok], gy[ok]] = z[ok]; flat[gx[ok], gy[ok]] = u > .98
rng = np.random.default_rng(7); out = []; order = rng.permutation(N * N); taken = []
def same(i, j, r):
    q = top[max(i - r, 0):i + r + 1, max(j - r, 0):j + r + 1]; return q.size == (2 * r + 1) ** 2 and np.ptp(q) < .12 and flat[max(i - r, 0):i + r + 1, max(j - r, 0):j + r + 1].all()
for k in order:
    i, j = divmod(int(k), N); z = top[i, j]; x, y = X0 + i * S, Y0 + j * S; d = np.hypot(x + 26, y + 6)
    if not 6.5 < z < 62 or d > 270 or not same(i, j, 2): continue
    q = top[max(i - 9, 0):i + 10, max(j - 9, 0):j + 10]; edge = (q < z - 2.5).any()
    if not edge and rng.random() > .25: continue
    ds = min((np.hypot(x - u, y - v) for u, v, w in taken if abs(w - z) < 4), default=99); big = same(i, j, 4)
    if ds < (3.4 if z < 30 else 6.5): continue
    r = rng.random(); home = (x < -60 and y > 60) or z > 14; kind = (0 if r < .62 else 1 if r < .88 else 3) if home else (1 if r < .66 else 3 if r < .80 else 0)
    if big and r > .955: kind = 2
    turn = -1.5708 + rng.normal(0, .06) if kind == 0 else rng.integers(0, 4) * 1.5708; taken.append((x, y, z)); out.append([kind, round(x, 1), round(y, 1), round(float(z), 2), round(float(turn), 2), round(float(rng.uniform(.88, 1.12)), 2)])
# keep only what somebody standing on the junction can see over the roof edge
eyes = [(ex, ey) for ex in (-100, -66, -48, -30, -12, 6, 24) for ey in (-24, -6, 14)]; ground = 3.5
def visible(q):
    _, x, y, z, *_ = q; h = z + (5.5 if q[0] == 3 else 1.5); score = 0
    for ex, ey in eyes:
        L = np.hypot(x - ex, y - ey); s_ = np.arange(3, L - 1.0, .7) / L; i = ((ex + (x - ex) * s_ - X0) / S).round().astype(int).clip(0, N - 1); j = ((ey + (y - ey) * s_ - Y0) / S).round().astype(int).clip(0, N - 1); score += (top[i, j] < ground + (h - ground) * s_).all()
    return score
out = [q for q in out if visible(q) >= 2 and (q[0] != 3 or rng.random() < .3)]
out.sort(key=lambda q: (q[0], np.hypot(q[1] + 26, q[2] + 6))); json.dump(out, open(ROOT / 'work/things/roofs.json', 'w')); print(len(out), 'pieces on roofs', np.bincount([q[0] for q in out]), 'nearest', out[0])
