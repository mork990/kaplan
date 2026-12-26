"""Bodies, clothes and skeleton for the crowd, from the CC0 MakeHuman data.

Coordinates in here are MakeHuman's (decimetres, y up, z forward) until export.
"""
import gzip, json, os
from pathlib import Path
import numpy as np

EXT = Path(os.environ.get('KAPLAN_EXT', '/home/claude/ext'))
MP = EXT / 'mpfb2/src/mpfb/data'
PX = EXT / 'pk/makehuman-data-0.0.2/package/public/data/proxies'
TX = EXT / 'pk/ara3d-data-1.4.0/package/assets/textures'
GROUPS = json.load(open(MP / 'mesh_metadata/basemesh_vertex_groups.json'))


def load_base():
    v, vt, f, ft = [], [], [], []
    for line in open(MP / '3dobjs/base.obj'):
        p = line.split()
        if not p: continue
        if p[0] == 'v': v.append([float(a) for a in p[1:4]])
        elif p[0] == 'vt': vt.append([float(a) for a in p[1:3]])
        elif p[0] == 'f':
            q = [a.split('/') for a in p[1:]]
            f.append([int(a[0]) - 1 for a in q] + ([-1] if len(q) == 3 else []))
            ft.append([int(a[1]) - 1 for a in q] + ([-1] if len(q) == 3 else []))
    return np.array(v), np.array(vt), np.array(f), np.array(ft)


V0, VT, F, FT = load_base()


def target(path, w, out):
    if abs(w) < 1e-4: return
    p = MP / 'targets' / (path + '.target.gz')
    a = np.array([l.split() for l in gzip.open(p, 'rt') if l.strip() and l[0] != '#'], float)
    if a.size == 0: return
    out[a[:, 0].astype(int)] += w * a[:, 1:4]


def shape(sex, old=0., muscle=.5, weight=.5, height=.5, details=()):
    """sex 'male'/'female'; old, muscle, weight, height in 0..1"""
    v = V0.copy()
    mus = [('minmuscle', max(0, 1 - 2 * muscle)), ('averagemuscle', 1 - abs(2 * muscle - 1)), ('maxmuscle', max(0, 2 * muscle - 1))]
    wei = [('minweight', max(0, 1 - 2 * weight)), ('averageweight', 1 - abs(2 * weight - 1)), ('maxweight', max(0, 2 * weight - 1))]
    for age, a in (('young', 1 - old), ('old', old)):
        target(f'macrodetails/caucasian-{sex}-{age}', a, v)
        for m, b in mus:
            for w, c in wei:
                k = a * b * c
                if k < 1e-3: continue
                target(f'macrodetails/universal-{sex}-{age}-{m}-{w}', k, v)
                h = 'minheight' if height < .5 else 'maxheight'
                target(f'macrodetails/height/{sex}-{age}-{m}-{w}-{h}', k * abs(2 * height - 1), v)
    for name, w in details: target(name, w, v)
    return v


def cube(v, name):
    a = GROUPS[name]
    ids = np.concatenate([np.arange(p, q + 1) for p, q in a])
    return v[ids].mean(0)


RIG = json.load(open(MP / 'rigs/standard/rig.cmu_mb.json'))
WEI = json.load(open(MP / 'rigs/standard/weights.cmu_mb.json'))['weights']
BONES = ['Hips', 'LHipJoint', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RHipJoint', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase',
         'LowerBack', 'Spine', 'Spine1', 'Neck', 'Neck1', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'LeftFingerBase', 'LeftHandFinger1', 'LThumb',
         'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'RightFingerBase', 'RightHandFinger1', 'RThumb']
PARENT = [BONES.index(RIG[b]['parent']) if RIG[b]['parent'] else -1 for b in BONES]


def end(v, e):
    if e['strategy'] == 'CUBE': return cube(v, e['cube_name'])
    if e['strategy'] == 'VERTEX': return v[e['vertex_index']]
    if e['strategy'] == 'MEAN': return v[e['vertex_indices']].mean(0)
    raise KeyError(e['strategy'])


def joints(v):
    return np.array([end(v, RIG[b]['head']) for b in BONES]), np.array([end(v, RIG[b]['tail']) for b in BONES])


W0 = np.zeros((len(V0), len(BONES)))
for k, b in enumerate(BONES):
    a = np.array(WEI[b])
    if len(a): W0[a[:, 0].astype(int), k] = a[:, 1]
W0 /= np.maximum(W0.sum(1, keepdims=True), 1e-6)


def proxy(kind, name):
    d = json.load(open(PX / kind / name / (name + '.json')))
    fs, i, f, uv = d['faces'], 0, [], []
    while i < len(fs):
        t = fs[i]; n = 4 if t & 1 else 3; i += 1
        a = fs[i:i + n]; i += n
        if t & 2: i += 1
        b = fs[i:i + n] if t & 8 else [0] * n
        if t & 8: i += n
        if t & 16: i += 1
        if t & 32: i += n
        f.append(a + [-1] * (4 - n)); uv.append(b + [-1] * (4 - n))
    u = np.array(d['uvs'][0]).reshape(-1, 2)
    return dict(ref=np.array(d['ref_vIdxs']), w=np.array(d['weights']), off=np.array(d['offsets']), f=np.array(f), ft=np.array(uv), uv=u)


def fit(p, v):
    return (v[p['ref']] * p['w'][:, :, None]).sum(1) + p['off']


def weights_of(p):
    w = (W0[p['ref']] * np.clip(p['w'], 0, None)[:, :, None]).sum(1)
    return w / np.maximum(w.sum(1, keepdims=True), 1e-6)


if __name__ == '__main__':
    print({(RIG[b]['head']['strategy'], RIG[b]['tail']['strategy']) for b in BONES})
    v = shape('male', .3, .6, .6, .6); j, t = joints(v)
    print('height', v[:13380, 1].max() - v[:13380, 1].min()); print(dict(zip(BONES, j.round(2).tolist())))
    dom = W0.argmax(1)
    for nm, bs in (('head', ['Head']), ('neck', ['Neck', 'Neck1']), ('hands', ['LeftHand', 'LeftFingerBase', 'LeftHandFinger1', 'LThumb', 'RightHand', 'RightFingerBase', 'RightHandFinger1', 'RThumb']), ('chest', ['Spine1'])):
        s = np.isin(dom, [BONES.index(b) for b in bs]); m = (F < 13380).all(1) & s[F[:, 0]]
        u = VT[FT[m][FT[m] >= 0]]; print(nm, m.sum(), 'uv', u.min(0).round(3), u.max(0).round(3))
    for k in ('eyes', 'eyebrows', 'eyelashes'): print(k, os.listdir(PX / k))
