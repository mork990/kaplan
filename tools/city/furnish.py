"""Furnish the pavements: where tree pits, benches, cabinets, scooters, bicycles, bins and the coffee kiosks stand.

Reads tools/city/walkmask.bare.png (what is pavement, road and wall, 1/3 m) and work/things/busy.json (where people of the game walk and stand,
recorded from the running game). Writes work/things/street.json for pack.py and assets/walkmask.png, in which the cells of the new things are one brighter: closed, except on the day tour where they are not drawn.
"""
import gzip, json, sys
from pathlib import Path
import numpy as np, cv2
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter, label
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / 'tools/bake'))
from scene import tables
im = np.array(Image.open(ROOT / 'tools/city/walkmask.bare.png').convert('RGBA' if False else Image.open(ROOT / 'tools/city/walkmask.bare.png').mode)); s = im[..., 0]; Hh, Ww = s.shape; busy = json.loads((ROOT / 'work/things/busy.json').read_text()); K = 1 / 3
cell = lambda x, y: (np.floor((345 - np.asarray(y)) * 3).astype(int), np.floor((np.asarray(x) + 260) * 3).astype(int)); at = lambda i, j: ((j + .5) * K - 260, 345 - (i + .5) * K)
pave = (s == 221) | (s == 63); road = (s == 110) | (s == 50) | (im[..., 2] > 0) | (im[..., 1] > 0); dr = edt(~road) * K; dw = edt(~((s == 0) & (im[..., 1] == 0) & (im[..., 2] == 0))) * K
# keep clear: the ways people take, the zebra crossings and the cycle path, the places where things happen
clear = np.zeros(s.shape, bool)
def disc(q, r):
    m = np.ones(s.shape, bool); i, j = cell(*np.array(q, float).reshape(-1, 2).T); ok = (i >= 0) & (i < Hh) & (j >= 0) & (j < Ww); m[i[ok], j[ok]] = False; return edt(m) * K < r
P = np.array(busy['people']); clear |= disc(P[:, :2], 1.0) | disc(busy['route'], 1.15) | disc(busy['points'], 7) | disc(busy['homes'], 6) | disc(busy['parked'], 6) | disc([q[:2] for q in busy['towers']], 3.5) | disc([f[:2] for f in busy['fences']], 1.6) | disc([busy['stage']], 13)
split, count, stat, batches, dyn = tables(); raw = gzip.decompress((ROOT / 'assets/city.mesh.gz').read_bytes()); rec = np.frombuffer(raw[:split], '<u1').reshape(-1, 24); pos = rec[:, :12].copy().view('<f4'); t = np.frombuffer(raw[split:split + count * 4], '<u4')[:stat].reshape(-1, 3); p = pos[t]; T = rec[t[:, 0], 19]; C = rec[t[:, 0], 20:23].astype(int)
n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); flat = np.abs(n[:, 2]) > .97 * np.maximum(np.linalg.norm(n, axis=1), 1e-9); near = lambda *c: np.any([np.abs(C - k).max(1) <= 2 for k in c], 0); low = p[:, :, 2].max(1) < 14
def draw(sel):
    m = np.zeros(s.shape, np.uint8)
    for q in p[sel]: cv2.fillPoly(m, [np.round(np.stack([(q[:, 0] + 260) * 3, (345 - q[:, 1]) * 3], 1) * 16).astype(np.int32)], 1, cv2.LINE_8, 4)
    return m > 0
zebra = draw((T == 0) & flat & low & near((238, 233, 217))); cycle = draw((T == 0) & flat & low & near((70, 143, 128), (71, 122, 111))); lawn = draw(((T == 32) | (T == 0) & near((123, 137, 81))) & flat & low & (p[:, :, 2].min(1) > -2.2))
big = cv2.morphologyEx(zebra.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2))) > 0; clear |= edt(~big) * K < 2.2; clear |= edt(~cycle) * K < .55
# solid things of the city itself that the walking map forgot
tall = (p[:, :, 2].max(1) - p[:, :, 2].min(1) > .25) & (p[:, :, 2].min(1) < 13); ground = np.full(s.shape, np.nan)
z_, zn = label((s == 0) & (im[..., 1] == 0) & (im[..., 2] == 0)); huge = np.isin(z_, np.nonzero(np.bincount(z_.ravel(), minlength=zn + 1) > 900)[0][1:]); huge &= s == 0; q_, qn = label(pave, np.ones((3, 3))); touch = np.unique(q_[pave & (edt(~huge) < 2.5)]); median = pave & ~np.isin(q_, touch); island = np.bincount(q_.ravel(), minlength=qn + 1)[q_] > 6000
free = pave & ~clear & ~lawn & (~median | False); used = np.zeros(s.shape, bool); out = []; rg = np.random.default_rng(20261225); gy, gx = np.gradient(gaussian_filter(np.minimum(dr, 9), 2.)); wy, wx = np.gradient(gaussian_filter(np.minimum(dw, 9), 2.))
def stamp(a, b, turn, L, W, grow):
    """cells of a rectangle, L along the turn, W across"""
    r = np.hypot(L, W) / 2 + grow + .3; i0, j0 = cell(a, b); k = int(r * 3) + 1; I, J = np.mgrid[max(0, i0 - k):min(Hh, i0 + k + 1), max(0, j0 - k):min(Ww, j0 + k + 1)]; X, Y = at(I, J); u = (X - a) * np.cos(turn) + (Y - b) * np.sin(turn); v = (Y - b) * np.cos(turn) - (X - a) * np.sin(turn); m = (np.abs(u) < L / 2 + grow) & (np.abs(v) < W / 2 + grow); return I[m], J[m]
