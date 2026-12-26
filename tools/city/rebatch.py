"""Cut the city into compact pieces so a frame only draws what it can see.

Input is the V10 mesh (work/city.v10.mesh.gz). Triangles are only reordered: tiny ones
(railings, leaves, bolts) go to pieces of their own that are skipped far away.
Writes assets/city.mesh.gz and src/data/cells.js
"""
import gzip, json, sys
from pathlib import Path
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
ROOT = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / 'tools/bake'))
from scene import tables
split, count, stat, batches, dyn = tables()
raw = gzip.decompress((ROOT / 'work/city.v10.mesh.gz').read_bytes()); pos = np.frombuffer(raw[:split], '<u1').reshape(-1, 24)[:, :12].copy().view('<f4')
idx = np.frombuffer(raw[split:split + count * 4], '<u4').copy(); tail = raw[split + count * 4:]
t = idx[:stat].reshape(-1, 3); p = pos[t]; edge = np.max([np.linalg.norm(p[:, a] - p[:, b], axis=1) for a, b in ((0, 1), (1, 2), (2, 0))], 0); c = p.mean(1)
# street trees near the junction are redrawn at night: set their old triangles apart and note where they stand
rec = np.frombuffer(raw[:split], '<u1').reshape(-1, 24); T = rec[t[:, 0], 19]; C = rec[t[:, 0], 20:23]
def parts(q):
    u, inv = np.unique(np.round(p[q].reshape(-1, 3), 2), axis=0, return_inverse=True); iv = inv.reshape(-1, 3); g = coo_matrix((np.ones(len(iv) * 2), (np.r_[iv[:, 0], iv[:, 1]], np.r_[iv[:, 1], iv[:, 2]])), shape=(len(u),) * 2); return connected_components(g, directed=False)[1][iv[:, 0]]
near = (np.abs(c[:, 0] - 60) < 420) & (np.abs(c[:, 1]) < 380); wood = np.where(near & (T == 0) & np.any([(C == q).all(1) for q in ((119, 84, 64), (104, 87, 68), (110, 88, 71))], 0))[0]; lab = parts(wood); base = np.array([p[wood[lab == j]].reshape(-1, 3)[p[wood[lab == j]].reshape(-1, 3)[:, 2].argmin()] for j in range(lab.max() + 1)]); tops = np.array([p[wood[lab == j]][..., 2].max() for j in range(lab.max() + 1)]); foot = []
for j in np.argsort(base[:, 2]):                       # the lowest stick of a bunch is the trunk
    if not any(np.hypot(*(base[j, :2] - base[k, :2])) < 1.9 and base[j, 2] < base[k, 2] + 6 for k in foot): foot.append(j)
leaf = np.where(near & ((T == 18) | (T == 19)))[0]; F = base[foot]; d = np.hypot(c[leaf][:, None, 0] - F[None, :, 0], c[leaf][:, None, 1] - F[None, :, 1]); own = d.argmin(1); ok = (d.min(1) < 6.5) & (c[leaf][:, 2] > F[own, 2] + 1.2); old = np.zeros(len(t), bool); old[wood] = True; old[leaf[ok]] = True; trees = []
for k in range(len(foot)):
    q = leaf[ok & (own == k)]
    if len(q) < 3: old[q] = False; old[wood[np.hypot(*(c[wood][:, :2] - F[k, :2]).T) < 1.9]] = False; continue
    v = p[q].reshape(-1, 3); r = np.percentile(np.hypot(v[:, 0] - F[k, 0], v[:, 1] - F[k, 1]), 92); trees.append([*F[k].round(2).tolist(), round(float(np.percentile(v[:, 2], 98) - F[k, 2]), 2), round(float(r), 2)])
stem = np.where(near & (T == 0) & (C == (121, 88, 71)).all(1))[0]      # the thick lower trunk is a piece of its own: the new tree starts where it did, on the ground
for q in trees:
    m = stem[np.hypot(c[stem][:, 0] - q[0], c[stem][:, 1] - q[1]) < 1.2]
    if len(m): z0 = float(p[m][:, :, 2].min()); old[m] = True; q[3] = round(q[3] + q[2] - z0, 2); q[2] = round(z0, 2)
