"""Street trees: branches grown towards a round crown, leaves on small cards.

python tools/things/tree.py  ->  work/things/tree{0,1,2}.npz (near), tree{0,1,2}f.npz (far) + leaves.png
Height 1, stretched in the game to the size of the tree that stands there.
"""
import sys
from pathlib import Path
import numpy as np, cv2
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / 'tools/people'))
from assemble import Mesh, normals, openness
OUT = ROOT / 'work/things'; BARK, LEAF = 20, 21

def leaves():
    """four sprigs of a ficus, painted leaf by leaf"""
    S = 1024; im = np.zeros((S, S, 4), np.float32); rg = np.random.default_rng(5)
    for q in range(4):
        cx, cy = 256 + 512 * (q % 2), 256 + 512 * (q // 2); col = np.zeros((512, 512, 3), np.float32); al = np.zeros((512, 512), np.float32); items = []
        for b in range(15 + q % 3):
            a = rg.uniform(0, 6.28); r = rg.uniform(90, 215); p0 = np.array([256, 256.]) + rg.normal(0, 26, 2); d = np.array([np.cos(a), np.sin(a)]); bend = rg.uniform(-.5, .5); n = int(r / 15)
            pts = [p0 + d * r * t + np.array([-d[1], d[0]]) * bend * r * t * t * .4 for t in np.linspace(0, 1, n + 1)]; cv2.polylines(col, [np.round(np.array(pts) * 16).astype(np.int32)], False, (62, 52, 36), 3, cv2.LINE_AA, 4); cv2.polylines(al, [np.round(np.array(pts) * 16).astype(np.int32)], False, 1., 3, cv2.LINE_AA, 4)
            for i, p in enumerate(pts[1:]):
                for s in (-1, 1): items.append((rg.random(), p, a + s * rg.uniform(.5, 1.25) + bend * i / n, rg.uniform(30, 47) * (1.05 - .35 * i / n)))
            items.append((1.2, pts[-1], a + bend, 38))
        for depth, p, a, l in sorted(items, key=lambda t: t[0]):
            t = np.linspace(0, 1, 13); w = l * .235 * np.sin(np.pi * t ** .82) * (1 - .25 * t); d = np.array([np.cos(a), np.sin(a)]); e = np.array([-d[1], d[0]]); up = p + d * (t * l)[:, None] + e * w[:, None]; dn = p + d * (t * l)[:, None] - e * w[:, None]; pts = np.concatenate([up, dn[::-1]]); hue = rg.uniform(0, 1); base = np.array([58 + 34 * hue, 86 + 34 * hue, 34 + 12 * hue]) * (.52 + .55 * min(1, depth)) * rg.uniform(.85, 1.15)
            q_ = lambda v: np.round(v * 16).astype(np.int32)
            cv2.fillPoly(al, [q_(pts)], 1., cv2.LINE_AA, 4); cv2.fillPoly(col, [q_(pts)], tuple(base), cv2.LINE_AA, 4); cv2.fillPoly(col, [q_(np.concatenate([p + d * (t * l)[:, None], dn[::-1]]))], tuple(base * .82), cv2.LINE_AA, 4); cv2.line(col, tuple(q_(p)), tuple(q_(p + d * l * .93)), tuple(base * 1.32), 1, cv2.LINE_AA, 4)
        m = cv2.GaussianBlur(al, (0, 0), 9)[..., None]; near = cv2.GaussianBlur(col * al[..., None], (0, 0), 9) / np.maximum(m, .02); col = np.where(al[..., None] > .5, col, np.where(m > .02, near, (60, 82, 38))); y, x = cy - 256, cx - 256; im[y:y + 512, x:x + 512, :3] = col; im[y:y + 512, x:x + 512, 3] = al * 255
    Image.fromarray(np.clip(im, 0, 255).astype(np.uint8)).save(OUT / 'leaves.png')

def limb(mesh, pts, rad, seg):
    pts = np.array(pts); d = np.gradient(pts, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); e = np.cross(d[0], [.3, 1, .2]); e /= np.linalg.norm(e); V, U = [], []; a = np.linspace(0, 2 * np.pi, seg + 1); run = 0
    for i, (p, r) in enumerate(zip(pts, rad)):
        e = e - d[i] * (e @ d[i]); e /= np.linalg.norm(e); g = np.cross(d[i], e); run += np.linalg.norm(p - pts[i - 1]) if i else 0
        V.append(p + r * (np.cos(a)[:, None] * e + np.sin(a)[:, None] * g)); U.append(np.stack([a / 6.283 * max(1, round(rad[0] * 40)), np.full(seg + 1, run * 7)], 1))
    n = seg + 1; V = np.concatenate(V); U = np.concatenate(U); f = np.array([[i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j] for i in range(len(pts) - 1) for j in range(seg)]); N = normals(V, f); c = np.repeat(pts, n, 0)
    if ((V - c) * N).sum() < 0: f = f[:, ::-1]; N = -N
    mesh.add(V, N, f, U, f, np.zeros((len(V), 1)), BARK)

def grow(kind):
    rg = np.random.default_rng(40 + kind); squat = [.36, .42, .33][kind]; c = np.array([0, 0, [.64, .62, .66][kind]]); half = np.array([squat, squat, [.35, .33, .33][kind]]); inside = lambda p: (((p - c) / half) ** 2).sum(-1); limbs, tips = [], []
    lumps = [(c + half * .55 * np.array([np.cos(a), np.sin(a), rg.uniform(-.5, .75)]), rg.uniform(.40, .62)) for a in rg.uniform(0, 6.28, 9)] + [(c + [0, 0, half[2] * .45], .6)]
    fork = [.26, .22, .30][kind]; trunk = [np.array([0, 0, -.02]), np.array([.004, .002, .03])]; way = rg.normal(0, .02, 2)
    for t in np.linspace(.2, 1, 6): trunk.append(np.array([way[0] * t * t, way[1] * t * t, fork * t]))
    r0 = [.021, .024, .018][kind]; limbs.append((trunk, [r0 * 1.7, r0 * 1.18] + [r0 * (1 - .22 * t) for t in np.linspace(.2, 1, 6)], 0))
    def branch(p, d, l, r, lev):
        pts = [p]; k = 5 if lev < 2 else 4
        for i in range(k):
            d = d + rg.normal(0, .13, 3) + np.array([0, 0, .05 if lev else .10]); q = pts[-1]; d -= .35 * np.clip(inside(q) - .75, 0, 1) * (q - c); d /= np.linalg.norm(d); pts.append(q + d * l / k)
        limbs.append((pts, list(np.linspace(r, r * .55, k + 1)), lev))
        if lev < 3:
            for i in range([4, 4, 3][lev]):
                t = rg.uniform(.35, 1); j = min(k, int(t * k) + 1); out = pts[j] - pts[j - 1]; out /= np.linalg.norm(out); side = np.cross(out, rg.normal(size=3)); side /= np.linalg.norm(side); branch(pts[j], out * .75 + side * .75, l * rg.uniform(.52, .72), r * .52, lev + 1)
        if lev >= 1: tips.extend(pts[2:])
    for i in range(5): a = 6.283 * i / 5 + rg.uniform(-.3, .3); branch(trunk[-1] - [0, 0, rg.uniform(0, .05)], np.array([np.cos(a) * .75, np.sin(a) * .75, rg.uniform(.75, 1.25)]), half[0] * rg.uniform(.72, .95), r0 * .50, 0)
    tips = np.array(tips); return dict(limbs=limbs, tips=tips, c=c, half=half, rg=rg, lumps=lumps)

def build(kind, far):
    g = grow(kind); rg = np.random.default_rng(90 + kind); m = Mesh(); c, half = g['c'], g['half']
    for pts, rad, lev in g['limbs']:
        if lev <= (0 if far else 2): limb(m, pts[::2] if far else pts, rad[::2] if far else rad, [6, 4, 3][min(lev, 2)] if far else [10, 6, 4][min(lev, 2)])
    n, size = (150, .118) if far else (620, .066); P = []
    while len(P) < n:
        q = g['tips'][rg.integers(len(g['tips']))] + rg.normal(0, .030, 3); e = (((q - c) / half) ** 2).sum()
        if e < rg.uniform(.05, 1.25) and q[2] > c[2] - half[2] * .92 and (e > .22 or rg.random() < .25): P.append(q)
    P = np.array(P); V, N, U, F = [], [], [], []
    for i, p in enumerate(P):
        o = (p - c) / half; o /= np.linalg.norm(o) + 1e-6; nn = o * .8 + rg.normal(0, .55, 3); nn /= np.linalg.norm(nn); e = np.cross(nn, rg.normal(size=3)); e /= np.linalg.norm(e); h = np.cross(nn, e); s = size * rg.uniform(.75, 1.25); k = rg.integers(4); u0, v0 = .5 * (k % 2), .5 * (k // 2); b = len(V)
        for a_, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1)): V.append(p + (e * a_ + h * b_) * s + nn * s * .22 * (a_ * b_)); n_ = o * .85 + (V[-1] - p) / s * .35; N.append(n_ / np.linalg.norm(n_)); U.append([(u0 + .25 + .245 * a_) / 2, v0 + .25 + .245 * b_])
        F.append([b, b + 1, b + 2, b + 3])
    V, N, U, F = map(np.array, (V, N, U, F)); m.add(V, N, F, U, F, np.zeros((len(V), 1)), LEAF); d = m.done()
    # leaves deep in the crown and low in it see little light
    e = np.sqrt((((d['p'] - c) / half) ** 2).sum(1)); ao = np.where(d['part'] == LEAF, np.clip(.20 + .72 * np.clip(e, 0, 1.1) ** 1.7 + .10 * (d['p'][:, 2] - c[2]) / half[2], .12, 1), np.clip(1.05 - .75 * np.clip((d['p'][:, 2] - .25) / .3, 0, 1), .25, 1))
    name = f'tree{kind}' + ('f' if far else ''); np.savez_compressed(OUT / f'{name}.npz', p=d['p'], n=d['n'], uv=d['uv'], part=d['part'], ao=ao, t=d['t']); print(name, len(d['p']), 'verts', len(d['t']), 'tris', d['p'].min(0).round(2), d['p'].max(0).round(2))
