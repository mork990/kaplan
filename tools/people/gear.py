"""What the player holds: a rugged tablet and both hands, posed once and baked.

python tools/people/gear.py  ->  assets/gear/{gear.gz,gear.json,hands.webp}
Metres, tablet space: x right, y up along the screen, z out of the screen.
"""
import gzip, json, sys
from pathlib import Path
import numpy as np
from scipy.optimize import minimize
from scipy.spatial.transform import Rotation as Rot
sys.path.insert(0, str(Path(__file__).parent))
from assemble import *
from PIL import Image
DST = Path(__file__).resolve().parents[2] / 'assets/gear'; DST.mkdir(parents=True, exist_ok=True)
A, H, T = .1420, .0960, .0095                      # half width, half height, half thickness of the tablet
SW, SH = .1085, .0678                              # half of the lit screen, 16:10
RUBBER, PLASTIC, GLASS, METAL, HAND, SLEEVE, LED, LABEL, WATCH, STRAP, LCD, MESH, KEY = range(13)

rig = json.load(open(MP / 'rigs/standard/rig.default.json')); wei = json.load(open(MP / 'rigs/standard/weights.default.json')); rig = rig.get('bones', rig); wei = wei.get('weights', wei)
v = shape('male', .3, .62, .52, .5); fingers = [f'finger{i}-{j}.L' for i in range(1, 6) for j in (1, 2, 3)]
names = ['lowerarm01.L', 'lowerarm02.L', 'wrist.L'] + [f'metacarpal{i}.L' for i in range(1, 5)] + fingers
J = {n: end(v, rig[n]['head']) / 10 for n in names}; E = {n: end(v, rig[n]['tail']) / 10 for n in names}; v = v / 10
W = np.zeros((len(v), len(names)))
for k, n in enumerate(names):
    a = np.array(wei[n]); W[a[:, 0].astype(int), k] = a[:, 1]
tot = W.sum(1); keep = tot > .5; body = (F < 13380).all(1) & keep[np.where(F < 0, F[:, :1], F)].all(1); Fh, FTh = F[body], FT[body]; used = np.unique(Fh[Fh >= 0]); W = W / np.maximum(tot[:, None], 1e-6)
W[:, 2:7] = 0 + W[:, 2:7]; hand = W[:, 2:].sum(1)[used] > .4
par = {'wrist.L': None}
for n in names[3:7]: par[n] = 'wrist.L'
for i in range(1, 6):
    par[f'finger{i}-1.L'] = 'wrist.L'; par[f'finger{i}-2.L'] = f'finger{i}-1.L'; par[f'finger{i}-3.L'] = f'finger{i}-2.L'
wr = J['wrist.L']; f = (J['finger3-1.L'] - wr); f /= np.linalg.norm(f); th = J['finger1-3.L'] - wr; side_ = J['finger2-1.L'] - J['finger5-1.L']; side_ -= f * (side_ @ f); side_ /= np.linalg.norm(side_); n0 = np.cross(f, side_)
# palm normal: the way the fingers curl
curl_ = np.mean([(E[f'finger{i}-3.L'] - J[f'finger{i}-1.L']) for i in (2, 3, 4)], 0); n0 *= np.sign(n0 @ (curl_ - f * (curl_ @ f)))
frame0 = np.stack([f, side_, n0], 1)
goalF = np.array([.60, .79, -.10]); goalF /= np.linalg.norm(goalF); goalN = np.array([.10, 0, 1.]); goalN -= goalF * (goalN @ goalF); goalN /= np.linalg.norm(goalN); goalS = np.cross(goalN, goalF)
if np.linalg.det(np.stack([f, side_, n0], 1)) < 0: goalS = -goalS
R0 = np.stack([goalF, goalS, goalN], 1) @ frame0.T
flexax = -np.cross(f, n0)                          # turning about this axis closes a finger towards the palm
print('hand frame', np.linalg.det(frame0).round(2), np.linalg.det(R0).round(2), 'thumb side', (R0 @ side_).round(2))
wverts = v[used]; Wu = W[used]; idx = {n: k for k, n in enumerate(names)}

def pose(q, R0=R0):
    """q: wrist xyz, wrist turn(3), thumb 3x3, four fingers x (flex1, flex2, flex3, spread)"""
    Rw = Rot.from_rotvec(q[3:6]).as_matrix() @ R0; o = q[:3]; G = {'wrist.L': (Rw, o)}
    def loc(n): 
        i, j = int(n[6]), int(n[8])
        if i == 1: return Rot.from_rotvec(q[6 + (j - 1) * 3:9 + (j - 1) * 3]).as_matrix()
        b = 15 + (i - 2) * 4; r = Rot.from_rotvec(-flexax * q[b + j - 1]).as_matrix()
        return r @ Rot.from_rotvec(n0 * q[b + 3]).as_matrix() if j == 1 else r
    M = np.zeros((len(names), 3, 4))
    for n in names[2:]:
        if n == 'wrist.L': R, p = Rw, o
        elif 'meta' in n: R = Rw; p = o + Rw @ (J[n] - wr)
        else: Rp, pp = G[par[n]]; jp = J[par[n]]; p = pp + Rp @ (J[n] - jp); R = Rp @ loc(n)
        G[n] = (R, p); M[idx[n]] = np.c_[R, p - R @ J[n]]
    return M, G

