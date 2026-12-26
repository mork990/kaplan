"""The mounted police's horses: Rocketbox horses (Microsoft, MIT licence) with a gait worked out here -> work/people/rb_horse.npz

The files hold no movement. The hooves follow a walking horse's timing, the legs are solved from the hoof up.
rocket_horse.py read   (needs bpy)      rocket_horse.py move
"""
import sys
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parents[2]; OUT = ROOT / 'work/people'
MAIN = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Neck1', 'Neck2', 'Head', 'Ear R', 'Ear L', 'Xtra Mouth', 'Tail', 'Tail1', 'Tail2', 'Tail3']
BONES = MAIN + [f'{s} {b}' for s in 'LR' for b in ('Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Finger0', 'Finger01')] + [f'{s} {b}' for s in 'LR' for b in ('Thigh', 'Calf', 'Foot', 'Toe0', 'Toe01')]
I = {b: i for i, b in enumerate(BONES)}; PAR = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 7, 7, 1, 11, 12, 13]
for s in 'LR': k = len(PAR); PAR += [I['Neck'], k, k + 1, k + 2, k + 3, k + 4]
for s in 'LR': k = len(PAR); PAR += [I['Spine'], k, k + 1, k + 2, k + 3]
def read():
    import bpy; C = np.array([[0, -1, 0], [1, 0, 0], [0, 0, 1.]]); out = {}
    for tag, name in (('a', 'Horse_Brown_Saddle_01'), ('b', 'Horse_LightBrown_Saddle_01')):
        bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f'/home/claude/ext/rb/av/{name}/{name}.fbx', use_anim=False); a = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); o = next(o for o in bpy.data.objects if o.type == 'MESH'); me = o.data; Mw = np.array(o.matrix_world); me.calc_loop_triangles()
        p = np.array([v.co for v in me.vertices]) @ Mw[:3, :3].T + Mw[:3, 3]; tri = np.array([t.loops for t in me.loop_triangles]); mat = np.array([t.material_index for t in me.loop_triangles]); lv = np.array([l.vertex_index for l in me.loops]); uv = np.array([d.uv for d in me.uv_layers[0].data]); nr = np.array([n.vector for n in me.corner_normals]) @ Mw[:3, :3].T; nr /= np.linalg.norm(nr, axis=1, keepdims=True); W = np.zeros((len(p), len(BONES))); names = [g.name.replace('horse ', '') for g in o.vertex_groups]
        for i, v in enumerate(me.vertices):
            for g in v.groups: n = names[g.group]; W[i, I.get(n, I['Head'] if 'Eye' in n or 'Mouth' in n else 0)] += g.weight
        W /= np.maximum(W.sum(1, keepdims=True), 1e-6); Aw = np.array(a.matrix_world); J = np.array([C @ (Aw @ np.array(a.data.bones['horse ' + b].matrix_local))[:3, 3] for b in BONES]); mL = np.zeros(len(lv), int); mL[tri.ravel()] = np.repeat(mat, 3)
        _, first, inv = np.unique(np.c_[lv, np.round(uv, 5), mL, np.round(nr, 2)], axis=0, return_index=True, return_inverse=True); out |= {tag + 'p': p[lv[first]] @ C.T, tag + 'n': nr[first] @ C.T, tag + 'uv': uv[first] * [1, -1] + [0, 1], tag + 'w': W[lv[first]], tag + 'mat': mL[first], tag + 't': inv.ravel()[tri], tag + 'J': J}; print(name, len(first), 'verts', len(tri), 'tris', [m.name for m in me.materials], np.bincount(mat), p.min(0).round(2), p.max(0).round(2))
    np.savez(OUT / 'rb_horse_mesh.npz', **out)