def frond_art():
    """two palm fronds, leaflet by leaflet, on the right half of the picture"""
    im = np.asarray(Image.open(OUT / 'leaves.png')).copy()[:, :1024]; out = np.zeros((1024, 2048, 4), np.uint8); out[:, :1024] = im; rg = np.random.default_rng(8)
    for q in range(2):
        col, al = np.zeros((1024, 512, 3), np.float32), np.zeros((1024, 512), np.float32); fx = lambda v: np.round(np.asarray(v) * 16).astype(np.int32); dry = q == 1
        for i in range(150):
            t = i / 149; y = 1000 - t * 960; L = 236 * np.clip(np.sin(np.pi * (.10 + .86 * t) ** .8), .12, 1) * rg.uniform(.86, 1.04)
            for sd in (-1, 1):
                if dry and rg.random() < .35: continue
                a = np.radians(rg.normal(38 + 22 * t, 4)); d = np.array([sd * np.cos(a), -np.sin(a)]); e = np.array([-d[1], d[0]]); p0 = np.array([256 + sd * 2, y + rg.normal(0, 2)]); k = np.linspace(0, 1, 9); bend = rg.normal(.05, .05) * L; mid = p0 + d * (k * L)[:, None] + np.array([0, 1.]) * (bend * k ** 2)[:, None]; w = 4.4 * np.sin(np.pi * (.12 + .88 * k)) ** .7 + .5; up, dn = mid + e * w[:, None], mid - e * w[:, None]
                h = rg.uniform(0, 1); base = np.array([74 + 34 * h, 96 + 26 * h, 46 + 16 * h]) * rg.uniform(.72, 1.12) if not dry else np.array([146 + 30 * h, 118 + 24 * h, 78 + 16 * h]) * rg.uniform(.55, 1.0)
                poly = np.concatenate([up, dn[::-1]]); cv2.fillPoly(al, [fx(poly)], 1., cv2.LINE_AA, 4); cv2.fillPoly(col, [fx(poly)], tuple(base), cv2.LINE_AA, 4); cv2.fillPoly(col, [fx(np.concatenate([mid, dn[::-1]]))], tuple(base * .72), cv2.LINE_AA, 4)
        r = np.array([[250.5, 1023], [254.5, 40], [257.5, 40], [261.5, 1023]]); cv2.fillPoly(al, [fx(r)], 1., cv2.LINE_AA, 4); cv2.fillPoly(col, [fx(r)], (128, 132, 74) if not dry else (132, 108, 72), cv2.LINE_AA, 4)
        m = cv2.GaussianBlur(al, (0, 0), 7)[..., None]; near = cv2.GaussianBlur(col * al[..., None], (0, 0), 7) / np.maximum(m, .02); col = np.where(al[..., None] > .5, col, np.where(m > .02, near, (80, 98, 48))); out[:, 1024 + 512 * q:1536 + 512 * q, :3] = np.clip(col, 0, 255); out[:, 1024 + 512 * q:1536 + 512 * q, 3] = al * 255
    Image.fromarray(out).save(OUT / 'leaves.png')