(ROOT / 'work/things').mkdir(parents=True, exist_ok=True); json.dump(trees, open(ROOT / 'work/things/trees.json', 'w')); print(len(trees), 'trees', 'height', np.percentile([q[3] for q in trees], [5, 50, 95]), 'radius', np.percentile([q[4] for q in trees], [5, 50, 95]))
# the parked cars too: every one has two bumper groups of the same grey, 4.6 m apart, and red lamps behind
from scipy.spatial import cKDTree
bump = np.where((T == 0) & (C == (54, 53, 54)).all(1))[0]; red = np.where((T == 0) & (C == (252, 80, 65)).all(1))[0]; k = cKDTree(c[bump]); lab = connected_components(k.sparse_distance_matrix(k, .45, output_type='coo_matrix'), False)[1]; W = np.array([c[bump[lab == j]].mean(0) for j in range(lab.max() + 1)]); left = set(range(len(W))); cars = []
while left:
    j = left.pop(); m = min(left, key=lambda i: abs(np.linalg.norm(W[i] - W[j]) - 4.6)); left.discard(m); mid = (W[j] + W[m]) / 2; ax = (W[m] - W[j])[:2]; ax = ax / np.linalg.norm(ax); r = red[np.linalg.norm(c[red] - mid, axis=1) < 3]; ax = ax * -np.sign(np.mean((c[r] - mid)[:, :2] @ ax)); d = c - mid; u, v = d[:, 0] * ax[0] + d[:, 1] * ax[1], d[:, 1] * ax[0] - d[:, 0] * ax[1]
    q = (T == 0) & (np.abs(u) < 2.55) & (np.abs(v) < 1.22) & (d[:, 2] > -.72) & (d[:, 2] < 1.5) & (p[:, :, 2].min(1) > mid[2] - .80) & (np.ptp(p[:, :, 2], axis=1) + np.abs(d[:, 2] + .72) > .03); old |= q; cars.append([*np.round(mid[:2], 2).tolist(), round(float(np.arctan2(ax[1], ax[0])), 3), round(float(np.percentile(p[q][:, :, 2], 1)), 2)])
cars.sort(key=lambda q: np.hypot(q[0] + 26, q[1] + 6)); json.dump(cars, open(ROOT / 'work/things/cars.json', 'w')); print(len(cars), 'cars set apart')
# the buses, boxes of flat colour: a whole one stands there now. [x, y, heading]
deep = []; BUSES = [[-61.0, -18.15, 0.], [231.0, -61.05, -.3416], [297.0, -56.8, 2.80], [58.9, 108.7, 1.2377], [-151.8, -15.0, 0.]]; HUES = np.array([(52, 77, 87), (72, 101, 112), (21, 28, 33), (18, 32, 41), (19, 28, 32), (167, 178, 177), (65, 72, 84), (113, 198, 180), (196, 203, 205), (195, 209, 213), (21, 99, 117), (38, 54, 60), (20, 39, 51), (70, 143, 128), (255, 240, 199), (255, 197, 74), (255, 197, 75), (41, 56, 65), (65, 93, 103), (185, 69, 62), (252, 80, 65), (16, 24, 33), (32, 37, 44), (14, 21, 22), (13, 22, 29), (21, 26, 33)])
for x, y, h in BUSES:
    d = c[:, :2] - [x if x != -61.0 else -59.9, y]; u = d @ [np.cos(h), np.sin(h)]; w = d @ [-np.sin(h), np.cos(h)]; q = (np.abs(u) < 6.35) & (np.abs(w) < 1.62) & (((T == 0) & (np.abs(C[:, None].astype(int) - HUES[None]).sum(2).min(1) < 4)) | ((T >= 48) & (T <= 51) & (x == -61.0))); g0 = np.percentile(p[q][..., 2], .5); q &= (c[:, 2] > g0 - .1) & (c[:, 2] < g0 + 4.2) & ~((np.abs(w) > 1.42) & (C == (185, 69, 62)).all(1)); q |= (x == -61.0) & ((T == 0) | (T >= 48) & (T <= 51)) & (np.abs(u) < 8.2) & (np.abs(w) < 1.75) & (c[:, 2] > g0 + .62) & (c[:, 2] < g0 + 4.2) & (edge < 13); old |= q; deep.append(round(float(g0), 2)); print('bus', x, y, q.sum(), 'triangles set apart, ground', deep[-1])