def skin(M, X, W): return np.einsum('ik,kab,ib->ia', W, M, np.c_[X, np.ones(len(X))])
hv = used[hand]; Xh, Wh = v[hv], W[hv][:, 2:] / W[hv][:, 2:].sum(1, keepdims=True)
near = np.random.default_rng(1).permutation(len(hv))[:1100]
def box(p):
    d = np.abs(p) - [A, H, T]; o = np.linalg.norm(np.maximum(d, 0), axis=1); return o + np.minimum(d.max(1), 0)
tipsv = {i: E[f'finger{i}-3.L'] for i in range(1, 6)}
q0 = np.zeros(31); q0[:3] = [-A - .022, -.088, -.018]
for i in range(4): q0[15 + i * 4:18 + i * 4] = [.10, .22, .16]
def cost(q):
    M, G = pose(q); p = skin(M[2:], Xh[near], Wh[near]); s = box(p); c = 900 * np.sum(np.minimum(s - .0004, 0) ** 2) * 60
    for i in range(1, 6):
        R, o = G[f'finger{i}-3.L']; t = o + R @ (tipsv[i] - J[f'finger{i}-3.L'])
        if i == 1: goal = np.array([-A + .0135, .006, T + .0085]); c += 260 * np.sum((t - goal) ** 2) * 30
        else: c += 120 * (t[2] + T + .0085) ** 2 * 30 + 25 * max(0, .012 - (t[0] + A)) ** 2 * 30
    c += .10 * np.sum(q[3:6] ** 2) * 3 + .02 * np.sum(q[6:15] ** 2) + .015 * np.sum((q[15:] - q0[15:]) ** 2) + 30 * np.sum((q[:3] - q0[:3]) ** 2)
    b = q[15:31].reshape(4, 4); c += 3 * np.sum(np.minimum(b[:, :3], 0) ** 2) + .4 * np.sum(b[:, 3] ** 2) + .02 * np.sum(np.diff(b[:, 0]) ** 2); return c
grip = Path(__file__).with_name('grip.json')           # the solved grip; delete the file to solve it again
if grip.exists(): q = np.array(json.loads(grip.read_text()))
else: q = minimize(cost, q0, method='L-BFGS-B', options=dict(maxiter=260, maxfun=20000)).x; grip.write_text(json.dumps(q.round(6).tolist()))
M, G = pose(q); print('grip cost', cost(q0).round(3), '->', cost(q).round(4), 'deepest', box(skin(M[2:], Xh, Wh)).min().round(4))
# forearm: comes up from below, bent gently at the wrist
o = G['wrist.L'][1]; arm = J['lowerarm01.L'] - wr; L = np.linalg.norm(arm); arm /= L; want = np.array([-.30, -.86, .42]); want /= np.linalg.norm(want); Ra0 = G['wrist.L'][0]; cur = Ra0 @ arm; ax = np.cross(cur, want); an = np.arctan2(np.linalg.norm(ax), cur @ want); print('wrist bend %.0f deg' % np.degrees(an)); ax /= np.linalg.norm(ax)
for n, k in (('lowerarm02.L', .85), ('lowerarm01.L', 1.)):
    R = Rot.from_rotvec(ax * an * k).as_matrix() @ Ra0; M[idx[n]] = np.c_[R, o - R @ wr]
P = skin(M, v, W); mesh = Mesh(); ones = lambda n: np.zeros((n, 1))
fc = np.where(Fh < 0, -1, Fh); nb = normals(P, fc); along = (P[used] - o) @ want
uv0 = np.stack([VT[:, 0], 1 - VT[:, 1]], 1); uv = np.clip((uv0 - [HAND_SRC[0], HAND_SRC[1]]) / [HAND_SRC[2], HAND_SRC[3]], .002, .998)
s = (P - o) @ want; vis = (s[np.where(fc < 0, fc[:, :1], fc)] < .075).all(1)

