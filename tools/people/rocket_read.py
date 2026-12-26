"""Read Rocketbox characters and motion (Microsoft, MIT licence) out of FBX: work/people/rb_<name>.npz, rb_clips.npz

Run with a Python that has bpy. KAPLAN_EXT/rb/{av,anim} hold the files from github.com/microsoft/Microsoft-Rocketbox
Model space here: x forward, y left, z up, metres, feet at 0.
"""
import os, sys
from pathlib import Path
import numpy as np, bpy
EXT = Path(os.environ.get('KAPLAN_EXT', '/home/claude/ext')) / 'rb'; OUT = Path(__file__).resolve().parents[2] / 'work/people'; OUT.mkdir(parents=True, exist_ok=True)
C = np.array([[0, -1, 0], [1, 0, 0], [0, 0, 1.]])
SIDE = ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Finger0', 'Finger01', 'Finger1', 'Finger11', 'Finger2', 'Finger21']
BONES = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'MJaw', 'LEyeBlinkTop', 'REyeBlinkTop'] + ['L ' + s for s in SIDE] + ['R ' + s for s in SIDE] + [f'{s} {b}' for s in 'LR' for b in ('Thigh', 'Calf', 'Foot', 'Toe0')]
PAR = {'Spine': 'Pelvis', 'Spine1': 'Spine', 'Spine2': 'Spine1', 'Neck': 'Spine2', 'Head': 'Neck', 'MJaw': 'Head', 'LEyeBlinkTop': 'Head', 'REyeBlinkTop': 'Head'}
for s in 'LR':
    PAR |= {f'{s} Clavicle': 'Neck', f'{s} UpperArm': f'{s} Clavicle', f'{s} Forearm': f'{s} UpperArm', f'{s} Hand': f'{s} Forearm', f'{s} Finger0': f'{s} Hand', f'{s} Finger01': f'{s} Finger0', f'{s} Finger1': f'{s} Hand', f'{s} Finger11': f'{s} Finger1', f'{s} Finger2': f'{s} Hand', f'{s} Finger21': f'{s} Finger2', f'{s} Thigh': 'Pelvis', f'{s} Calf': f'{s} Thigh', f'{s} Foot': f'{s} Calf', f'{s} Toe0': f'{s} Foot'}
IDX = {b: i for i, b in enumerate(BONES)}
def home(b):
    """which of our bones carries this one"""
    b = b.replace('Bip01 ', '')
    if b in IDX: return IDX[b]
    for s in 'LR':
        if b.startswith(s + ' Finger'):
            f = b[8:]; k = f[0]; tip = len(f) > 1; base = {'0': '0', '1': '1'}.get(k, '2'); return IDX[f'{s} Finger{base}' + ('1' if tip else '')]
    if any(k in b for k in ('MBottomLip', 'MTongue', 'MouthBottom')): return IDX['MJaw']
    if b.startswith('Spine'): return IDX['Spine2']
    return IDX['Head']
def load(f, anim=False): bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=str(f), use_anim=anim)
def arm(): return next(o for o in bpy.data.objects if o.type == 'ARMATURE')

def avatar(name):
    load(EXT / 'av' / name / f'{name}.fbx'); a = arm(); o = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.polygons)); me = o.data; Mw = np.array(o.matrix_world)
    p = np.array([v.co for v in me.vertices]) @ Mw[:3, :3].T + Mw[:3, 3]; me.calc_loop_triangles(); tri = np.array([t.loops for t in me.loop_triangles]); mat = np.array([t.material_index for t in me.loop_triangles]); lv = np.array([l.vertex_index for l in me.loops]); uv = np.array([d.uv for d in me.uv_layers[0].data]); nr = np.array([n.vector for n in me.corner_normals]) @ Mw[:3, :3].T; nr /= np.linalg.norm(nr, axis=1, keepdims=True)
    W = np.zeros((len(p), len(BONES))); names = [g.name for g in o.vertex_groups]
    eye = np.zeros(len(p))
    for i, v in enumerate(me.vertices):
        for g in v.groups:
            W[i, home(names[g.group])] += g.weight
            if names[g.group] in ('Bip01 LEye', 'Bip01 REye'): eye[i] += g.weight
    W /= np.maximum(W.sum(1, keepdims=True), 1e-6); J, B = np.zeros((len(BONES), 3)), np.zeros((len(BONES), 3, 3)); Aw = np.array(a.matrix_world)
    for b in BONES:
        q = a.data.bones['Bip01 ' + b]; m = Aw @ np.array(q.matrix_local); J[IDX[b]] = C @ m[:3, 3]; r = m[:3, :3]; B[IDX[b]] = C @ (r / np.linalg.norm(r, axis=0))
    key = np.c_[lv, np.round(uv, 5), np.zeros(len(lv))]; matL = np.zeros(len(lv), int); matL[tri.ravel()] = np.repeat(mat, 3); key[:, 3] = matL; nk = np.round(nr, 2); _, first, inv = np.unique(np.c_[key, nk], axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    np.savez(OUT / f'rb_{name}.npz', p=p[lv[first]] @ C.T, n=nr[first] @ C.T, uv=uv[first] * [1, -1] + [0, 1], w=W[lv[first]], mat=matL[first], eye=eye[lv[first]], t=inv[tri], J=J, B=B, mats=[m.name for m in me.materials]); print(name, len(first), 'verts', len(tri), 'tris', [m.name for m in me.materials], np.bincount(mat).tolist(), 'height', round(float(p[:, 2].max()), 2))

def clip(name):
    load(EXT / 'anim' / f'{name}.max.fbx', True); a = arm(); sc = bpy.context.scene; act = a.animation_data.action; f0, f1 = map(int, act.frame_range); G, H = [], []; pb = [a.pose.bones['Bip01 ' + b] if ('Bip01 ' + b) in a.pose.bones else None for b in BONES]
    for f in range(f0, f1 + 1):
        sc.frame_set(f); Aw = np.array(a.matrix_world); g = np.zeros((len(BONES), 3, 3))
        for i, q in enumerate(pb): m = Aw @ np.array(q.matrix) if q else None; g[i] = C @ (m[:3, :3] / np.linalg.norm(m[:3, :3], axis=0)) if q else np.eye(3); (H.append(C @ m[:3, 3]) if i == 0 else None)
        G.append(g)
    print(name, len(G), 'frames', 'missing', [b for b, q in zip(BONES, pb) if q is None], flush=True); return np.array(G, 'f4'), np.array(H, 'f4')
if __name__ == '__main__':
    what = sys.argv[1]
    if what == 'av': [avatar(n) for n in sys.argv[2:]]
    else:
        o = {}
        for n in sys.argv[2:]: g, h = clip(n); o[n + '/G'], o[n + '/H'] = g, h
        np.savez(OUT / f'rbc_{what}.npz', **o)