def rot(ax, a): c, s = np.cos(a), np.sin(a); return np.array({'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[ax])
def arc(a, b): a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
wave = lambda u, keys: (lambda k: (lambda x, y: np.interp(np.arange(-64, 128) / 64, np.r_[x - 1, x, x + 1], np.r_[y, y, y]))(np.array([a for a, _ in k]), np.array([b for _, b in k])))(keys)
def smooth(keys, sig=2.6):
    y = wave(0, keys); k = np.exp(-.5 * (np.arange(-9, 10) / sig) ** 2); y = np.convolve(y, k / k.sum(), 'same')[64:128]; return lambda u: np.interp((u % 1) * 64, np.arange(65), np.r_[y, y[0]])
STANCE = .63; STRIDE = 1.62                               # share of the cycle on the ground; metres in a cycle
# angle of the cannon bone from upright (lower end forward is positive) and of the pastern
F_can = smooth([(0, 13), (.15, 4), (.32, -5), (.5, -16), (.63, -30), (.74, -55), (.84, -45), (.93, 4)]); F_pas = smooth([(0, 20), (.12, 31), (.35, 36), (.55, 20), (.63, -14), (.74, -66), (.86, -46), (.95, 14)]); F_up = smooth([(0, 0), (.62, 0), (.70, .07), (.80, .125), (.90, .07), (1 - 1e-3, 0)], 1.6)
H_can = smooth([(0, 4), (.15, -5), (.32, -13), (.5, -24), (.63, -38), (.74, -52), (.84, -34), (.93, -4)]); H_pas = smooth([(0, 9), (.12, 22), (.35, 28), (.55, 8), (.63, -26), (.74, -66), (.86, -38), (.95, 6)]); H_up = smooth([(0, 0), (.62, 0), (.70, .06), (.80, .10), (.90, .055), (1 - 1e-3, 0)], 1.6)
def hoof_x(u): u = u % 1; s = STANCE * STRIDE / 2; return s - u / STANCE * 2 * s if u < STANCE else -s + 2 * s * (lambda k: k * k * (3 - 2 * k))((u - STANCE) / (1 - STANCE))
def solve(J, root, G0, P0, leg, hoof, can, pas, pole):
    """rotations of a leg: hoof joint at `hoof`, pastern and cannon at given angles, the upper two by the rule of cosines"""
    a, b, c, d, e = leg; out = {}; dirn = lambda deg: np.array([np.sin(np.radians(deg)), 0, -np.cos(np.radians(deg))]); lp, lc = np.linalg.norm(J[e] - J[d]), np.linalg.norm(J[d] - J[c]); D = hoof - dirn(pas) * lp; Cc = D - dirn(can) * lc; A = P0; l1, l2 = np.linalg.norm(J[b] - J[a]), np.linalg.norm(J[c] - J[b]); v = Cc - A; L = min(np.linalg.norm(v), (l1 + l2) * .998); u = v / np.linalg.norm(v); Cc = A + u * L; k = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L); q = np.array([pole, 0, 0.]); q -= (q @ u) * u; q /= np.linalg.norm(q); Bb = A + u * l1 * k + q * l1 * np.sqrt(max(0, 1 - k * k)); D = Cc + dirn(can) * lc; E = D + dirn(pas) * lp
    R = {}; R[a] = arc(J[b] - J[a], Bb - A); R[b] = arc(J[c] - J[b], Cc - Bb); R[c] = arc(J[d] - J[c], D - Cc); R[d] = arc(J[e] - J[d], E - D); return R, E
def move():
    m = np.load(OUT / 'rb_horse_mesh.npz'); J = m['aJ']; N = len(BONES); front = {s: [I[f'{s} {b}'] for b in ('UpperArm', 'Forearm', 'Hand', 'Finger0', 'Finger01')] for s in 'LR'}; hind = {s: [I[f'{s} {b}'] for b in ('Thigh', 'Calf', 'Foot', 'Toe0', 'Toe01')] for s in 'LR'}; Gs, Hs = [], []; tau = 2 * np.pi
    def frame(sway, lift, roll, pitch, yaw, neck, nod, turn, ears, tail, legs, clav):
        G = np.repeat(np.eye(3)[None], N, 0); body = rot('z', yaw) @ rot('y', pitch) @ rot('x', roll); H = J[0] + [0, sway, lift]; mid = np.array([.0, 0, 1.25]); H = mid + [0, sway, lift] + body @ (J[0] - mid)
        for i in range(4): G[i] = body @ rot('z', turn * .10 * i / 3)
        tr = [.18, .5, .8, 1.]; nk = [I['Neck'], I['Neck1'], I['Neck2'], I['Head']]
        for i, b in enumerate(nk): G[b] = G[3] @ rot('z', turn * tr[i]) @ rot('y', neck * [.35, .8, 1., 1.][i] + (nod if i == 3 else 0))
        for b, e in (('Ear R', ears[0]), ('Ear L', ears[1])): G[I[b]] = G[I['Head']] @ rot('z', e)
        G[I['Xtra Mouth']] = G[I['Head']]
        for i, b in enumerate(('Tail', 'Tail1', 'Tail2', 'Tail3')): G[I[b]] = G[1] @ rot('z', tail[0] * (i + 1) / 4) @ rot('y', -[1.02, 1.28, 1.40, 1.46][i] + tail[1] * i / 3)
        P = np.zeros((N, 3)); P[0] = H
        def run():
            for b in range(1, N): p = PAR[b]; P[b] = P[p] + G[p] @ (J[b] - J[p])
        run()
        for k, (s, f) in enumerate((('L', 1), ('R', 1), ('L', 0), ('R', 0))):
            x, y, z, can, pas = legs[k]; L = (front if f else hind)[s]
            if f: G[I[f'{s} Clavicle']] = G[3] @ rot('y', clav[k]); run()
            foot = J[L[4]].copy() + [x, y, z]; R, E = solve(J, None, G, P[L[0]], L, foot, can, pas, -1. if f else 1.)
            for b, r in R.items(): G[b] = r
            toe = pas - (23 if f else 12); G[L[4]] = np.eye(3) if z < .004 else rot('y', -np.radians(min(0, toe) * .8)); run()
        return G, H
    deg = lambda a, b: np.degrees(np.arctan2((b - a)[0], -(b - a)[2])); rest = {True: (deg(J[front['L'][2]], J[front['L'][3]]), deg(J[front['L'][3]], J[front['L'][4]])), False: (deg(J[hind['L'][2]], J[hind['L'][3]]), deg(J[hind['L'][3]], J[hind['L'][4]]))}; print('rest angles', rest)
    # --- walk: left hind, left fore, right hind, right fore, a quarter apart
    n = 40
    for i in range(n):
        t = i / n; ph = {('L', 0): t, ('L', 1): t - .25, ('R', 0): t - .5, ('R', 1): t - .75}; legs, clav = [], []
        for s, f in (('L', 1), ('R', 1), ('L', 0), ('R', 0)):
            u = ph[(s, f)] % 1; c, p, h = (F_can, F_pas, F_up) if f else (H_can, H_pas, H_up); legs.append((hoof_x(u) + (.06 if f else .04), (-.025 if s == 'L' else .025), float(h(u)), float(c(u)), float(p(u)))); clav.append(np.radians(-7 * np.cos(tau * (u - .02)))) if f else None
        Gs.append(frame(.018 * np.sin(tau * t + .6), -.035 + .016 * np.sin(2 * tau * t + .4), np.radians(1.6) * np.sin(tau * t + .4), np.radians(.9) * np.sin(2 * tau * t + 1.2), np.radians(1.4) * np.sin(tau * t), np.radians(6 + 3.4 * np.sin(2 * tau * t + 2.4)), np.radians(4), np.radians(2) * np.sin(tau * t + 1), (.15 * np.sin(tau * t), -.12), (.22 * np.sin(tau * t + 1.1), .05 * np.sin(2 * tau * t)), legs, clav))
    # --- standing: weight goes from side to side, head and ears are busy, the tail swishes; one hind leg rests, once a fore leg paws
    n2 = 240; bump = lambda t, c, w: np.exp(-((t - c + .5) % 1 - .5) ** 2 / (2 * w * w))
    for i in range(n2):
        t = i / n2; a = tau * t; legs, clav = [], []; paw = lambda k: 0.
        for s, f in (('L', 1), ('R', 1), ('L', 0), ('R', 0)):
            c, p = rest[bool(f)]; x, y, z = (.03 if s == 'L' else -.05), 0, 0
            if not f and s == 'R': r = .5 + .5 * np.tanh(6 * np.sin(a - .8)); x += .13 * r; z += .022 * r + .05 * (bump(t, .127, .014) + bump(t, .627, .014)); c += -22 * r; p += -38 * r
            if f and s == 'L': q = bump(t, .42, .012) + bump(t, .47, .012) + bump(t, .52, .012); x += .10 * q - .02 * (bump(t, .445, .012) + bump(t, .495, .012)); z += .13 * q; c += -58 * q; p += -62 * q
            legs.append((x, y, z, c, p)); clav.append(0.) if f else None
        Gs.append(frame(.022 * np.sin(a) + .006 * np.sin(3 * a), -.012 + .003 * np.sin(6 * a), np.radians(.9) * np.sin(a - .8), 0, np.radians(.8) * np.sin(a + 2), np.radians(3 + 6 * np.sin(a + .5) + 5 * bump(t, .75, .05) - 6 * bump(t, .2, .04) + 1.5 * np.sin(5 * a)), np.radians(5 * np.sin(2 * a + 1) + 7 * bump(t, .3, .015) + 7 * bump(t, .34, .015)), np.radians(15 * np.sin(a + 1.7) + 7 * np.sin(2 * a + .4)), (.5 * bump(t, .1, .02) + .35 * bump(t, .62, .03) + .1 * np.sin(4 * a), -.5 * bump(t, .13, .02) - .4 * bump(t, .8, .03)), (.45 * np.sin(4 * a) * (bump(t, .25, .06) + bump(t, .7, .08)) + .08 * np.sin(2 * a), .12 * bump(t, .7, .08)), legs, clav))
    G = np.array([g for g, _ in Gs]); H = np.array([h for _, h in Gs]); T = np.einsum('...ii', G); q = np.zeros(G.shape[:2] + (4,)); q[..., 0] = np.sqrt(np.maximum(0, 1 + T)) / 2
    for a, (i, j, k) in enumerate(((0, 1, 2), (1, 2, 0), (2, 0, 1))): q[..., 1 + a] = np.copysign(np.sqrt(np.maximum(0, 1 + G[..., i, i] - G[..., j, j] - G[..., k, k])) / 2, G[..., k, j] - G[..., j, k])
    q /= np.linalg.norm(q, axis=-1, keepdims=True); P = np.zeros((len(G), N, 3)); P[:, 0] = H
    for b in range(1, N): p = PAR[b]; P[:, b] = P[:, p] + G[:, p] @ (J[b] - J[p])
    np.savez(OUT / 'rb_horse.npz', q=q, H=H, G=G, P=P, parent=PAR, names=BONES, stride=STRIDE, walk=n, stand=n2); print(len(G), 'frames')
if __name__ == '__main__': read() if sys.argv[1] == 'read' else move()