def smooth(P, F_, U, FT_):
    """one Catmull-Clark step; pictures stay put, so the texture is split evenly"""
    faces = [[i for i in f_ if i >= 0] for f_ in F_]; tex = [list(t_[:len(f_)]) for f_, t_ in zip(faces, FT_)]; n, nu = len(P), len(U); fp = np.array([P[f_].mean(0) for f_ in faces]); fu = np.array([U[t_].mean(0) for t_ in tex])
    ed, ef, eu = {}, [], {}
    for k, f_ in enumerate(faces):
        for a, b in zip(f_, f_[1:] + f_[:1]):
            e = (min(a, b), max(a, b))
            if e not in ed: ed[e] = len(ef); ef.append([])
            ef[ed[e]].append(k)
        for a, b in zip(tex[k], tex[k][1:] + tex[k][:1]): eu.setdefault((min(a, b), max(a, b)), len(eu))
    ep = np.array([(P[a] + P[b]) / 2 if len(ef[i]) < 2 else (P[a] + P[b] + fp[ef[i]].sum(0)) / (2 + len(ef[i])) for (a, b), i in ed.items()]); eup = np.array([(U[a] + U[b]) / 2 for a, b in eu])
    vf, ve, rim = [[] for _ in range(n)], [[] for _ in range(n)], [[] for _ in range(n)]
    for k, f_ in enumerate(faces):
        for a in f_: vf[a].append(k)
    for (a, b), i in ed.items():
        for q_ in (a, b): ve[q_].append((P[a] + P[b]) / 2); len(ef[i]) < 2 and rim[q_].append((P[a] + P[b]) / 2)
    Q_ = P.copy()
    for i in range(n):
        if rim[i]: Q_[i] = P[i] * .5 + np.mean(rim[i], 0) * .5
        elif vf[i]: m = len(vf[i]); Q_[i] = (fp[vf[i]].mean(0) + 2 * np.mean(ve[i], 0) + (m - 3) * P[i]) / m
    oute, outf, outt = n, [], []
    for k, (f_, t_) in enumerate(zip(faces, tex)):
        m = len(f_)
        for j in range(m):
            a, b, c = f_[j], f_[(j + 1) % m], f_[j - 1]; ta, tb, tc = t_[j], t_[(j + 1) % m], t_[j - 1]
            outf.append([a, n + ed[(min(a, b), max(a, b))], n + len(ep) + k, n + ed[(min(a, c), max(a, c))]]); outt.append([ta, nu + eu[(min(ta, tb), max(ta, tb))], nu + len(eup) + k, nu + eu[(min(ta, tc), max(ta, tc))]])
    return np.concatenate([Q_, ep, fp]), np.array(outf), np.concatenate([U, eup, fu]), np.array(outt)
Ph, Fs, Us, FTs = P, fc[vis], uv, FTh[vis]
for _ in range(2 if '--fine' in sys.argv else 1): Ph, Fs, Us, FTs = smooth(Ph, Fs, Us, FTs)
mesh.add(Ph, normals(Ph, Fs), Fs, Us, FTs, ones(len(Ph)), HAND)

def tube(axis0, axis1, r0, r1, mat, rows, seg=40, wave=0., seed=0, uvs=6., squash=1., up=None):
    d = axis1 - axis0; l = np.linalg.norm(d); d = d / l; e1 = np.cross(d, up if up is not None else [0, 0, 1.]); e1 /= np.linalg.norm(e1); e2 = np.cross(d, e1); rg = np.random.default_rng(seed); ph = rg.random((7, 3)) * 6.28; V, U = [], []
    for t, rr in rows:
        a = np.linspace(0, 2 * np.pi, seg + 1); r = (r0 + (r1 - r0) * np.clip(t, 0, 1)) * rr; w = sum(np.sin(a * (k + 1) + ph[k, 0]) * np.sin(t * l * 95 * (1 + .35 * k) + ph[k, 1] + 1.6 * np.sin(a + ph[k, 2])) / (k + 1.3) for k in range(5)) * wave * min(1, max(0, t * 9 + .12))
        V.append(axis0 + d * t * l + ((r + w) * np.cos(a))[:, None] * e1 + ((r + w) * squash * np.sin(a))[:, None] * e2); U.append(np.stack([a / 6.283 * uvs, np.full(seg + 1, t * l * 18)], 1))
    n = seg + 1; V = np.concatenate(V); U = np.concatenate(U); f_ = np.array([[i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j] for i in range(len(rows) - 1) for j in range(seg)]); N = normals(V, f_); c = axis0 + ((V - axis0) @ d)[:, None] * d
    if ((V - c) * N).sum() < 0: f_ = f_[:, ::-1]; N = -N
    N[::n] = N[n - 1::n] = (lambda q_: q_ / np.linalg.norm(q_, axis=1, keepdims=True))(N[::n] + N[n - 1::n]); mesh.add(V, N, f_, U, f_, ones(len(V)), mat)
wristR = np.linalg.norm((P[used] - o) - ((P[used] - o) @ want)[:, None] * want, axis=1); ring = np.abs(along - .055) < .012; rad = np.percentile(wristR[ring], 96); print('wrist radius', rad.round(4))
rows = [(-.012, .80), (-.012, .97), (-.006, 1.02), (0, 1.03), (.05, 1.02), (.10, 1.0), (.115, .955), (.125, 1.01)] + [(t, 1.) for t in np.linspace(.14, 1, 60)]
tube(o + want * .046, o + want * .30, rad * 1.13, rad * 1.75, SLEEVE, rows, 56, .0030, 4)
hands = mesh.done(); mesh = Mesh()
# watch worn on the inside of the wrist, where it can be read while holding something
w0 = o + want * .030; tube(w0 - want * .010, w0 + want * .010, rad * 1.0, rad * 1.0, STRAP, [(0, .96), (0, 1.03), (.12, 1.06), (.88, 1.06), (1, 1.03), (1, .96)], 40)
zf = goalN - want * (goalN @ want); zf /= np.linalg.norm(zf); xf = np.cross(want, zf); wc = w0 + zf * (rad * 1.05)

