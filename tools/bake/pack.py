"""Pack the baked light for the game: work/out/*.f32 -> assets/night/"""
from pathlib import Path
import gzip, sys
import numpy as np, cv2
ROOT = Path(__file__).resolve().parents[2]; IN = ROOT / 'work/out'; OUT = ROOT / 'assets/night'; OUT.mkdir(parents=True, exist_ok=True)
N, Q, PX, PY, PZ = 2048, 512, 128, 128, 12
g = lambda f, *s: np.fromfile(IN / (f + '.f32'), '<f4').reshape(*s)
ind = g('indirect', Q, Q, 3); d = g('direct', N, N, 3); h = g('height', Q, Q); p = g('probe', PZ, PY, PX, 7)
ind = cv2.GaussianBlur(ind, (0, 0), 1.6); e = d + cv2.resize(ind, (N, N), interpolation=cv2.INTER_CUBIC); e = np.maximum(e, 0); e = cv2.GaussianBlur(e, (0, 0), .8)
GMAX = 2.2; enc = np.sqrt(np.clip(e / GMAX, 0, 1)); print('ground mean', e.mean((0, 1)).round(3), 'p99', np.percentile(e, 99).round(2), 'max', e.max().round(2))
img = (enc[::-1, :, ::-1] * 255 + .5).astype('u1'); cv2.imwrite(str(OUT / 'ground.webp'), img, [cv2.IMWRITE_WEBP_QUALITY, 90]); cv2.imwrite('/home/claude/lab/ground.jpg', cv2.resize(img, (900, 900), interpolation=cv2.INTER_AREA))
c, ax, bad = p[..., :3].copy(), p[..., 3:6].copy(), p[..., 6]
print('inside solids', (bad > .3).mean().round(3))
w = (bad < .3).astype('f'); lum = c @ np.array([.3, .59, .11], 'f')
for _ in range(6):                                             # fill cells inside walls from open neighbours
    s = np.zeros_like(c); a = np.zeros_like(ax); k = np.zeros_like(w)
    for axis in (0, 1, 2):
        for sh in (1, -1): r = np.roll(w, sh, axis); s += np.roll(c, sh, axis) * r[..., None]; a += np.roll(ax, sh, axis) * r[..., None]; k += r
    m = (w == 0) & (k > 0); c[m] = s[m] / k[m][:, None]; ax[m] = a[m] / k[m][:, None]; w[m] = 1
lum = np.maximum(c @ np.array([.3, .59, .11], 'f'), 1e-6); PMAX = .16; dirv = np.clip(ax / lum[..., None], -1, 1)
print('probe lum p50 %.4f p99 %.3f max %.3f' % (*np.percentile(lum, [50, 99]), lum.max()), 'directionality', np.linalg.norm(dirv, axis=-1).mean().round(2))
a = np.zeros((PZ, PY, PX, 4), 'u1'); b = np.zeros_like(a); a[..., :3] = np.sqrt(np.clip(c / PMAX, 0, 1)) * 255 + .5; b[..., :3] = dirv * 127 + 128
hh = cv2.resize(h, (PX * 2, PY * 2), interpolation=cv2.INTER_AREA).astype('<f4')
raw = a[..., :3].tobytes() + b[..., :3].tobytes() + hh.tobytes(); (OUT / 'volume.gz').write_bytes(gzip.compress(raw, 9, mtime=0))
print({f.name: f.stat().st_size for f in OUT.iterdir()})
v = np.concatenate([a[k, ::-1, :, 2::-1] for k in (1, 4, 8)], 1); cv2.imwrite('/home/claude/lab/vol.jpg', cv2.resize(v, None, fx=2.4, fy=2.4))
