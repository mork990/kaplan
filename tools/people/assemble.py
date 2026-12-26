"""Build every character variant: body + clothes + hair + kit, skinned, with levels of detail.

python tools/people/assemble.py  ->  work/people/<id>.npz  (raw, before simplification)
"""
import ctypes, sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
from body import *

WORK = Path(__file__).resolve().parents[2] / 'work'; OUT = WORK / 'people'; OUT.mkdir(parents=True, exist_ok=True)
LIB = ctypes.CDLL(str(WORK / 'rays.so'))
FP = ctypes.POINTER(ctypes.c_float)
SKIN, TOP, BOTTOM, HAIR, SHOE, KIT, EYE, CLOTH, CAP = range(9)
B = {b: i for i, b in enumerate(BONES)}


def fptr(a): return a.ctypes.data_as(FP)
def tris_of(v, f):
    t = np.concatenate([f[:, :3], f[f[:, 3] >= 0][:, [0, 2, 3]]]); return v[t].astype('<f4').reshape(-1, 9).copy()
def reach(v, f, p, d, far):
    t = tris_of(v, f); o = np.zeros(len(p), '<f4'); p = p.astype('<f4').copy(); d = d.astype('<f4').copy()
    LIB.reach(fptr(t), len(t), fptr(p), fptr(d), len(p), ctypes.c_float(far), fptr(o)); return o
def openness(t, p, d, far, rays=96):
    o = np.zeros(len(p), '<f4'); p = p.astype('<f4').copy(); d = d.astype('<f4').copy(); t = t.astype('<f4').copy()
    LIB.ambient(fptr(t), len(t), fptr(p), fptr(d), len(p), ctypes.c_float(far), rays, fptr(o)); return o
def normals(v, f):
    n = np.zeros_like(v)
    for a, b, c in ((0, 1, 2), (0, 2, 3)):
        m = f[:, c] >= 0; q = f[m]; k = np.cross(v[q[:, b]] - v[q[:, a]], v[q[:, c]] - v[q[:, a]])
        for i in {a, b, c}: np.add.at(n, q[:, i], k)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


class Mesh:
    """corner-indexed triangles with everything the game needs"""
    def __init__(s): s.p, s.n, s.uv, s.w, s.part, s.t, s.count = [], [], [], [], [], [], 0
    def add(s, v, n, f, uv, ft, w, part):
        """f: quads/tris into v; ft: same shape into uv"""
        c = np.stack([f, ft], -1).reshape(-1, 2); ok = c[:, 0] >= 0
        key, inv = np.unique(c[ok], axis=0, return_inverse=True); full = np.full(len(c), -1); full[ok] = inv.ravel(); q = full.reshape(-1, 4)
        t = np.concatenate([q[:, :3], q[q[:, 3] >= 0][:, [0, 2, 3]]])
        s.p.append(v[key[:, 0]]); s.n.append(n[key[:, 0]]); s.uv.append(uv[key[:, 1]]); s.w.append(w[key[:, 0]])
        s.part.append(np.full(len(key), part) if np.isscalar(part) else part[key[:, 0]]); s.t.append(t + s.count); s.count += len(key)
    def done(s):
        return dict(p=np.concatenate(s.p), n=np.concatenate(s.n), uv=np.concatenate(s.uv), w=np.concatenate(s.w), part=np.concatenate(s.part), t=np.concatenate(s.t))


# --- where each piece of the 2048 skin picture goes in our own square (all top-left origin, 0..1)
HEAD_SRC, HEAD_DST = (.635, .175, .365, .680), (0, 0, .536, 1)
NECK_SRC, NECK_DST = (.180, .015, .400, .235), (.54, 0, .46, .262)
HAND_SRC, HAND_DST = (.355, .795, .412, .198), (.54, .266, .46, .222)
EYE_DST = (.54, .50, .22, .22)
def move(uv, a, b): return np.stack([(uv[:, 0] - a[0]) / a[2] * b[2] + b[0], (uv[:, 1] - a[1]) / a[3] * b[3] + b[1]], 1)


def surf(v, f, seg=None):
    return v, f