def plate(c, ex, ey, ez, w, h, r, prof, mat, uvbox=None, seg=6, cap=True, capmat=None):
    """rounded block built from rings; prof: (inset, z)"""
    V = []
    for ins, z_ in prof:
        rr = max(r - ins, .0002); W_, H_ = w - ins, h - ins; pts = []
        for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
            for k in range(seg + 1): a = np.radians(a0 + 90 * k / seg); pts.append([cx * (W_ - rr) + rr * np.cos(a), cy * (H_ - rr) + rr * np.sin(a), z_])
        V.append(np.array(pts))
    n = len(V[0]); V = np.concatenate(V); f_ = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(len(prof) - 1) for j in range(n)]; world = c + V[:, :1] * ex + V[:, 1:2] * ey + V[:, 2:] * ez; f_ = np.array(f_); N = normals(world, f_); mid = c + ez * np.mean([p[1] for p in prof])
    if ((world - mid) * N).sum() < 0: f_ = f_[:, ::-1]; N = -N
    U = np.stack([V[:, 0] / w * .5 + .5, .5 - V[:, 1] / h * .5], 1); mesh.add(world, N, f_, U, f_, ones(len(world)), mat)
    if cap:
        top = world[-n:]; c_ = top.mean(0); VV = np.concatenate([top, c_[None]]); UU = np.concatenate([U[-n:], [[.5, .5]]]); s_ = 1 if prof[-1][1] >= prof[0][1] else -1; ff = np.array([[j, (j + 1) % n, n, -1] for j in range(n)]); NN = np.repeat((ez * s_)[None], n + 1, 0)
        if np.cross(VV[ff[0, 1]] - VV[ff[0, 0]], VV[n] - VV[ff[0, 0]]) @ (ez * s_) < 0: ff = ff[:, [1, 0, 2, 3]]
        mesh.add(VV, NN, ff, UU, ff, ones(n + 1), capmat if capmat is not None else mat)
X, Y, Z = np.eye(3); O = np.zeros(3)
plate(wc, -xf, -want, zf, .0185, .0175, .006, [(0, -.004), (-.0006, 0), (0, .006), (.0012, .0075), (.0022, .0075)], RUBBER, cap=True, capmat=WATCH)
watch = mesh.done(); mesh = Mesh()
# --- the tablet: back shell, rubber bumper, raised rim, black glass
plate(O, X, Y, Z, A - .004, H - .004, .013, [(0, -.004), (0, -.0075), (.0012, -.0092), (.003, -.0098)], PLASTIC)
plate(O, X, Y, Z, A, H, .0165, [(.0045, -.0070), (.0012, -.0072), (0, -.0058), (0, .0060), (.0008, .0086), (.0022, .0097), (.0046, .0098), (.0058, .0092), (.0064, .0082)], RUBBER, cap=False)
plate(O, X, Y, Z, A - .0060, H - .0060, .0105, [(0, .0060), (0, .0084)], GLASS)
for sx in (-1, 1):                                  # thicker corners take the falls
    for sy in (-1, 1): plate(np.array([sx * (A - .0125), sy * (H - .0125), 0]), X, Y, Z, .0148, .0148, .0105, [(.004, -.0108), (.0015, -.0104), (0, -.0082), (0, .0066), (.0011, .0092), (.0034, .0099)], RUBBER, cap=True)
for x_, w_ in ((-.055, .0075), (-.031, .0125), (.052, .0062)): plate(np.array([x_, H + .0002, 0]), X, Z, Y, w_, .0032, .0024, [(0, -.001), (0, .0010), (.0006, .0014)], METAL)
plate(np.array([0, H - .0165, .0084]), X, Y, Z, .0021, .0021, .00205, [(0, 0), (.0003, .0001)], METAL); plate(np.array([.0085, H - .0165, .0084]), X, Y, Z, .0011, .0011, .0010, [(0, 0), (.0002, .0001)], LED)
plate(np.array([0, -H + .0150, .0084]), X, Y, Z, .0170, .0044, .0008, [(0, 0), (.0001, .0001)], LABEL)
tab = mesh.done(); mesh = Mesh()
# --- the radio: a hand-held set of no maker in particular. Its own hand holds it: palm behind it, thumb on one edge, fingers round the other
RA, RH, RT = .0290, .0600, .0165
def edge(p):                                       # signed distance to its body, corners rounded
    r = .008; d = np.abs(p) - [RA - r, RH - r, RT - r]; return np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(1), 0) - r