BUSES[1][:2] = 231.12, -60.70      # a step away from the kerb
json.dump([b + [g] for b, g in zip(BUSES, deep)], open(ROOT / 'work/things/buses.json', 'w'))
# the first version's people at the stops, balls on sticks: whoever waits there now is one of the crowd. [x, y, ground]
skin = np.where((T == 0) & np.any([(C == q).all(1) for q in ((208, 154, 119), (170, 117, 83), (221, 176, 148), (197, 137, 104), (153, 105, 72))], 0))[0]; k = cKDTree(c[skin]); lab = connected_components(k.sparse_distance_matrix(k, .5, output_type='coo_matrix'), False)[1]; dolls = []
for j in range(lab.max() + 1):
    v = p[skin[lab == j]].reshape(-1, 3); m = (v.min(0) + v.max(0)) / 2; top = v[:, 2].max(); q = np.where((T == 0) & (np.hypot(c[:, 0] - m[0], c[:, 1] - m[1]) < .55) & (c[:, 2] < top + .3) & (c[:, 2] > top - 1.95) & (edge < .7) & ~(C == (238, 233, 217)).all(1))[0]
    u, inv, n = np.unique(C[q], axis=0, return_inverse=True, return_counts=True); q = q[n[inv.ravel()] >= 12]; old[q] = True; dolls.append([*m[:2].round(2).tolist(), round(float(p[q][:, :, 2].min()), 2)])
json.dump(dolls, open(ROOT / 'work/things/dolls.json', 'w')); print(len(dolls), 'dolls set apart', dolls)
# and the palms of the median: trunk brown, four greens
wood = np.where((T == 0) & (C == (85, 67, 55)).all(1))[0]; k = cKDTree(c[wood]); lab = connected_components(k.sparse_distance_matrix(k, 1.2, output_type='coo_matrix'), False)[1]; palms = []; green = (T == 0) & np.any([(C == q).all(1) for q in ((81, 99, 48), (55, 83, 58), (65, 96, 68), (112, 121, 70), (98, 74, 50), (118, 84, 62))], 0)
for j in range(lab.max() + 1):
    v = p[wood[lab == j]].reshape(-1, 3); lo, hi = v.min(0), v.max(0)
    if hi[2] - lo[2] < 3: continue
    b = (lo + hi) / 2; old[wood[lab == j]] = True; old |= green & (np.hypot(c[:, 0] - b[0], c[:, 1] - b[1]) < 5.2) & (c[:, 2] > lo[2] + 1.5); palms.append([round(float(b[0]), 2), round(float(b[1]), 2), round(float(lo[2]), 2), round(float(hi[2] - lo[2]), 2)])
json.dump(palms, open(ROOT / 'work/things/palms.json', 'w')); print(len(palms), 'palms set apart')
# the old benches, a plank on a block: a real one stands there now
wood = np.where((T == 0) & (C == (168, 104, 62)).all(1))[0]; k = cKDTree(c[wood]); lab = connected_components(k.sparse_distance_matrix(k, 1.1, output_type='coo_matrix'), False)[1]; benches = []
for j in range(lab.max() + 1):
    v = p[wood[lab == j]].reshape(-1, 3); m = v.mean(0); e = np.linalg.eigh(np.cov((v - m)[:, :2].T))[1][:, 1]; u = np.abs((c[:, :2] - m[:2]) @ e); w = np.abs((c[:, :2] - m[:2]) @ [-e[1], e[0]]); old |= (T == 0) & (u < 1.1) & (w < .45) & (c[:, 2] < m[2] + .12) & (c[:, 2] > m[2] - .75) & ((C == (168, 104, 62)).all(1) | (C == (41, 56, 65)).all(1)); benches.append([round(float(m[0]), 2), round(float(m[1]), 2), round(float(np.arctan2(e[1], e[0])), 3)])