def palm(far):
    """a date palm in metres: trunk six metres to the crown, fronds of three and a half"""
    rg = np.random.default_rng(3); m = Mesh(); H = 6.; seg = 8 if far else 18; z = np.linspace(-.1, H, 5 if far else 40); a = np.linspace(0, 2 * np.pi, seg + 1); V, U = [], []
    for i, h in enumerate(z):
        r = .205 + .10 * np.exp(-max(h, 0) / .35) - .015 * h / H + (.05 * np.clip((h - 5.35) / .4, 0, 1)); r = r + (0 if far else .016 * (np.sin(a * 7 + i * np.pi) * .6 + (i % 2) * .8)); V.append(np.stack([r * np.cos(a), r * np.sin(a), np.full(seg + 1, h)], 1)); U.append(np.stack([a / 6.283 * 7, np.full(seg + 1, h * 7.)], 1))
    n = seg + 1; V = np.concatenate(V); U = np.concatenate(U); f = np.array([[i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j] for i in range(len(z) - 1) for j in range(seg)]); N = normals(V, f); m.add(V, N, f, U / 8, f, np.zeros((len(V), 1)), 19); V, N, U, F, A = [], [], [], [], []; count = 26 if far else 50
    for i in range(count + (4 if far else 12)):
        dry = i >= count; t = i / max(1, count - 1); az = i * 2.39996 + rg.normal(0, .12); up0 = np.radians(78 - 74 * t ** .85) if not dry else np.radians(rg.uniform(-62, -40)); L = rg.uniform(3.1, 3.7) * (.82 + .18 * np.sin(np.pi * min(1, t + .25))) if not dry else rg.uniform(1.7, 2.4); K = 4 if far else 8; k = np.linspace(0, 1, K + 1); sag = np.radians(62 if not dry else 26) * rg.uniform(.8, 1.15); ang = up0 - sag * k ** 1.25; st = L / K; x = np.r_[0, np.cumsum(np.cos((ang[1:] + ang[:-1]) / 2) * st)] + .14; h = np.r_[0, np.cumsum(np.sin((ang[1:] + ang[:-1]) / 2) * st)] + H - .02 - .35 * t; dr = np.array([np.cos(az), np.sin(az), 0]); sd = np.array([-np.sin(az), np.cos(az), 0]); wd = .52 * np.clip(np.sin(np.pi * (.12 + .82 * k)), .25, 1) + .10; fold = np.radians(34 if not dry else 60); tw = rg.normal(0, .25)
        for e in range(K + 1):
            c = dr * x[e] + np.array([0, 0, h[e]]); tn = dr * np.cos(ang[e]) + np.array([0, 0, np.sin(ang[e])]); nn = np.cross(tn, sd) * -1; nn = nn if nn[2] > 0 or abs(ang[e]) > 1.5 else -nn; s_ = sd * np.cos(tw * k[e]) + nn * np.sin(tw * k[e]); n_ = np.cross(s_, tn); n_ = n_ if n_ @ nn > 0 else -n_
            for q, v in ((-1, 0.), (0, .5), (1, 1.)): V.append(c + s_ * q * wd[e] * np.cos(fold) - n_ * abs(q) * wd[e] * np.sin(fold) * (.55 + .45 * k[e])); w = n_ * .8 + s_ * q * .55 + np.array([0, 0, .25]); N.append(w / np.linalg.norm(w)); U.append([.5 + (.25 if dry else 0) + .25 * v, 1 - .985 * k[e]]); A.append(np.clip((.34 if dry else .50) + .55 * k[e] - .18 * t, .15, 1))
        b = len(V) - 3 * (K + 1)
        for e in range(K):
            for q in (0, 1): F.append([b + e * 3 + q, b + e * 3 + q + 1, b + e * 3 + q + 4, b + e * 3 + q + 3])
    V, N, U, F = map(np.array, (V, N, U, F)); m.add(V, N, F, U, F, np.array(A)[:, None], LEAF); d = m.done(); lf = d['part'] == LEAF; ao = np.where(lf, 1., np.clip(1.05 - .6 * np.clip((d['p'][:, 2] - 4.9) / .8, 0, 1), .25, 1)); r_ = np.linalg.norm(d['p'] - [0, 0, H], axis=1); ao = np.where(lf, np.clip(.30 + .20 * r_ - .10 * (d['p'][:, 2] < H - .6), .2, 1), ao)
    name = 'palm' + ('f' if far else ''); np.savez_compressed(OUT / f'{name}.npz', p=d['p'], n=d['n'], uv=d['uv'], part=d['part'], ao=ao, t=d['t']); print(name, len(d['p']), 'verts', len(d['t']), 'tris', d['p'].min(0).round(2), d['p'].max(0).round(2))
if __name__ == '__main__':
    leaves(); frond_art()
    for k in range(3): build(k, False); build(k, True)
    palm(False); palm(True)