gF = np.array([.38, .92, .05]); gF /= np.linalg.norm(gF); gN = np.array([.22, 0, 1.]); gN -= gF * (gN @ gF); gN /= np.linalg.norm(gN); gS = np.cross(gN, gF)
if np.linalg.det(np.stack([f, side_, n0], 1)) < 0: gS = -gS
R1 = np.stack([gF, gS, gN], 1) @ frame0.T
r0 = np.zeros(31); r0[:3] = [-.034, -.098, -.040]
for i in range(4): r0[15 + i * 4:18 + i * 4] = [.35, .75, .45]
def cost1(q):
    M, G = pose(q, R1); p = skin(M[2:], Xh[near], Wh[near]); s = edge(p); c = 900 * np.sum(np.minimum(s - .0004, 0) ** 2) * 60
    for i in range(1, 6):
        R, o_ = G[f'finger{i}-3.L']; t = o_ + R @ (tipsv[i] - J[f'finger{i}-3.L'])
        goal = np.array([-RA - .0065, .030, .004]) if i == 1 else np.array([RA + .0045, .030 - (i - 2) * .0195, .0120]); c += (30 if i == 1 else 18) * 260 * np.sum((t - goal) ** 2)
    palm_ = J['finger3-1.L']; R, o_ = G['wrist.L']; kn = o_ + R @ (palm_ - wr); c += 2600 * (kn[2] + RT + .0135) ** 2
    c += .06 * np.sum(q[3:6] ** 2) * 3 + .02 * np.sum(q[6:15] ** 2) + .010 * np.sum((q[15:] - r0[15:]) ** 2) + 12 * np.sum((q[:3] - r0[:3]) ** 2)
    b = q[15:31].reshape(4, 4); c += 3 * np.sum(np.minimum(b[:, :3], 0) ** 2) + 3 * np.sum(np.maximum(b[:, :3] - 1.5, 0) ** 2) + .5 * np.sum(b[:, 3] ** 2) + .04 * np.sum(np.diff(b[:, 0]) ** 2) + .03 * np.sum((b[:, 2] - .65 * b[:, 1]) ** 2); return c
grip1 = Path(__file__).with_name('grip-radio.json')
if grip1.exists(): q1 = np.array(json.loads(grip1.read_text()))
else: q1 = minimize(cost1, r0, method='L-BFGS-B', options=dict(maxiter=320, maxfun=26000)).x; grip1.write_text(json.dumps(q1.round(6).tolist()))
M1, G1 = pose(q1, R1); print('radio grip', cost1(r0).round(3), '->', cost1(q1).round(4), 'deepest', edge(skin(M1[2:], Xh, Wh)).min().round(4))
o1 = G1['wrist.L'][1]; want1 = np.array([-.42, -.84, .34]); want1 /= np.linalg.norm(want1); cur1 = G1['wrist.L'][0] @ arm; ax1 = np.cross(cur1, want1); an1 = np.arctan2(np.linalg.norm(ax1), cur1 @ want1); ax1 /= np.linalg.norm(ax1); print('radio wrist bend %.0f deg' % np.degrees(an1))
for n, k in (('lowerarm02.L', .85), ('lowerarm01.L', 1.)):
    R = Rot.from_rotvec(ax1 * an1 * k).as_matrix() @ G1['wrist.L'][0]; M1[idx[n]] = np.c_[R, o1 - R @ wr]