json.dump(benches, open(ROOT / 'work/things/benches.json', 'w')); print(len(benches), 'benches set apart')
# poles, posts and bollards are prisms of five to eight sides: shade them as the round things they are
flat = np.frombuffer(raw[:split], '<u1').reshape(-1, 24).copy(); q = np.where((np.hypot(c[:, 0] + 30, c[:, 1] + 5) < 260) & (T == 0) & ~old)[0]; key = np.c_[np.round(p[q].reshape(-1, 3) * 250).astype(np.int64), np.repeat(C[q].astype(int) @ [65536, 256, 1], 3)]; u, inv = np.unique(key, axis=0, return_inverse=True); iv = inv.ravel().reshape(-1, 3); lab = connected_components(coo_matrix((np.ones(len(iv) * 2), (np.r_[iv[:, 0], iv[:, 1]], np.r_[iv[:, 1], iv[:, 2]])), shape=(len(u),) * 2), False)[1][iv[:, 0]]; o = np.argsort(lab); lab = lab[o]; cutp = np.r_[0, np.nonzero(np.diff(lab))[0] + 1, len(lab)]; fn = np.cross(p[q][:, 1] - p[q][:, 0], p[q][:, 2] - p[q][:, 0]); fn /= np.maximum(np.linalg.norm(fn, axis=1), 1e-9)[:, None]; rounds = 0
for a, b in zip(cutp[:-1], cutp[1:]):
    if not 10 <= b - a <= 24: continue
    k = o[a:b]; s_ = k[np.abs(fn[k][:, 2]) < .5]; v = p[q[s_]].reshape(-1, 3)
    if len(s_) < 10: continue
    e = np.ptp(v, axis=0); lv = np.unique(np.round(v[:, 2], 2)); sides = len(np.unique(np.round(np.degrees(np.arctan2(fn[s_][:, 1], fn[s_][:, 0])) / 8) % 45))
    if max(e[0], e[1]) > 1.3 or e[2] < .25 or not 5 <= sides <= 10: continue
    zl, zh = v[:, 2].min(), v[:, 2].max(); lo, hi = v[v[:, 2] < zl + .3 * e[2]], v[v[:, 2] > zh - .3 * e[2]]
    if len(lo) + len(hi) < len(v): continue
    ca, cb = (lo.min(0) + lo.max(0)) / 2, (hi.min(0) + hi.max(0)) / 2; ax = cb - ca; ax /= np.linalg.norm(ax); d = v - ca; d -= (d @ ax)[:, None] * ax; r = np.linalg.norm(d, axis=1, keepdims=True); n_ = d / np.maximum(r, 1e-6)
    if (np.sum(n_.reshape(-1, 3, 3).mean(1) * fn[s_], 1) < 0).mean() > .5: n_ = -n_ if False else n_
    flat[t[q[s_]].ravel(), 16:19] = np.round(n_ * 127).astype('i1').view('u1'); rounds += 1
raw = flat.tobytes() + raw[split:]; print(rounds, 'poles and posts made round')
group = np.where(old, 4, np.where(edge < .5, 0, np.where(edge < 1.7, 1, np.where(edge < 30, 2, 3)))); LIMIT = [70, 170, 1e4, 1e4, 170]; order, cells = [], []

def cut(ids, g):
    q = c[ids]; w = np.ptp(q, axis=0)
    if len(ids) > 2600 or (len(ids) > 500 and w.max() > (90 if g < 3 else 1e9)):
        a = w.argmax(); s = ids[np.argsort(q[:, a], kind='stable')]; m = len(s) // 2; cut(s[:m], g); cut(s[m:], g); return
    v = p[ids].reshape(-1, 3); lo, hi = v.min(0), v.max(0); mid = (lo + hi) / 2; r = np.linalg.norm(v - mid, axis=1).max()
    cells.append([sum(map(len, order)) * 3, len(ids) * 3, *mid.round(1).tolist(), float(np.ceil(r)), LIMIT[g]] + ([1] if g == 4 else [])); order.append(ids)

for g in range(5):
    if (group == g).any(): cut(np.where(group == g)[0], g)
o = np.concatenate(order); assert len(np.unique(o)) == len(t)
idx[:stat] = t[o].ravel()
# the command post: tent and gear first, the old vehicles last, so the night can stop before them
a0, n0 = dyn['120']; tt = idx[a0:a0 + n0].reshape(-1, 3).copy(); cc = pos[tt].mean(1); car = np.zeros(len(tt), bool)
for x0, x1, y0, y1 in ((-59.45, -52.9, 7.38, 9.8), (-49.35, -44.3, 1.1, 3.35), (-39.95, -34.0, 4.85, 7.15)): car |= (cc[:, 0] > x0) & (cc[:, 0] < x1) & (cc[:, 1] > y0) & (cc[:, 1] < y1)
idx[a0:a0 + n0] = np.concatenate([tt[~car], tt[car]]).ravel(); print('command post', (~car).sum(), 'kept', car.sum(), 'vehicle triangles')
body = raw[:split] + idx.tobytes() + tail
(ROOT / 'assets/city.mesh.gz').write_bytes(gzip.compress(body, 9, mtime=0))
(ROOT / 'src/data/cells.js').write_text(' // pieces of the city: first index, count, centre, radius, how far it is worth drawing\n const cells=' + json.dumps(cells, separators=(',', ':')) + ';\n // triangles of the command post without its vehicles\n const postOnly=' + str(int((~car).sum()) * 3) + ';\n // where somebody waits: at the stops and on the corners\n const waitAt=' + json.dumps([[round(v, 2) for v in q] for q in dolls], separators=(',', ':')) + ';\n')
print(len(cells), 'pieces', np.bincount(group), 'mesh', (ROOT / 'assets/city.mesh.gz').stat().st_size, 'was', (ROOT / 'work/city.v10.mesh.gz').stat().st_size)