def build(o):
    v = shape(o['sex'], o.get('old', 0), o.get('muscle', .5), o.get('weight', .5), o.get('height', .5), o.get('details', ()))
    jh, jt = joints(v); M = Mesh(); nb = normals(v, F[(F < 13380).all(1)]); dom = W0.argmax(1)
    P = proxy('clothes', o['garment']); gv = fit(P, v); gn = normals(gv, P['f']); gw = weights_of(P)
    S = proxy('clothes', o['shoes']); sv = fit(S, v)
    # soles touch the floor
    waist = jh[B['LowerBack'], 1] - .15 if 'elegant' not in o['garment'] else jh[B['LowerBack'], 1] - .3
    leg = np.isin(gw.argmax(1), [B[b] for b in BONES if 'Leg' in b or 'Foot' in b or 'Toe' in b or b.endswith('HipJoint') or b == 'Hips'])
    # split by texture island: an island is trousers when most of it moves with the legs and sits low
    lab = islands(P); part = np.full(len(gv), TOP)
    for k in np.unique(lab):
        m = lab == k
        if gv[m, 1].max() < waist + 1.0 and leg[m].mean() > .55: part[m] = BOTTOM
    guv = np.stack([P['uv'][:, 0], 1 - P['uv'][:, 1]], 1)
    # skin that the clothes hide is left out
    body = (F < 13380).all(1); hb = np.isin(dom, [B['Head'], B['Neck'], B['Neck1']]); hand = np.isin(dom, [B[b] for b in BONES if 'Hand' in b or 'Finger' in b or 'Thumb' in b])
    cover = reach(gv, P['f'], v[:13380] - nb[:13380] * .05, nb[:13380], 1.2) < 1.15; cover = np.concatenate([cover, np.ones(len(v) - 13380, bool)])
    low = v[:, 1] < jh[B['LeftFoot'], 1] + 1.2
    q = F[body]; qt = FT[body]; uv0 = np.stack([VT[:, 0], 1 - VT[:, 1]], 1)
    cu = np.array([uv0[t[t >= 0]].mean(0) for t in qt])
    def inside(r): return (cu[:, 0] > r[0]) & (cu[:, 0] < r[0] + r[2]) & (cu[:, 1] > r[1]) & (cu[:, 1] < r[1] + r[3])
    face = inside(HEAD_SRC) & ~((cu[:, 0] > .74) & (cu[:, 1] > .855))
    vis = ~cover[np.where(q < 0, q[:, :1], q)].all(1) & ~low[q].any(1)
    neck = inside(NECK_SRC) & vis; hnd = inside(HAND_SRC) & (vis | hand[q[:, 0]])
    vs = v.copy(); shrink = ~(hb | hand); vs[shrink] -= nb_full(nb, v)[shrink] * .04
    for m, a, b in ((face, HEAD_SRC, HEAD_DST), (neck, NECK_SRC, NECK_DST), (hnd, HAND_SRC, HAND_DST)):
        M.add(vs, nb_full(nb, v), q[m], move(uv0, a, b), qt[m], W0, SKIN)
    E = proxy('eyes', 'Low-Poly') if (PX / 'eyes/Low-Poly/Low-Poly.json').exists() else proxy('eyes', 'HighPolyEyes')
    ev = fit(E, v); euv = np.stack([E['uv'][:, 0], 1 - E['uv'][:, 1]], 1); eb = (0, 0, 1, 1)
    es = np.where(ev[:, 0] > 0, 1, -1); ec = np.array([ev[es == s].min(0) + ev[es == s].max(0) for s in (1, -1)]) / 2; ed = ev - ec[(es < 0).astype(int)]; ed /= np.linalg.norm(ed, axis=1, keepdims=True)
    ang = np.arccos(np.clip(ed[:, 2] * .999 + es * ed[:, 0] * .03, -1, 1)) / np.pi; dn = np.maximum(np.hypot(ed[:, 0], ed[:, 1]), 1e-6)   # polar map around the pupil, drawn by the game
    M.add(ev, ed, E['f'], np.stack([.5 + .5 * ang * ed[:, 0] / dn, .5 + .5 * ang * ed[:, 1] / dn], 1), E['f'], weights_of(E), EYE)
    M.add(gv, gn, P['f'], guv, P['ft'], gw, part)
    M.add(sv, normals(sv, S['f']), S['f'], np.stack([S['uv'][:, 0], 1 - S['uv'][:, 1]], 1), S['ft'], weights_of(S), SHOE)
    hc = jh[B['Head']]; crown = v[:13380][dom[:13380] == B['Head'], 1].max(); eye = cube(v, 'joint-l-eye'); hw = np.zeros((1, len(BONES))); hw[0, B['Head']] = 1
    hf = q[face]; ht = qt[face]; hv = v; zc = eye[2] - 1.05
    if o.get('hair') and not (o.get('cap') and o['sex'] == 'male'):
        H = proxy('hair', o['hair']); a = fit(H, v)
        if o.get('cap'): H['f'], H['ft'] = [x[(a[np.where(H['f'] < 0, H['f'][:, :1], H['f'])][:, :, 1] < eye[1] + .25).any(1)] for x in (H['f'], H['ft'])]
        M.add(a, normals(a, H['f']), H['f'], np.stack([H['uv'][:, 0], 1 - H['uv'][:, 1]], 1), H['ft'], weights_of(H), HAIR)
    def shell(limit, lift, part, scale=2.2, smooth=0):
        """a cap that follows the skull; limit(p) > 0 is covered"""
        lv = limit(hv); keep = lv > 0; m = keep[np.where(hf < 0, hf[:, :1], hf)]; m = m.any(1) if part == CAP else m.all(1); a = hv + nb_full(nb, v) * lift
        if smooth: a = relax(a, hf[m], smooth)
        uv = np.stack([a[:, 0] / scale + .5, a[:, 2] / scale + .5], 1); f = np.where(hf[m] < 0, -1, hf[m])
        if part == CAP: uv = np.stack([np.clip(.5 + lv * .5, 0, 1), uv[:, 0]], 1)            # distance to the hairline
        M.add(a, normals(a, f), f, uv, f, np.repeat(hw, len(a), 0), part); return a, f
    if o.get('cap_hair', True) and o.get('hair'):
        front = eye[1] + .62 + o.get('hairline', 0)
        def line(p):
            t = np.clip((p[:, 2] - zc) / 1.0, -1, 1); side = np.clip(1 - np.abs(p[:, 0]) / .80, 0, 1)
            y = np.where(t > .25, front - .12 * (1 - side), np.where(t > -.15, eye[1] + .15, eye[1] - .75)); return p[:, 1] - y
        shell(line, .035, CAP)
    if o.get('kippah'):
        # a shallow dome laid on the hair, tilted to the back of the head
        t3 = np.concatenate([tris_of(v, np.where(hf < 0, -1, hf)).reshape(-1, 9), M.p[-1][M.t[-1] - (M.count - len(M.p[-1]))].reshape(-1, 9).astype('f4')]); up = np.array([0, .955, -.297]); e1 = np.array([1., 0, 0]); e2 = np.cross(up, e1); c = np.array([0, crown - .95, zc - .06]); R_, k = 9, 24
        rows = []
        for i in range(R_ + 1):
            th = i / R_ * .92; ph = np.arange(k) / k * 2 * np.pi; d = np.cos(th) * up + np.sin(th) * (np.cos(ph)[:, None] * e1 + np.sin(ph)[:, None] * e2); far = 2.2; o_ = np.zeros(k, '<f4'); p_ = (c + d * far).astype('<f4').copy(); q_ = (-d).astype('<f4').copy(); tt = t3.astype('<f4').copy(); LIB.reach(fptr(tt), len(tt), fptr(p_), fptr(q_), k, ctypes.c_float(far), fptr(o_)); rows.append(far - o_)
        r_ = np.array(rows); r_[0] = r_[0].mean()
        for _ in range(4): r_ = .5 * r_ + .25 * (np.roll(r_, 1, 1) + np.roll(r_, -1, 1)); r_[1:-1] = .5 * r_[1:-1] + .25 * (r_[:-2] + r_[2:])
        r_ = np.maximum(r_, r_.mean() * .97) + .05; V_ = []
        for i in range(R_ + 1):
            th = i / R_ * .92; ph = np.arange(k) / k * 2 * np.pi; d = np.cos(th) * up + np.sin(th) * (np.cos(ph)[:, None] * e1 + np.sin(ph)[:, None] * e2); V_.append(c + d * r_[i][:, None])
        V_.append(V_[-1] - (V_[-1] - c) * .07); V_ = np.concatenate(V_); f_ = np.array([[i * k + j, (i + 1) * k + j, (i + 1) * k + (j + 1) % k, i * k + (j + 1) % k] for i in range(R_ + 1) for j in range(k)]); n_ = normals(V_, f_)
        if (n_[:k * 4] @ up).mean() < 0: f_ = f_[:, ::-1]; n_ = -n_
        M.add(V_, n_, f_, np.stack([V_[:, 0] / 1.8 + .5, V_[:, 2] / 1.8 + .5], 1), f_, np.repeat(hw, len(V_), 0), CLOTH)
    if o.get('scarf'):
        def wrap(p):
            t = np.clip((p[:, 2] - zc) / 1.0, -1, 1); return p[:, 1] - np.interp(t, [-1, -.35, .02, .22, .45, 1], [eye[1] - .95, eye[1] - .80, eye[1] - .42, eye[1] + .16, eye[1] + .50, eye[1] + .56])
        shell(wrap, .17, CLOTH, 2.2, 6)
    if o.get('cap'):
        def band(p): return p[:, 1] - (eye[1] + .43 + .10 * np.clip((zc - p[:, 2]), -1, 1))
        a, f = shell(band, .13, KIT, 60., 5)
        k = 21; an = np.linspace(-1.05, 1.05, k); used = np.unique(f[f >= 0]); rim = a[used]
        ri = []
        for x in an:
            d = np.array([np.sin(x), np.cos(x)]); s = (rim[:, [0, 2]] - [0, zc]) @ d; near = rim[:, 1] < rim[:, 1].min() + .5; s = np.where(near, s, -9); ri.append(rim[s.argmax()])
        ri = np.array(ri); ri[:, 1] = ri[:, 1].min() + .10 + .05 * np.abs(an); depth = .78 * np.cos(an * .86) ** .7
        outr = ri + np.stack([np.sin(an) * depth * .45, -.20 * depth - .10 * np.abs(an), np.cos(an * .55) * depth], 1); up = ri + [0, .03, 0]
        rows = [ri, (ri + outr) / 2 + [0, .05, 0], outr, outr - [0, .035, 0], (ri + outr) / 2 + [0, .01, 0], ri - [0, .05, 0]]
        vv = np.concatenate(rows); ff = np.array([[r * k + i, r * k + i + 1, (r + 1) * k + i + 1, (r + 1) * k + i] for r in range(5) for i in range(k - 1)])[:, ::-1]
        uu = np.full((len(vv), 2), .02); M.add(vv, normals(vv, ff), ff, uu, ff, np.repeat(hw, len(vv), 0), KIT)
    if o.get('vest'): vest(M, gv, gn, gw, P, part, jh)
    m = M.done()
    t3 = m['p'][m['t']].reshape(-1, 9); hide = m['part'][m['t'][:, 0]] == HAIR
    ao = openness(t3[~hide], m['p'], m['n'], 2.6)
    floor = m['p'][:, 1].min(); m['ao'] = np.clip(ao * 1.25, 0, 1); m['joints'] = jh; m['tails'] = jt; m['floor'] = floor
    return m, v