P1 = skin(M1, v, W); s1 = (P1 - o1) @ want1; vis1 = (s1[np.where(fc < 0, fc[:, :1], fc)] < .075).all(1); Pa, Fa, Ua, Ta = P1, fc[vis1], uv, FTh[vis1]; Pa, Fa, Ua, Ta = smooth(Pa, Fa, Ua, Ta); mesh.add(Pa, normals(Pa, Fa), Fa, Ua, Ta, ones(len(Pa)), HAND)
tube(o1 + want1 * .046, o1 + want1 * .24, rad * 1.13, rad * 1.62, SLEEVE, rows, 48, .0030, 9); hand1 = mesh.done(); mesh = Mesh()
plate(O, X, Y, Z, RA, RH, .0095, [(.0050, -RT), (.0012, -RT + .0012), (0, -RT + .0044), (0, RT - .0036), (.0010, RT - .0010), (.0030, RT)], PLASTIC, cap=True)
plate(np.array([0, -.006, -RT - .001]), X, Y, Z, RA - .0035, RH - .012, .006, [(.002, -.0030), (0, -.0014), (0, .002)], RUBBER, cap=False)      # the battery on its back
plate(np.array([0, .0215, RT - .0004]), X, Y, Z, .0212, .0098, .0030, [(-.0030, 0), (-.0022, .0013), (-.0004, .0014), (0, .0006)], RUBBER, cap=True, capmat=LCD)
plate(np.array([0, -.0300, RT - .0004]), X, Y, Z, .0215, .0225, .0050, [(-.0016, 0), (-.0010, .0009), (0, .0009), (.0004, .0003)], RUBBER, cap=True, capmat=MESH)
for kx in (-.0140, 0, .0140): plate(np.array([kx, .0040, RT - .0003]), X, Y, Z, .0056, .0030, .0024, [(0, 0), (0, .0010), (.0008, .0016)], KEY, cap=True)
plate(np.array([0, .0480, RT - .0006]), X, Y, Z, .0200, .0052, .0020, [(0, 0), (.0003, .0008)], LABEL, cap=True)
plate(np.array([-RA - .0004, .0245, 0]), Z, Y, -X, .0068, .0165, .0040, [(0, -.001), (0, .0015), (.0012, .0026)], RUBBER, cap=True); plate(np.array([-RA - .0004, -.0010, 0]), Z, Y, -X, .0050, .0052, .0040, [(0, -.001), (0, .0010), (.0010, .0018)], KEY, cap=True)      # the button you press, and a small one under it
top = np.array([0, RH, 0]); tube(np.array([.0155, RH - .002, -.002]), np.array([.0155, RH + .0135, -.002]), .0068, .0064, KEY, [(0, 1.06), (.12, 1.08), (.2, 1.), (.90, .97), (1, .82), (1.0, .02)], 28)
tube(np.array([-.0165, RH - .002, -.002]), np.array([-.0165, RH + .088, -.002]), .0066, .0046, RUBBER, [(0, 1.18), (.06, 1.2), (.08, 1.02), (.13, .98)] + [(t, 1.0 + .035 * (k % 2)) for k, t in enumerate(np.linspace(.16, .40, 17))] + [(.42, .98), (.96, .98), (.99, .8), (1., .03)], 24)
plate(np.array([.0010, RH - .0004, .004]), X, -Z, Y, .0020, .0020, .0019, [(0, 0), (0, .0012), (.0006, .0020)], LED, cap=True)
radio = mesh.done(); mesh = Mesh()
# --- field glasses, hanging on the chest: two barrels with armour of rubber, a bridge, the wheel between them
for sx in (-1, 1):
    a_ = lambda x_, z_: np.array([sx * x_, 0, z_])
    tube(a_(.0365, -.088), a_(.0365, -.020), .0275, .0255, RUBBER, [(0, .86), (0, 1.02), (.03, 1.05), (.10, 1.05), (.13, 1.), (.40, .98), (.43, .95), (.47, .98), (.50, .95), (.54, .98), (.57, .95), (.61, .98), (1, .99)], 36, up=Y)
    tube(a_(.0365, -.020), a_(.0335, .010), .0252, .0190, RUBBER, [(0, 1.), (.5, .99), (1, 1.)], 36, up=Y)
    tube(a_(.0335, .008), a_(.0335, .040), .0178, .0196, PLASTIC, [(0, 1.05), (.10, 1.08), (.14, .98), (.30, .98), (.34, 1.05), (.80, 1.06), (.92, 1.04), (1, .98), (1., .74), (.93, .70)], 36, up=Y)
    tube(a_(.0335, .0355), a_(.0335, .0372), .0142, .0142, GLASS, [(0, 1.), (1, .96), (1., .02)], 28, up=Y)
plate(np.array([0, .0015, -.030]), X, Y, Z, .0165, .0105, .0060, [(.002, -.026), (0, -.024), (0, .022), (.002, .025)], RUBBER, cap=True)
tube(np.array([0, .0045, -.004]), np.array([0, .0045, .020]), .0092, .0092, KEY, [(0, .9), (.08, 1.)] + [(t, 1.0 - .05 * (k % 2)) for k, t in enumerate(np.linspace(.14, .84, 13))] + [(.92, 1.), (1, .86), (1., .02)], 26, up=Y)
plate(np.array([0, .0125, -.036]), X, -Z, Y, .0120, .0070, .0020, [(0, -.001), (.0003, .0004)], LABEL, cap=True)
glass = mesh.done(); mesh = Mesh()
# --- the megaphone, seen by whoever speaks into it: its handle is the middle, the horn points away. The hand is the one of the radio, turned a quarter
SHELL, RING = 13, 14; HY = .0985
plate(O - Y * .004, Z, Y, X, .0255, .0590, .0085, [(.0040, -.0155), (.0010, -.0145), (0, -.0115), (0, .0115), (.0010, .0145), (.0040, .0155)], RUBBER, cap=True)
plate(np.array([0, .0560, -.0040]), Z, X, Y, .0330, .0180, .0080, [(.004, -.010), (0, -.006), (0, .014)], PLASTIC, cap=True)
b_ = lambda z_: np.array([0, HY, z_])
tube(b_(.074), b_(-.046), .0465, .0400, SHELL, [(0, .80), (0, .93), (.02, .985), (.05, 1.), (.40, 1.), (.41, .985), (.43, .985), (.44, 1.), (.92, 1.), (1., .97)], 56, up=Y)
tube(b_(.0752), b_(.066), .0440, .0440, RUBBER, [(0, .78), (-.02, .90), (.2, 1.075), (.8, 1.075), (1, 1.0)], 56, up=Y)
plate(b_(.0735), X, Y, Z, .0345, .0345, .0344, [(0, 0), (.0015, .0022), (.0060, .0042)], MESH, cap=True, seg=14)
tube(b_(-.046), b_(-.086), .0400, .0400, RING, [(0, .97), (.1, 1.), (.9, 1.), (1, .97)], 56, up=Y)
tube(b_(-.086), b_(-.262), .0385, .0385, SHELL, [(t, 1. + 1.95 * t ** 2.1) for t in np.linspace(0, 1, 15)], 64, up=Y)
tube(b_(-.262), b_(-.268), .1136, .1136, RUBBER, [(0, .985), (.1, 1.025), (.8, 1.03), (1., 1.), (1., .95)], 64, up=Y)
tube(b_(-.266), b_(-.092), .1085, .1085, PLASTIC, [(t, .985 * (1. - .655 * (1 - (1 - t) ** 2.0))) for t in np.linspace(0, 1, 11)], 48, up=Y)
plate(np.array([.0, HY + .0405, .030]), X, -Z, Y, .0085, .0130, .0030, [(0, -.004), (0, .0040), (.0010, .0052)], KEY, cap=True); plate(np.array([.0150, HY + .0385, .030]), X, -Z, Y, .0030, .0030, .0029, [(0, -.004), (0, .0040), (.0008, .0052)], LED, cap=True)
plate(np.array([0, .0400, -.0290]), X, Y, -Z, .0070, .0125, .0040, [(0, -.004), (0, .0030), (.0014, .0052)], KEY, cap=True)
for sx in (-1, 1): plate(np.array([sx * .0398, HY, .046]), Z, Y, sx * X, .0050, .0050, .0048, [(0, -.004), (0, .0045), (.0012, .0060)], METAL, cap=True)
horn = mesh.done(); mesh = Mesh()
# openness: hands and tablet shade each other
def full(sets):
    return np.concatenate([p[t].reshape(-1, 9) for p, t in sets])
