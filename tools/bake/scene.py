"""Turn the city mesh into plain arrays for the light baker, and list the lamp heads.

python3 tools/bake/scene.py   ->  work/scene.bin, work/lamps.txt
"""
import gzip, json, re, struct
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / 'work'; WORK.mkdir(exist_ok=True)


def tables():
    s = (ROOT / 'src/data/batches.js').read_text('utf8')
    return json.loads(s[s.index('dyn]=') + 5:s.rindex(']') + 1])


def mesh():
    split, count, stat, batches, dyn = tables()
    raw = gzip.decompress((ROOT / 'assets/city.mesh.gz').read_bytes())
    v = np.frombuffer(raw[:split], dtype=np.dtype([('p', '<f4', 3), ('uv', '<i2', 2), ('nt', 'i1', 4), ('c', 'u1', 3), ('pose', 'u1')]))
    i = np.frombuffer(raw[split:split + count * 4], '<u4')
    return v, i, stat, dyn


def texture_means():
    out = np.ones((128, 3))
    for k in range(48):
        im = Image.open(ROOT / f'assets/tex/{k:02d}.{"png" if k == 19 else "jpg"}').convert('RGB').resize((32, 32), Image.BOX)
        out[k] = np.asarray(im).reshape(-1, 3).mean(0) / 255
    return out


if __name__ == '__main__':
    v, idx, stat, dyn = mesh()
    keep = np.concatenate([idx[:stat], idx[dyn['120'][0]:dyn['120'][0] + dyn['120'][1]]]).reshape(-1, 3)
    p = v['p'][keep]; T = v['nt'][keep[:, 0], 3].astype(int); c = v['c'][keep].mean(1) / 255
    lo, hi = p.min(1), p.max(1)
    near = (lo[:, 0] < 330) & (hi[:, 0] > -400) & (lo[:, 1] < 350) & (hi[:, 1] > -370)
    p, T, c = p[near], T[near], c[near]
    alb = np.clip(texture_means()[np.clip(T, 0, 127)] * c, 0, 1) ** 2.2
    alb[T == 1] *= .62
    alb = np.minimum(alb, .8)
    # lamp heads are recognised by their glass colour
    head = (T == 0) & (c[:, 0] > .985) & (c[:, 1] > .905) & (c[:, 1] < .975) & (c[:, 2] > .6) & (c[:, 2] < .81)
    mid = p.mean(1)
    pts = mid[head & (mid[:, 2] > 5.2)]
    lamps = []
    for q in pts:
        for l in lamps:
            if np.linalg.norm(l[0] / l[1] - q) < 1.0:
                l[0] += q; l[1] += 1; break
        else:
            lamps.append([q.copy(), 1])
    lamps = np.array([l[0] / l[1] for l in lamps])
    em = np.zeros_like(alb)
    em[T == 17] = np.array([.55, .22, .75]) * 1.4
    opacity = np.where((T == 19), .42, np.where(T == 18, .8, 1.0))
    skip = head & (mid[:, 2] > 5.2)          # glass does not block its own light
    p, alb, em, opacity = p[~skip], alb[~skip], em[~skip], opacity[~skip]
    # the vehicles that stand at the junction were modelled later and are not in the city mesh
    from lamps import grade
    extra = []
    for name, x, y, a in [('commandf', -56.15, 8.56, 0), ('patrolf', -46.8, 2.20, 0), ('rescuef', -37.0, 6.0, 0), ('cannonf', -32.5, -3.83, np.pi)]:
        d = np.load(WORK / f'things/{name[:-1]}.npz'); q = d['p'][d['t']]; q = q[np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1) > .004]; r = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]); q[..., :2] = q[..., :2] @ r.T + [x, y]; q[..., 2] += grade(x, y) + .01; extra.append(q)
    q = np.concatenate(extra).reshape(-1, 9); print(len(q), 'triangles of vehicles')
    rec = np.concatenate([p.reshape(-1, 9), alb, em, opacity[:, None]], 1); rec = np.concatenate([rec, np.concatenate([q, np.full((len(q), 3), .42), np.zeros((len(q), 3)), np.ones((len(q), 1))], 1)]).astype('<f4')
    with open(WORK / 'scene.bin', 'wb') as f:
        f.write(struct.pack('<I', len(rec))); f.write(rec.tobytes())
    box = (lamps[:, 0] > -190) & (lamps[:, 0] < 130) & (lamps[:, 1] > -170) & (lamps[:, 1] < 160)
    np.savetxt(WORK / 'lamps_raw.txt', lamps[box], fmt='%.3f')
    print(len(rec), 'triangles;', len(lamps), 'lamp heads,', box.sum(), 'near the junction')
    print('z', np.percentile(lamps[box][:, 2], [0, 25, 50, 75, 100]).round(2))
    inn = lamps[(lamps[:, 0] > -116) & (lamps[:, 0] < 44) & (lamps[:, 1] > -88) & (lamps[:, 1] < 72)]
    print(len(inn)); print(inn[np.argsort(inn[:, 0])].round(1).tolist())
    for t in (4, 5, 6, 13, 16, 38, 3, 33):
        m = T[~skip] == t
        print(t, m.sum(), end='; ')