def put(name, a, b, turn, L, W, grow=.45, paint=0, burn=True, test=True):
    I, J = stamp(a, b, turn, L, W, grow)
    if test and (len(I) == 0 or not free[I, J].all() or used[I, J].any()): return False
    i, j = cell(a, b); out.append([name, round(float(a), 2), round(float(b), 2), 1 if s[i, j] == 63 else 0, round(float(turn), 3), paint]); I, J = stamp(a, b, turn, L, W, .12)
    if burn: used[I, J] = True
    return True
def spread(cand, gap):
    """cells in random order, no two of them closer than the gap"""
    I, J = np.nonzero(cand); o = rg.permutation(len(I)); kept = []; grid = {}
    for k in o:
        a, b = at(I[k], J[k]); key = (int(a // gap), int(b // gap))
        if any(np.hypot(a - q[0], b - q[1]) < gap for u in (-1, 0, 1) for v in (-1, 0, 1) for q in grid.get((key[0] + u, key[1] + v), [])): continue
        ok = yield a, b, I[k], J[k]
        if ok: grid.setdefault(key, []).append((a, b))
def run(gen, make):
    ok = None; c = 0
    try:
        q = next(gen)
        while True: ok = make(*q); c += bool(ok); q = gen.send(ok)
    except StopIteration: pass
    return c
from_road = lambda i, j: float(np.arctan2(-gy[i, j], gx[i, j])); from_wall = lambda i, j: float(np.arctan2(-wy[i, j], wx[i, j])); rgb = lambda r, g, b: -(int(round(r ** .5 * 31)) * 1024 + int(round(g ** .5 * 31)) * 32 + int(round(b ** .5 * 31)) + 1); core = np.zeros(s.shape, bool); I, J = np.mgrid[0:Hh, 0:Ww]; X, Y = at(I, J); free &= ~((X < -55) & (Y > -6.4) & (Y < -.2)); core = (X > -62) & (X < 16) & (Y > -30) & (Y < 24)
for a, b, t0 in json.loads((ROOT / 'work/things/benches.json').read_text()):      # benches the city already had; they look at the street
    i, j = cell(a, b); n_ = t0 + np.pi / 2; e = from_road(i, j) + np.pi; put('bench', a, b, n_ if np.cos(n_ - e) > 0 else n_ + np.pi, .8, 1.95, .2, test=False); clear |= np.hypot(X - a, Y - b) < 4.5
free &= ~clear
# two kiosks, on the widest pavement near these places
for tx, ty in ((-30, 62), (34, 24)):
    q = free & ~core & (np.hypot(X - tx, Y - ty) < 34) & (dr > 3.4) & (dw > 2.6); I_, J_ = np.nonzero(q); o = np.argsort(-(np.minimum(dw[I_, J_], 6) + np.minimum(dr[I_, J_], 7) - .09 * np.hypot(X[I_, J_] - tx, Y[I_, J_] - ty)))
    for k in o[::7]:
        i, j = I_[k], J_[k]; turn = from_wall(i, j)
        if put('kiosk', X[i, j] , Y[i, j], turn, 2.9, 3.9, .5, rgb(.045, .13, .10) if tx < 0 else rgb(.30, .055, .035)): print('kiosk', at(i, j)); break
far = ~core
print('cabinets', run(spread(free & (dw > .3) & (dw < .75) & (dr > 1.6), 30), lambda a, b, i, j: put('cabinet', a, b, from_wall(i, j), .5, 1.05, .10, rgb(*[(.22, .23, .21), (.15, .19, .15), (.30, .29, .25)][int(rg.integers(3))]))))
print('benches', run(spread(free & (dr > 1.5) & (dr < 4.2) & (dw > 1.0), 17), lambda a, b, i, j: put('bench', a, b, from_road(i, j) + (np.pi if rg.random() < .35 else 0), .8, 1.95, .40)))
def rack(a, b, i, j):
    t0 = from_road(i, j); n_ = int(rg.integers(2, 5)); c = 0
    for k in range(n_): o = (k - (n_ - 1) / 2) * .85; c += put('bike', a - np.sin(t0) * o, b + np.cos(t0) * o, t0 + rg.normal(0, .04) + (np.pi if rg.random() < .3 else 0), 1.8, .62, .02, rgb(*[(.02, .24, .10), (.02, .24, .10), (.05, .05, .055), (.42, .42, .40), (.03, .07, .22), (.35, .03, .03)][int(rg.integers(6))]))
    return c > 1
print('bicycle racks', run(spread(free & (dr > 1.4) & (dr < 2.8) & (dw > 1.1), 40), rack))
def pack(a, b, i, j):
    t0 = from_road(i, j) + rg.choice([-1, 1]) * rg.uniform(.5, .9); n_ = int(rg.integers(2, 6)); c = 0; col = [(.30, .55, .03), (.62, .20, .02), (.10, .42, .45)][int(rg.integers(3))]; e = from_road(i, j)
    for k in range(n_): o = (k - (n_ - 1) / 2) * .62; c += put('scooter', a - np.sin(e) * o + rg.normal(0, .05), b + np.cos(e) * o + rg.normal(0, .05), t0 + rg.normal(0, .10), 1.15, .42, .0, rgb(*col))
    return c > 1
print('scooter groups', run(spread(free & (dr > .75) & (dr < 1.5), 26), pack))
print('big bins', run(spread(free & far & (dr > .75) & (dr < 1.3) & (dw > 1.2), 46), lambda a, b, i, j: put('skip', a, b, from_road(i, j) + np.pi / 2, 1.5, 1.15, .10, rgb(.012, .085, .035)) and (put('skip', a + 1.62 * np.cos(from_road(i, j) + np.pi / 2), b + 1.62 * np.sin(from_road(i, j) + np.pi / 2), from_road(i, j) + np.pi / 2 + .06, 1.5, 1.15, .05, rgb(.012, .085, .035)) or True)))
print('litter bins', run(spread(free & (dr > .5) & (dr < 1.1), 24), lambda a, b, i, j: put('bin', a, b, 0, .55, .55, .08)))
# every street tree that grows out of the pavement gets its square of earth
trees = json.loads((ROOT / 'work/things/trees.json').read_text()); c = 0
for a, b, z, h, r in trees:
    i, j = cell(a, b)
    if not (4 < i < Hh - 5 and 4 < j < Ww - 5): continue
    w = np.s_[i - 3:i + 4, j - 3:j + 4]
    if pave[w].mean() < .45 or lawn[w].any() or cycle[i - 1:i + 2, j - 1:j + 2].any() or h > 11: continue
    I, J = stamp(a, b, 0, 1.2, 1.2, 0); 
    if used[I, J].any(): continue
    v = s[w][pave[w]]; out.append(['pit', round(a, 2), round(b, 2), 1 if (v == 63).mean() > .5 else 0, round(from_road(i, j) if dr[i, j] < 8 else 0, 3), 0]); c += 1
print('tree pits', c)
new = im.copy(); new[used & pave, 0] += 1; Image.fromarray(new).save(ROOT / 'assets/walkmask.png', optimize=False); json.dump(out, open(ROOT / 'work/things/street.json', 'w')); print(len(out), 'things;', used.sum(), 'cells closed', (ROOT / 'assets/walkmask.png').stat().st_size)
if '--map' in sys.argv:
    v = np.zeros((*s.shape, 3), np.uint8); v[pave] = (90, 84, 70); v[road] = (50, 50, 55); v[clear & pave] = (70, 60, 60); v[lawn] = (40, 70, 30)
    for nm, a, b, _, turn, _ in out:
        i, j = cell(a, b); cv2.circle(v, (int(j), int(i)), 3, dict(kiosk=(255, 60, 60), cabinet=(200, 200, 200), bench=(255, 190, 90), bike=(80, 160, 255), scooter=(190, 255, 60), skip=(30, 220, 90), bin=(255, 255, 255), pit=(150, 100, 60))[nm], -1)
    Image.fromarray(v[300:1900, 80:2200]).save('/home/claude/lab/c.png')