mir = hands['p'] * [-1, 1, 1]; allt = full([(hands['p'], hands['t']), (mir, hands['t']), (tab['p'], tab['t'])]); hao = np.clip(openness(allt, hands['p'], hands['n'], .11, 160) * 1.2, 0, 1); wao = np.clip(openness(allt, watch['p'], watch['n'], .11, 160) * 1.2, 0, 1); tao = np.clip(openness(allt, tab['p'], tab['n'], .11, 160) * 1.15, 0, 1)
all1 = full([(hand1['p'], hand1['t']), (radio['p'], radio['t'])]); hao1 = np.clip(openness(all1, hand1['p'], hand1['n'], .11, 160) * 1.2, 0, 1); rao = np.clip(openness(all1, radio['p'], radio['n'], .06, 160) * 1.2, 0, 1); hoao = np.clip(openness(full([(horn['p'], horn['t'])]), horn['p'], horn['n'], .10, 160) * 1.15, 0, 1); gao = np.clip(openness(full([(glass['p'], glass['t'])]), glass['p'], glass['n'], .05, 160) * 1.2, 0, 1)
buf, ind, runs, nv = [], [], {}, 0
for key, m, ao in (('hand', hands, hao), ('watch', watch, wao), ('tablet', tab, tao), ('hand1', hand1, hao1), ('radio', radio, rao), ('glass', glass, gao), ('horn', horn, hoao)):
    a = np.zeros(len(m['p']), np.dtype([('p', '<i2', 3), ('part', 'u1'), ('ao', 'u1'), ('n', 'i1', 4), ('uv', '<u2', 2)])); a['p'] = np.round(m['p'] / .5 * 32767); a['part'] = m['part']; a['ao'] = np.round(ao * 255); nn = m['n'] / np.maximum(np.linalg.norm(m['n'], axis=1, keepdims=True), 1e-9); a['n'][:, :3] = np.round(nn * 127); a['uv'] = np.round(np.mod(m['uv'], 1.0001) * 65535 if key == 'x' else np.clip(m['uv'] / 8, 0, 1) * 65535)
    runs[key] = [sum(map(len, ind)), int(m['t'].size)]; ind.append((m['t'] + nv).ravel().astype('<u4')); nv += len(a); buf.append(a.tobytes())