_nb = {}
def nb_full(nb, v):
    if len(nb) == len(v): return nb
    return np.concatenate([nb, np.zeros((len(v) - len(nb), 3))])


def relax(v, f, n):
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[f[:, 3] >= 0][:, [2, 3]], f[f[:, 3] >= 0][:, [3, 0]]]); v = v.copy(); e = np.concatenate([e, e[:, ::-1]])
    lift = v.copy(); key, cnt = np.unique(np.sort(e[:len(e) // 2], 1), axis=0, return_counts=True); rim = np.unique(key[cnt == 1])
    for _ in range(n):
        s = np.zeros_like(v); c = np.zeros(len(v)); np.add.at(s, e[:, 0], v[e[:, 1]]); np.add.at(c, e[:, 0], 1); m = c > 0; m[rim] = False; v[m] = .45 * v[m] + .55 * s[m] / c[m, None]
    u = np.unique(f[f >= 0]); d = np.linalg.norm(lift[u] - v[u], axis=1).mean(); c = lift[u].mean(0); q = v[u] - c; v[u] = c + q * (1 + d / np.linalg.norm(q, axis=1, keepdims=True)); return v


def islands(p):
    """label every vertex by connected cloth piece in the texture"""
    n = len(p['uv']); par = np.arange(n)
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for t in p['ft']:
        r = find(t[0])
        for b in t[1:]:
            if b >= 0: par[find(b)] = r
    lab = np.zeros(len(p['ref']), int)
    for q, t in zip(p['f'], p['ft']):
        for a, b in zip(q, t):
            if a >= 0: lab[a] = find(b)
    return lab


def vest(M, gv, gn, gw, P, part, jh):
    s = P['f']; dom = gw.argmax(1); torso = np.isin(dom, [B[b] for b in ('LowerBack', 'Spine', 'Spine1', 'LeftShoulder', 'RightShoulder', 'Hips')]) & (part == TOP)
    yb, yt = jh[B['LowerBack'], 1] + .1, jh[B['Neck'], 1] - .25; r = np.abs(gv[:, 0]); arm = jh[B['LeftArm'], 0]
    ok = torso & (gv[:, 1] > yb) & (gv[:, 1] < yt) & (r < arm * np.where(gv[:, 1] > jh[B['LeftArm'], 1] - 1.2, .86, 1.2))
    f = s[ok[np.where(s < 0, s[:, :1], s)].all(1)]
    a = relax(gv + gn * .26, f, 4); n = normals(a, f); x0, x1 = -arm * 1.15, arm * 1.15
    front = n[:, 2] > 0; u = (a[:, 0] - x0) / (x1 - x0); vv = 1 - (a[:, 1] - yb) / (yt - yb); uv = np.stack([np.where(front, .04 + .44 * np.clip(u, 0, 1), .96 - .44 * np.clip(u, 0, 1)), .30 + .66 * np.clip(vv, 0, 1)], 1)
    # one side per face, so the picture never wraps across the seam
    cz = np.array([n[t[t >= 0], 2].mean() for t in f]); uvF = np.stack([.04 + .44 * np.clip(u, 0, 1), .30 + .66 * np.clip(vv, 0, 1)], 1); uvB = np.stack([.96 - .44 * np.clip(u, 0, 1), uvF[:, 1]], 1)
    for m, w in ((cz > 0, uvF), (cz <= 0, uvB)): M.add(a, n, f[m], w, f[m], gw, KIT)
    # turned edge gives the vest its thickness
    from collections import Counter
    c = Counter(); d = {}
    for t in f:
        t = t[t >= 0]
        for i in range(len(t)):
            e = (t[i], t[(i + 1) % len(t)]); k = tuple(sorted(e)); c[k] += 1; d[k] = e
    e = np.array([d[k] for k in c if c[k] == 1]); inner = gv + gn * .05; off = len(a); vv2 = np.concatenate([a, inner]); q = np.stack([e[:, 1], e[:, 0], e[:, 0] + off, e[:, 1] + off], 1)
    M.add(vv2, normals(vv2, q), q, np.full((len(vv2), 2), .02), q, np.concatenate([gw, gw]), KIT)
    def box(c, h, w, uvr, ang=0.):
        """a pouch with bevelled front"""
        x, y, z = h; V = []; Fq = []; UV = []
        prof = [(1, 0), (1, .75), (.9, 1)]
        for sx, sz in prof:
            for a_, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1)): V.append([a_ * x * sx, b_ * y * sx, z * sz]); UV.append([uvr[0] + (a_ * .5 * sx + .5) * uvr[2], uvr[1] + (.5 - b_ * .5 * sx) * uvr[3]])
        for r_ in range(2):
            for i in range(4): j = (i + 1) % 4; Fq.append([r_ * 4 + i, r_ * 4 + j, r_ * 4 + 4 + j, r_ * 4 + 4 + i])
        Fq.append([8, 9, 10, 11]); V = np.array(V, float); ca, sa = np.cos(ang), np.sin(ang); V = np.stack([V[:, 0] * ca + V[:, 2] * sa, V[:, 1], -V[:, 0] * sa + V[:, 2] * ca], 1) + c; Fq = np.array(Fq)
        Vf = V[Fq].reshape(-1, 3); Uf = np.array(UV)[Fq].reshape(-1, 2); Ff = np.arange(len(Vf)).reshape(-1, 4); M.add(Vf, normals(Vf, Ff), Ff, Uf, Ff, np.repeat(w[None], len(Vf), 0), KIT)
    def on(x, y, front=True):
        t = (1 if front else -1) * a[:, 2] - 3 * np.hypot(a[:, 0] - x, a[:, 1] - y); t[np.setdiff1d(np.arange(len(a)), np.unique(f[f >= 0]))] = -99; i = t.argmax(); return a[i], gw[i], np.arctan2(n[i, 0], n[i, 2])
    H = yt - yb
    for x, y, h, r in ((-.85, .26, (.33, .46, .27), (.02, .02, .12, .2)), (0., .22, (.33, .46, .25), (.02, .02, .12, .2)), (.85, .26, (.33, .46, .27), (.02, .02, .12, .2)), (.95, .66, (.21, .42, .24), (.16, .02, .1, .2))):
        c_, w_, an = on(x, yb + y * H); box(c_ - np.array([np.sin(an), 0, np.cos(an)]) * .06, h, w_, r, an)


VARIANTS = dict(
    m1=dict(sex='male', old=.10, muscle=.62, weight=.46, height=.44, garment='male_casualsuit05', shoes='shoes02', hair='short02', skin='young_caucasian_male', eye='brown', beard=.45),
    m2=dict(sex='male', old=.45, muscle=.55, weight=.74, height=.50, garment='male_casualsuit01', shoes='shoes01', hair='short04', skin='middleage_caucasian_male', eye='darkbrown', beard=1., kippah=1, details=(('nose/nose-hump-incr', .35),)),
    m3=dict(sex='male', old=.0, muscle=.46, weight=.36, height=.47, garment='male_casualsuit02', shoes='shoes06', hair='short01', skin='young_caucasian_male2', eye='brownlight', beard=.25),
    m4=dict(sex='male', old=.80, muscle=.45, weight=.62, height=.44, garment='male_elegantsuit01', shoes='shoes03', hair='short04', skin='old_caucasian_male', eye='grey', beard=.9, grey=1, kippah=1),
    f1=dict(sex='female', old=.05, muscle=.50, weight=.44, height=.52, garment='male_casualsuit02', shoes='shoes05', hair='long01', skin='young_caucasian_female', eye='brown'),
    f2=dict(sex='female', old=.35, muscle=.48, weight=.55, height=.50, garment='male_casualsuit05', shoes='shoes04', hair='ponytail01', skin='middleage_caucasian_female', eye='green'),
    f3=dict(sex='female', old=.55, muscle=.42, weight=.70, height=.42, garment='male_casualsuit01', shoes='shoes04', hair=None, scarf=1, skin='middleage_caucasian_female', eye='darkbrown'),
    p1=dict(sex='male', old=.15, muscle=.70, weight=.52, height=.47, garment='male_casualsuit01', shoes='shoes03', hair='short02', skin='young_caucasian_male', eye='brown', beard=.35, cap=1, vest=1),
    p2=dict(sex='female', old=.10, muscle=.58, weight=.48, height=.56, garment='male_casualsuit01', shoes='shoes03', hair='ponytail01', skin='young_caucasian_female2', eye='brown', cap=1, vest=1),
)

if __name__ == '__main__':
    for k, o in VARIANTS.items():
        m, v = build(o); np.savez(OUT / (k + '.npz'), **m); np.save(OUT / (k + '_body.npy'), v)
        print(k, len(m['p']), 'verts', len(m['t']), 'tris', {n: int((m['part'][m['t'][:, 0]] == i).sum()) for i, n in enumerate('skin top bottom hair shoe kit eye cloth cap'.split())}, 'height %.2f' % ((m['p'][:, 1].max() - m['floor']) / 10))