I = np.concatenate(ind); (DST / 'gear.gz').write_bytes(gzip.compress(b''.join(buf) + I.tobytes(), 9, mtime=0)); json.dump(dict(verts=nv, indices=len(I), runs=runs, a=A, h=H, screen=[SW, SH, .0085]), open(DST / 'gear.json', 'w'))
# --- skin: the photograph, plus the relief it lacks. Lines at the joints, tendons, veins; height goes to the alpha channel.
im = Image.open(TX / 'skin_middleage_caucasian_male_bare.jpg').convert('RGB'); n = im.size[0]; TW, TH = 1024, 1024
base = np.asarray(im.crop([int(HAND_SRC[0] * n), int(HAND_SRC[1] * n), int((HAND_SRC[0] + HAND_SRC[2]) * n), int((HAND_SRC[1] + HAND_SRC[3]) * n)]).resize((TW, TH), Image.LANCZOS)).astype(float) / 255
pos = np.zeros((TH, TW, 3)); seg = -np.ones((TH, TW), int); hit = np.zeros((TH, TW), bool); own = W[:, 2:].argmax(1) + 2
for f_, t_ in zip(fc[vis], FTh[vis]):
    m = 3 if f_[3] < 0 else 4
    for a, b, c in ((0, 1, 2), (0, 2, 3))[:m - 2]:
        T3 = uv[t_[[a, b, c]]] * [TW, TH]; X3 = v[f_[[a, b, c]]]; lo = np.floor(T3.min(0)).astype(int) - 1; hi = np.ceil(T3.max(0)).astype(int) + 2; lo = np.maximum(lo, 0); hi = np.minimum(hi, [TW, TH])
        if (hi <= lo).any(): continue
        gx, gy = np.meshgrid(np.arange(lo[0], hi[0]) + .5, np.arange(lo[1], hi[1]) + .5); d = (T3[1, 0] - T3[0, 0]) * (T3[2, 1] - T3[0, 1]) - (T3[2, 0] - T3[0, 0]) * (T3[1, 1] - T3[0, 1])
        if abs(d) < 1e-6: continue
        l1 = ((gx - T3[0, 0]) * (T3[2, 1] - T3[0, 1]) - (T3[2, 0] - T3[0, 0]) * (gy - T3[0, 1])) / d; l2 = ((T3[1, 0] - T3[0, 0]) * (gy - T3[0, 1]) - (gx - T3[0, 0]) * (T3[1, 1] - T3[0, 1])) / d; ok = (l1 > -.03) & (l2 > -.03) & (l1 + l2 < 1.03); yy, xx = np.nonzero(ok); yy += lo[1]; xx += lo[0]
        pos[yy, xx] = X3[0] + l1[ok][:, None] * (X3[1] - X3[0]) + l2[ok][:, None] * (X3[2] - X3[0]); seg[yy, xx] = own[f_[0]]; hit[yy, xx] = True
def noise3(p, f, seed):
    q = p * f; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); o = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                k = (i[..., 0] + dx) * 73856093 ^ (i[..., 1] + dy) * 19349663 ^ (i[..., 2] + dz) * 83492791 ^ seed * 2654435; r_ = np.sin((k & 0xffffff) * 12.9898) * 43758.5453; r_ -= np.floor(r_); o = o + r_ * (t[..., 0] if dx else 1 - t[..., 0]) * (t[..., 1] if dy else 1 - t[..., 1]) * (t[..., 2] if dz else 1 - t[..., 2])
    return o
hgt = np.zeros((TH, TW)); wob = (noise3(pos, 260, 3) - .5) * .0022 + (noise3(pos, 900, 4) - .5) * .0007
for i_ in range(1, 6):
    for j_ in (2, 3):
        b_ = f'finger{i_}-{j_}.L'; ax_ = E[b_] - J[f'finger{i_}-{j_ - 1}.L']; ax_ /= np.linalg.norm(ax_); mine = np.isin(seg, [idx[f'finger{i_}-{k}.L'] for k in (j_ - 1, j_)]); s_ = (pos - J[b_]) @ ax_ + wob
        for at_, dp, wd in ((-.0052, .35, .0005), (-.0032, .7, .0006), (-.0013, 1., .0007), (.0007, .95, .0007), (.0026, .7, .0006), (.0047, .3, .0005)): hgt -= mine * dp * np.exp(-((s_ - at_) / wd) ** 2) * (.55 + .8 * noise3(pos, 420, 11 + i_ + j_))
palm = np.isin(seg, [idx[k] for k in names[2:7]]); ve_ = np.abs(noise3(pos, 62, 21) - .5); hgt += .55 * palm * np.exp(-(ve_ / .045) ** 2)            # veins on the back of the hand
hgt += .16 * (noise3(pos, 700, 6) - .5)
import cv2
soft_ = cv2.GaussianBlur(hgt.astype(np.float32), (0, 0), 1.5); col = base * (1 + .20 * np.clip(soft_, -1, .6))[..., None]; col[..., 1:] *= (1 - .10 * np.clip(-soft_, 0, 1))[..., None]; col *= (1 + .16 * (noise3(pos, 95, 8) - .5) + .10 * (noise3(pos, 340, 9) - .5))[..., None]; red = np.isin(seg, [idx[f'finger{i_}-3.L'] for i_ in range(1, 6)]); col[..., 1:] *= np.where(red, .965, 1)[..., None]
bad = ~hit; fill = cv2.inpaint((np.clip(np.where(bad[..., None], base, col), 0, 1) * 255).astype(np.uint8), (bad & cv2.dilate(hit.astype(np.uint8), np.ones((7, 7))).astype(bool)).astype(np.uint8), 3, cv2.INPAINT_TELEA)
al = np.where(hit, np.clip(.62 + .34 * soft_, 0, 1), .62); Image.fromarray(np.dstack([fill, (al * 255).astype(np.uint8)])).save(DST / 'hands.webp', quality=88, alpha_quality=90, exact=True)
print(nv, 'verts', runs, {f.name: f.stat().st_size for f in DST.iterdir()}, 'range', np.concatenate([hands['p'], tab['p']]).min(0).round(3), np.concatenate([hands['p'], tab['p']]).max(0).round(3))
