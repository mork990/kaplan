"""Police and rescue vehicles: a lofted body, painted sides, turned wheels.

python tools/things/vehicle.py  ->  work/things/<name>.npz + <name>.png + <name>.mask.png (packed by pack.py)
Metres; x forward, y left, z up, ground at 0. No real maker, badge or emblem is copied.
"""
import sys
from pathlib import Path
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
from scipy.interpolate import PchipInterpolator as Curve
ROOT = Path(__file__).resolve().parents[2]; sys.path.insert(0, str(ROOT / 'tools/people'))
from assemble import Mesh, normals, openness
OUT = ROOT / 'work/things'; OUT.mkdir(parents=True, exist_ok=True); S = 1536
# parts: 0 painted body, then plain materials
BODY, TYRE, TRIM, CHROME, DARK, BLUE_A, BLUE_B, LAMP, WHITE, RED = range(10)
FONT = '/usr/share/fonts/truetype/freefont/FreeSansBold.ttf'
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

class View:
    """a rectangle of the picture with its own metres"""
    def __init__(s, sheet, x, y, w, h, u0, v1, k, flip=False): s.sh, s.x, s.y, s.w, s.h, s.u0, s.v1, s.k, s.flip = sheet, x, y, w, h, u0, v1, k, flip
    def px(s, p):
        p = np.asarray(p, float); u = (p[..., 0] - s.u0) * s.k; u = s.w - u if s.flip else u; return np.stack([u, (s.v1 - p[..., 1]) * s.k], -1)
    def uv(s, p): q = s.px(p); return np.stack([(np.clip(q[..., 0], 1, s.w - 1) + s.x) / S, (np.clip(q[..., 1], 1, s.h - 1) + s.y) / S], -1)
    def fill(s, pts, rgb=None, rough=None, glow=None, cut=None):
        q = np.round(s.px(pts) * 16).astype(np.int32)
        if rgb is not None: cv2.fillPoly(s.sh.col[s.y:s.y + s.h, s.x:s.x + s.w], [q], tuple(float(c) for c in rgb), cv2.LINE_AA, 4)
        m = s.sh.mask[s.y:s.y + s.h, s.x:s.x + s.w]
        for ch, v in ((0, rough), (1, glow), (2, cut)):
            if v is None: continue
            t = m[..., ch].copy(); cv2.fillPoly(t, [q], float(v), cv2.LINE_AA, 4); m[..., ch] = t
    def line(s, pts, rgb, w=.006, closed=False, rough=None):
        q = np.round(s.px(pts) * 16).astype(np.int32); cv2.polylines(s.sh.col[s.y:s.y + s.h, s.x:s.x + s.w], [q], closed, tuple(float(c) for c in rgb), max(1, int(round(w * s.k))), cv2.LINE_AA, 4)
        if rough is not None: t = s.sh.mask[s.y:s.y + s.h, s.x:s.x + s.w, 0].copy(); cv2.polylines(t, [q], closed, float(rough), max(1, int(round(w * s.k))), cv2.LINE_AA, 4); s.sh.mask[s.y:s.y + s.h, s.x:s.x + s.w, 0] = t
    def soft(s, pts, amount, blur):
        """darken or lighten softly: a crease, a shadow, dirt"""
        q = np.round(s.px(pts) * 16).astype(np.int32); t = np.zeros((s.h, s.w), np.float32); cv2.fillPoly(t, [q], 1., cv2.LINE_AA, 4); t = cv2.GaussianBlur(t, (0, 0), max(.6, blur * s.k)); a = s.sh.col[s.y:s.y + s.h, s.x:s.x + s.w]; a[...] = np.clip(a * (1 + amount * t[..., None]), 0, 255)
    def text(s, at, txt, size, rgb, rough=None, wide=1.):
        """centred on `at`; Hebrew is written right to left"""
        f = ImageFont.truetype(FONT, int(size * s.k * 4 / .72)); t = txt; d = dict(direction='ltr' if any(c.isdigit() for c in txt) or txt.isascii() else 'rtl')
        if not t: return
        b = f.getbbox(t, **d); im = Image.new('L', (b[2] - b[0] + 16, b[3] - b[1] + 16)); ImageDraw.Draw(im).text((8 - b[0], 8 - b[1]), t, font=f, fill=255, **d); a = np.asarray(im.resize((max(1, int(im.width / 4 * wide)), max(1, im.height // 4)), Image.LANCZOS), float) / 255
        c = s.px(at); x0 = int(round(c[0] - a.shape[1] / 2)); y0 = int(round(c[1] - a.shape[0] / 2)); y1, x1 = max(0, y0), max(0, x0); y2, x2 = min(s.h, y0 + a.shape[0]), min(s.w, x0 + a.shape[1])
        if y2 <= y1 or x2 <= x1: return
        a = a[y1 - y0:y2 - y0, x1 - x0:x2 - x0]; r = s.sh.col[s.y + y1:s.y + y2, s.x + x1:s.x + x2]; r[...] = r * (1 - a[..., None]) + np.array(rgb, float) * a[..., None]
class Sheet:
    def __init__(s, L, H, W, k):
        s.k = k; s.col = np.full((S, S, 3), 236., np.float32); s.mask = np.zeros((S, S, 3), np.float32); s.mask[..., 0] = 70
        w, h, f = int(L * k), int(H * k), int(W * k); s.right = View(s, 0, 0, w, h, -L / 2, H, k); s.left = View(s, 0, h, w, h, -L / 2, H, k, True); s.front = View(s, w, 0, f, h, -W / 2, H, k); s.rear = View(s, w, h, f, h, -W / 2, H, k, True); s.top = View(s, 0, 2 * h, w, f, -L / 2, W / 2, k)
        s.disc = View(s, w, 2 * h, f, f, -.5, .5, f); assert w + f <= S and 2 * h + f <= S, (w, h, f)
    def sides(s): return (s.right, s.left)
def rounded(p, r, n=6):
    p = [np.asarray(q, float) for q in p]; o = []
    for i, c in enumerate(p):
        a, b = p[i - 1] - c, p[(i + 1) % len(p)] - c; la, lb = np.linalg.norm(a), np.linalg.norm(b); R = min(r if np.isscalar(r) else r[i], .48 * la, .48 * lb); a, b = c + a / la * R, c + b / lb * R
        for t in np.linspace(0, 1, n): o.append((1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * b)
    return np.array(o)
circle = lambda x, y, r, n=48, a0=0, a1=360: np.stack([x + r * np.cos(np.radians(np.linspace(a0, a1, n))), y + r * np.sin(np.radians(np.linspace(a0, a1, n)))], 1)
rect = lambda x0, y0, x1, y1: np.array([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], float)

def body(mesh, sheet, o):
    """stations along x, each one a section from the sill over the roof to the other side"""
    xr, xf = o['x']; top, belt, wide, tumble, r_ = (Curve(*zip(*o[k])) for k in ('top', 'belt', 'wide', 'tumble', 'round')); sill = Curve(*zip(*o['sill'])); rcf, rcr = o['corner']
    xs = np.unique(np.round(np.concatenate([xf - rcf * (1 - np.sin(np.linspace(0, np.pi / 2, 7))), xr + rcr * (1 - np.sin(np.linspace(0, np.pi / 2, 6))), np.linspace(xr + rcr, xf - rcf, o.get('n', 58)), [p[0] for p in o['top'][1:-1]]]), 4)); rows = []
    for x in xs:
        zt, zb, zs = float(top(x)), float(belt(x)), float(sill(x)); W = float(wide(x)); k = 1.
        if x > xf - rcf: k = 1 - rcf / W * (1 - np.sqrt(max(0, 1 - ((x - (xf - rcf)) / rcf) ** 2)))
        if x < xr + rcr: k = 1 - rcr / W * (1 - np.sqrt(max(0, 1 - ((xr + rcr - x) / rcr) ** 2)))
        r = float(r_(x)); zb = min(zb, zt - r * 1.05); lean = float(tumble(x)); we = lambda z: W - lean * max(0, z - zb) ** 1.25 - .05 * smooth(zb - .25, zs, z) * 1.0
        side = [(we(zs) - .10, zs - .015), (we(zs) - .035, zs - .012), (we(zs) - .004, zs + .03)] + [(we(z), z) for z in np.linspace(zs + .09, zb - .02, 9)] + [(we(z), z) for z in np.linspace(zb + .015, zt - r, 7)]
        wr = we(zt - r); arc = [(wr - r * (1 - np.cos(a)) * 1.25, zt - r + r * np.sin(a)) for a in np.linspace(0, np.pi / 2, 8)[1:]]; w1 = arc[-1][0]; crown = o['crown']
        roof = [(w1 * t, zt + crown * (1 - t * t)) for t in (.8, .55, .28, 0.)]; half = np.array(side + arc + roof); half[:, 0] *= k; rows.append(np.concatenate([np.c_[np.full(len(half), x), half[:, 0], half[:, 1]], np.c_[np.full(len(half) - 1, x), -half[-2::-1, 0], half[-2::-1, 1]]]))
    V = np.array(rows); n, m = V.shape[:2]; nside = 19 + 7
    grid = np.arange(n * m).reshape(n, m); f = [np.stack([grid[:-1, :-1], grid[1:, :-1], grid[1:, 1:], grid[:-1, 1:]], -1).reshape(-1, 4)]; P = [V.reshape(-1, 3)]; cnt = n * m
    for e, idx in ((0, 0), (1, n - 1)):                                   # close both ends with a net between the two sides
        K = 14; L = V[idx, :(m + 1) // 2]; R = V[idx, ::-1][:(m + 1) // 2]; t = np.linspace(0, 1, K)[None, :, None]; G = L[:, None] * (1 - t) + R[:, None] * t; h = len(L); g = np.arange(h * K).reshape(h, K) + cnt; g[:, 0] = grid[idx, :h]; g[:, -1] = grid[idx, ::-1][:h]; P.append(G.reshape(-1, 3)); cnt += h * K; q = np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1]], -1).reshape(-1, 4); f.append(q if e else q[:, ::-1])
    P = np.concatenate(P); f = np.concatenate(f); W0 = max(p[1] for p in o['wide'])
    # both faces are bowed in plan and shaped in profile
    nf, nr = smooth(xf - .85, xf, P[:, 0]), smooth(xr + .6, xr, P[:, 0]); lf, lr = Curve(*zip(*o['nose'])), Curve(*zip(*o['tail'])); y = np.abs(P[:, 1]) / W0
    P[:, 0] += -nf * (o['bow'][0] * y ** 2.3) - nf ** 2 * lf(P[:, 2]) + nr * (o['bow'][1] * y ** 2.3) + nr ** 2 * lr(P[:, 2]); N = normals(P, f)
    fn = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]) + np.cross(P[f[:, 2]] - P[f[:, 0]], P[f[:, 3]] - P[f[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-9)
    c = P[f].mean(1); out = np.sum(fn * (c - [0, 0, 1.]), 1) ; 
    if np.median(np.sign(out)) < 0: f = f[:, ::-1]; fn = -fn; N = -N
    pick = np.where(fn[:, 0] > o['split'][0], 0, np.where(fn[:, 0] < -o['split'][1], 1, np.where(np.abs(fn[:, 1]) > np.abs(fn[:, 2]) * .75, np.where(fn[:, 1] < 0, 2, 3), 4))); s = sheet
    for k, (view, a, b) in enumerate(((s.front, 1, 2), (s.rear, 1, 2), (s.right, 0, 2), (s.left, 0, 2), (s.top, 0, 1))):
        q = f[pick == k]
        if len(q): mesh.add(P, N, q, view.uv(P[:, [a, b]]), q, np.zeros((len(P), 1)), BODY)
    return P
def solid(mesh, P, f, part, uv=None, flat=False):
    P = np.asarray(P, float); f = np.asarray(f)
    if flat: P = P[f].reshape(-1, 3); f = np.arange(len(P)).reshape(-1, f.shape[1])
    N = normals(P, f); uv = np.zeros((len(P), 2)) if uv is None else uv; mesh.add(P, N, f, uv, f, np.zeros((len(P), 1)), part)
def box(mesh, c, s, part, r=.012, uv=None, tilt=None):
    """box with rounded edges"""
    a = np.linspace(-1, 1, 2); g = []; s = np.array(s) / 2; r = min(r, .45 * s.min() * 2 / 2 * 1.9 if s.min() > 0 else r); k = 3; V, F = [], []
    for ax in range(3):
        for sg in (-1, 1):
            u, v = (ax + 1) % 3, (ax + 2) % 3; t = np.concatenate([np.linspace(0, 1, k) * r, 1 - np.linspace(1, 0, k) * r]) if False else None
            pu = np.r_[-s[u], -s[u] + r, s[u] - r, s[u]]; pv = np.r_[-s[v], -s[v] + r, s[v] - r, s[v]]; base = len(V)
            for i in range(4):
                for j in range(4): q = np.zeros(3); q[ax] = sg * s[ax]; q[u] = pu[i]; q[v] = pv[j]; V.append(q)
            for i in range(3):
                for j in range(3): w = [base + i * 4 + j, base + (i + 1) * 4 + j, base + (i + 1) * 4 + j + 1, base + i * 4 + j + 1]; F.append(w if sg > 0 else w[::-1])
    V = np.array(V); core = np.clip(V, -(s - r), s - r); d = V - core; l = np.linalg.norm(d, axis=1, keepdims=True); V = core + d / np.maximum(l, 1e-9) * np.minimum(l, r); N = d / np.maximum(l, 1e-9)
    if tilt is not None: V = V @ tilt.T; N = N @ tilt.T
    mesh.add(V + c, N, np.array(F), np.zeros((len(V), 2)) if uv is None else uv, np.array(F), np.zeros((len(V), 1)), part)
def lathe(mesh, c, prof, part, seg=36, axis=1, uv=None):
    """prof: (radius, along) turned about the y axis"""
    a = np.linspace(0, 2 * np.pi, seg + 1); V = np.array([[r * np.cos(t), y, r * np.sin(t)] for r, y in prof for t in a]); n = seg + 1; f = np.array([[i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1] for i in range(len(prof) - 1) for j in range(seg)]); N = normals(V, f); N[::n] = N[n - 1::n] = N[::n] + N[n - 1::n]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); mesh.add(V + c, N, f, np.zeros((len(V), 2)) if uv is None else uv(V), f, np.zeros((len(V), 1)), part)
def wheel(mesh, sheet, x, y, R, w, side):
    """side: +1 left, -1 right; the rim is a dished disc carrying the painted spokes"""
    s = side; rim = R * .66; t = [(rim * .97, -.5), (rim, -.5), (R * .90, -.5), (R * .97, -.40), (R, -.28), (R, .28), (R * .985, .40), (R * .93, .485), (R * .84, .52), (rim * 1.03, .49), (rim, .45), (rim * .97, .40)]
    prof = [(r, y_ * w * s) for r, y_ in t]; lathe(mesh, np.array([x, y, R]), prof if s > 0 else prof[::-1], TYRE, 40)
    uv = lambda V: sheet.disc.uv(np.stack([V[:, 0] / rim * .5, V[:, 2] / rim * .5], 1)); d = [(rim * .985, .40), (rim * .93, .37), (rim * .86, .30), (rim * .55, .33), (rim * .22, .36), (.001, .37)]; prof = [(r, y_ * w * s) for r, y_ in d]; lathe(mesh, np.array([x, y, R]), prof if s > 0 else prof[::-1], BODY, 40, uv=uv)
def well(mesh, x, y, R, z0, depth, side):
    a = np.radians(np.linspace(-20, 200, 22)); r = R; P = np.array([[x + r * np.cos(t), y - side * d, z0 + r * np.sin(t)] for d in (0, depth) for t in a]); n = len(a); f = np.array([[j, j + 1, n + j + 1, n + j] for j in range(n - 1)]); solid(mesh, P, f if side < 0 else f[:, ::-1], DARK)
    Q = np.array([[x + r * np.cos(t), y - side * depth, z0 + r * np.sin(t)] for t in a] + [[x, y - side * depth, z0]]); solid(mesh, Q, np.array([[j, j + 1, n, -1] for j in range(n - 1)]) if side > 0 else np.array([[j + 1, j, n, -1] for j in range(n - 1)]), DARK)
def lip(mesh, x, y, R, z0, side, part, th=.030, out=.018):
    """the lip of the wheel arch"""
    a = np.radians(np.linspace(-12, 192, 30)); pr = [(0, -.02), (0, out), (th * .5, out * 1.2), (th, out * .7), (th * 1.1, -.012)]; P = np.array([[x + (R + e) * np.cos(t), y + side * o_, z0 + (R + e) * np.sin(t)] for e, o_ in pr for t in a]); n = len(a); f = np.array([[i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j] for i in range(len(pr) - 1) for j in range(n - 1)]); solid(mesh, P, f if side > 0 else f[:, ::-1], part)
def lightbar(mesh, x, z, w, sloped=0):
    box(mesh, [x, 0, z + .018], [.24, w * .98, .036], DARK, .010); box(mesh, [x, 0, z + .066], [.20, .20, .060], WHITE, .018)
    for s in (-1, 1):
        for i in range(3): box(mesh, [x, s * (.115 + (i + .5) * (w / 2 - .115) / 3), z + .070], [.262 - .012 * i, (w / 2 - .115) / 3 - .006, .078], BLUE_A if (i + (s > 0)) % 2 else BLUE_B, .024)
    for s in (-1, 1): box(mesh, [x, s * w * .34, z - .015], [.10, .05, .05], TRIM, .008)
def mirror(mesh, x, y, z, h, side, part):
    box(mesh, [x, y + side * .13, z + h * .5], [.11, .19, h], part, .045); box(mesh, [x - .052, y + side * .13, z + h * .5], [.012, .155, h * .82], CHROME, .010); box(mesh, [x + .02, y + side * .035, z + h * .22], [.06, .10, .045], TRIM, .012)
INK, NAVY, SKY, RED_, ORANGE = (18, 19, 21), (22, 52, 126), (78, 150, 214), (176, 30, 34), (226, 86, 28)
def rim_paint(s, spokes, light=(150, 153, 158)):
    d = s.disc; d.fill(circle(0, 0, .5), (22, 23, 25), 190); d.fill(circle(0, 0, .492), light, 60); d.fill(circle(0, 0, .455), (16, 17, 18), 210)
    for i in range(spokes):
        a = 90 + i * 360 / spokes; q = np.array([[-.052, .05], [.052, .05], [.074, .465], [-.074, .465]]); c, n = np.cos(np.radians(a - 90)), np.sin(np.radians(a - 90)); R = np.array([[c, n], [-n, c]]); d.fill(q @ R, light, 60); d.fill((q * [.34, 1] + [0, .02]) @ R, tuple(.55 * k for k in light), 90)
    d.fill(circle(0, 0, .13), light, 60); d.fill(circle(0, 0, .072), (32, 33, 36), 90)
    for i in range(5): a = np.radians(54 + 72 * i); d.fill(circle(.098 * np.cos(a), .098 * np.sin(a), .013), (40, 41, 44), 90)
def plate_il(v, x, z, txt, w=.52, h=.112, bg=(196, 22, 30), ink=(245, 245, 242)):
    v.fill(rounded(rect(x - w / 2, z - h / 2, x + w / 2, z + h / 2), .012), (20, 20, 22), 150); v.fill(rounded(rect(x - w / 2 + .006, z - h / 2 + .006, x + w / 2 - .006, z + h / 2 - .006), .009), bg, 110); v.text((x, z), txt, h * .60, ink, wide=min(1.02, 8.6 / len(txt)))
def glass(v, pts, r=.05, seats=()):
    v.fill(rounded(pts, r), (9, 11, 13), 14)
    for p in seats: v.fill(rounded(p, .06), (19, 20, 22), 14)
def gap(v, pts, closed=False, w=.007): v.line(np.asarray(pts) + [0, -.006], (250, 250, 250), w * .8, closed); v.line(pts, (30, 32, 35), w, closed)
def lamp(v, pts, kind, r=.03):
    c, g = {'head': ((226, 232, 238), 200), 'drl': ((255, 255, 255), 255), 'tail': ((170, 10, 12), 120), 'amber': ((228, 120, 20), 0), 'rev': ((205, 208, 210), 0), 'stop': ((210, 16, 16), 190)}[kind]; v.fill(rounded(pts, r), c, 24, g)
def finish(name, mesh, sheet, extra=None):
    m = mesh.done(); p, t = m['p'], m['t']; g = np.array([[-9, -9, 0], [9, -9, 0], [9, 9, 0], [-9, -9, 0], [9, 9, 0], [-9, 9, 0]], '<f4').reshape(2, 9); ao = np.clip(openness(np.concatenate([p[t].reshape(-1, 9), g]), p + m['n'] * .004, m['n'], 1.3, 128) * 1.12, 0, 1); keep = np.linalg.norm(np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]), axis=1) > 1e-9
    np.savez_compressed(OUT / f'{name}.npz', p=p, n=m['n'], uv=m['uv'], part=m['part'], ao=ao, t=t[keep]); Image.fromarray(np.clip(sheet.col, 0, 255).astype(np.uint8)).save(OUT / f'{name}.png'); Image.fromarray(np.clip(sheet.mask, 0, 255).astype(np.uint8)).save(OUT / f'{name}.mask.png'); print(name, len(p), 'verts', keep.sum(), 'tris', 'box', p.min(0).round(2), p.max(0).round(2))

# ------------------------------------------------------------------ the high van: mobile command post, ambulance
def van(name, livery):
    L, H, W = 6.3, 2.95, 2.3; s = Sheet(L, H, W, 171); m = Mesh(); xf, xr = 2.98, -2.95; ax_f, ax_r, R, w = 1.98, -1.68, .345, .235; Y = .985
    o = dict(x=(xr, xf), top=[(xr, 2.62), (-2.6, 2.70), (-1.5, 2.735), (.55, 2.735), (.95, 2.69), (1.22, 2.56), (1.50, 2.27), (1.86, 1.80), (2.12, 1.46), (2.22, 1.385), (2.55, 1.30), (2.80, 1.20), (2.90, 1.13), (xf, 1.02)], belt=[(xr, 1.22), (1.2, 1.22), (2.0, 1.16), (2.6, 1.02), (xf, .90)], wide=[(xr, Y), (1.4, Y), (2.2, .965), (xf, .93)], tumble=[(xr, .085), (1., .085), (1.7, .15), (xf, .15)], round=[(xr, .10), (.9, .12), (1.3, .13), (2., .07), (2.3, .06), (xf, .06)], sill=[(xr, .42), (-2.55, .36), (-2.3, .34), (2.2, .34), (2.6, .27), (xf, .25)], corner=(.24, .07), crown=.035, bow=(.20, .015), nose=[(0, .06), (.25, .03), (.45, 0), (.62, .0), (.72, .045), (1.0, .075), (1.2, .10), (3, .1)], tail=[(0, .10), (.35, .05), (.55, 0), (.62, .035), (1.3, .03), (2.3, .05), (3, .10)], split=(.46, .62))
    body(m, s, o)
    for v in s.sides():
        # glass, doors, gaps
        glass(v, [(1.98, 1.36), (1.96, 1.44), (1.40, 2.14), (.86, 2.16), (.86, 1.30), (1.72, 1.30)], .05, [rect(.95, 1.32, 1.16, 1.78)]); v.fill(rounded([(2.30, 1.335), (2.03, 1.355), (2.0, 1.46), (2.06, 1.47)], .02), (14, 15, 16), 60)
        gap(v, rounded([(.78, .40), (.78, 2.24), (1.42, 2.24), (2.06, 1.46), (2.10, 1.0), (1.60, .72), (1.52, .40)], .05), True); gap(v, rounded([(-.62, .40), (-.62, 2.42), (.70, 2.42), (.70, .40)], .05), True); gap(v, [(-2.9, 2.44), (.6, 2.44)], w=.005)
        if livery == 'command': glass(v, [(-.50, 1.42), (-.50, 2.12), (.58, 2.12), (.58, 1.42)], .06); glass(v, [(-1.95, 1.42), (-1.95, 2.12), (-.82, 2.12), (-.82, 1.42)], .06)
        else: v.fill(rounded(rect(-.50, 1.42, .58, 2.12), .06), (196, 203, 206), 60)
        for x_ in (.90, .62): v.fill(rounded(rect(x_ - .09, 1.08, x_ + .09, 1.13), .02), (32, 33, 35), 140)
        v.fill(rounded([(-2.93, .34), (-2.93, .52), (-2.3, .52), (-2.2, .34)], .02), (34, 35, 37), 185); v.fill(rounded(rect(-1.2, .34, 1.5, .44), .02), (34, 35, 37), 185); v.fill(rounded([(2.42, .24), (2.52, .50), (3.05, .58), (3.05, .24)], .03), (34, 35, 37), 185)
        v.line([(-2.9, 1.26), (.72, 1.26)], (196, 199, 202), .02); v.soft(rect(-2.9, 1.18, 2.1, 1.235), -.14, .03); v.soft(rect(-2.95, .30, 3., .62), -.20, .12); v.fill(rounded(rect(-2.52, .60, -1.9 + .02, .605), .001), (190, 190, 190))
        v.line([(-2.55, 1.30), (-.66, 1.30)], (120, 122, 125), .012); v.fill(rounded(rect(-2.30, 1.05, -2.08, 1.25), .04), (226, 226, 225), 70); v.line(rounded(rect(-2.30, 1.05, -2.08, 1.25), .04), (120, 122, 125), .005, True)
        if livery == 'command':
            v.fill([(-2.94, .74), (2.35, .74), (2.60, .98), (2.50, 1.02), (-2.94, 1.02)], NAVY, 60); v.fill([(-2.94, .685), (2.30, .685), (2.33, .72), (-2.94, .72)], SKY, 60); v.text((-.95 if v.flip else -1.0, .88), 'משטרה', .185, (245, 246, 248)); v.text((1.25, .88), 'POLICE', .125, (245, 246, 248)); v.text((.04, 2.27), 'חפ״ק נייד', .13, NAVY)
        else:
            v.fill([(-2.94, .70), (2.2, .70), (2.52, 1.02), (-2.94, 1.02)], ORANGE, 60)
            for i in range(17): x_ = -2.9 + i * .30; v.fill([(x_, .60), (x_ + .15, .60), (x_ + .19, .68), (x_ + .04, .68)], RED_, 60)
            v.text((-1.35, 1.72), 'אמבולנס', .30, RED_); v.text((-1.35, .86), 'AMBULANCE', .15, (250, 250, 248)); v.text((1.28, .86), '101', .20, (250, 250, 248))
        gap(v, rounded([(.78, .40), (.78, 1.28)], .001), w=.006); gap(v, [(.70, .42), (.70, 1.3)], w=.006); gap(v, [(-.62, .42), (-.62, 1.3)], w=.006)
        for x_ in (.90, .62): v.fill(rounded(rect(x_ - .09, 1.08, x_ + .09, 1.13), .02), (32, 33, 35), 140)
        lamp(v, [(2.52, .95), (2.62, 1.16), (2.80, 1.12), (3.0, .94), (3.0, .80), (2.70, .82)], 'head', .04); lamp(v, rect(1.62, .86, 1.70, .90), 'amber', .01); lamp(v, rect(-2.96, 1.35, -2.90, 1.85), 'tail', .01)
        for x_ in (ax_f, ax_r): v.fill(circle(x_, R, R + .062), (10, 10, 11), 220, cut=255); v.fill(rect(x_ - R - .062, 0, x_ + R + .062, R), cut=255)
    f = s.front; f.fill(rounded([(-.80, 1.46), (-.66, 2.36), (.66, 2.36), (.80, 1.46)], .10), (9, 11, 13), 14); f.fill(rounded([(-.90, 1.375), (-.80, 1.47), (.80, 1.47), (.90, 1.375)], .03), (16, 17, 18), 170)
    for sx in (-1, 1): f.line([(sx * .08 - .1, 1.44), (sx * .42 + .12, 1.54)], (8, 8, 9), .020, rough=200)
    f.text((0, 1.255), 'משטרה' if livery == 'command' else 'אמבולנס', .11, NAVY if livery == 'command' else RED_); f.fill(rounded([(-.60, .74), (-.52, 1.06), (.52, 1.06), (.60, .74)], .05), (20, 21, 23), 150)
    for i in range(4): f.fill(rounded(rect(-.52, .785 + i * .066, .52, .805 + i * .066), .006), (120, 124, 128), 50)
    f.fill(circle(0, .91, .075), (150, 153, 157), 40); f.fill(circle(0, .91, .055), (30, 31, 33), 60); f.fill(rounded([(-1.0, .22), (-1.0, .60), (-.62, .66), (.62, .66), (1.0, .60), (1.0, .22)], .05), (36, 37, 39), 185); f.fill(rounded(rect(-.50, .28, .50, .43), .03), (10, 10, 11), 200)
    for sx in (-1, 1): lamp(f, [(sx * .66, .80), (sx * .62, 1.02), (sx * .84, 1.14), (sx * .96, 1.02), (sx * .95, .82)], 'head', .05); f.fill(circle(sx * .77, .93, .060), (90, 95, 100), 20, 60); f.fill(circle(sx * .77, .93, .042), (255, 255, 255), 10, 255); f.fill(circle(sx * .80, .45, .05), (190, 195, 200), 30, 30)
    plate_il(f, 0, .535, '27 · 614 מ' if livery == 'command' else '418 · 52 · 701', bg=(196, 22, 30) if livery == 'command' else (240, 196, 24), ink=(245, 245, 242) if livery == 'command' else (20, 20, 20))
    r = s.rear; r.fill(rounded([(-.90, .34), (-.90, .52), (.90, .52), (.90, .34)], .03), (34, 35, 37), 185); gap(r, [(0, .56), (0, 2.50)]); gap(r, rounded(rect(-.86, .56, .86, 2.52), .06), True)
    for sx in (-1, 1): glass(r, [(sx * .10, 1.45), (sx * .10, 2.12), (sx * .72, 2.12), (sx * .76, 1.45)], .06); lamp(r, rect(sx * .885 - .055, 1.34, sx * .885 + .055, 1.86), 'tail', .02); lamp(r, rect(sx * .885 - .05, 1.36, sx * .885 + .05, 1.46), 'amber', .01); lamp(r, rect(sx * .885 - .05, 1.48, sx * .885 + .05, 1.56), 'rev', .01); r.fill(rounded(rect(sx * .05 - .02, 1.02, sx * .05 + .02, 1.24), .01), (32, 33, 35), 140)
    lamp(r, rect(-.16, 2.54, .16, 2.57), 'stop', .008); r.text((0, 1.32) if livery == 'command' else (0, 1.31), '', .1, NAVY)
    if livery == 'command': r.fill(rect(-.86, .74, .86, .98), NAVY, 60); r.text((-.44, .86), 'POLICE', .11, (245, 246, 248)); r.text((.44, .86), 'משטרה', .14, (245, 246, 248)); r.fill(rect(-.86, .69, .86, .72), SKY)
    else: r.fill(rect(-.86, .72, .86, 1.02), ORANGE, 60); r.text((0, .87), 'אמבולנס', .17, (250, 250, 248)); r.text((.42, 1.20), '101', .15, RED_)
    plate_il(r, .42, .635, '27 · 614 מ' if livery == 'command' else '418 · 52 · 701', bg=(196, 22, 30) if livery == 'command' else (240, 196, 24), ink=(245, 245, 242) if livery == 'command' else (20, 20, 20))
    t = s.top; t.fill(rect(2.0, -.82, 2.24, .82), (22, 23, 24), 150)
    for i in range(6): t.soft(rect(-2.7, -.74 + i * .29, .5, -.70 + i * .29), -.18, .008)
    gap(t, rounded([(2.24, -.86), (2.24, .86), (2.86, .74), (2.86, -.74)], .10), True); t.text((-1.6, 0), '', .3, NAVY); rim_paint(s, 7, (168, 170, 173))
    for x_ in (ax_f, ax_r):
        for sd in (-1, 1): wheel(m, s, x_, sd * (Y - .135), R, w, sd); well(m, x_, sd * (Y - .012), R + .07, R, .42, sd); lip(m, x_, sd * (Y - .036), R + .058, R, sd, TRIM, .024, .016)
    box(m, [-.1, 0, .30], [5.2, 1.6, .14], DARK, .03)
    for sd in (-1, 1): mirror(m, 1.70, sd * .955, 1.36, .30, sd, TRIM); box(m, [.05, sd * (Y - .005), .30], [1.0, .10, .05], TRIM, .02)
    if livery == 'command':
        lightbar(m, .72, 2.775, 1.42); box(m, [-1.55, 0, 2.80], [.70, .90, .11], WHITE, .04); box(m, [-2.35, .48, 2.80], [.24, .24, .10], WHITE, .03)
        for x_, y_, h_ in ((-.35, .55, 1.0), (-.6, -.6, .7), (-2.6, -.6, 1.25)): lathe_up(m, [x_, y_, 2.73], h_)
        box(m, [-1.55, -.99, 2.42], [2.2, .10, .11], WHITE, .03)
    else:
        lightbar(m, .72, 2.775, 1.42); box(m, [-2.55, 0, 2.77], [.16, 1.10, .09], BLUE_A, .03); box(m, [-1.1, 0, 2.79], [.60, .60, .09], WHITE, .03)
    finish(name, m, s)
def lathe_up(m, at, h):
    a = np.linspace(0, 2 * np.pi, 7); P = np.array([[r * np.cos(t), r * np.sin(t), z] for z, r in ((0, .022), (.05, .02), (.06, .006), (h, .003)) for t in a]) + at; n = 7; solid(m, P, np.array([[i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j] for i in range(3) for j in range(6)]), DARK)

# ------------------------------------------------------------------ patrol car: a tall estate
def patrol():
    L, H, W = 4.9, 1.85, 2.1; s = Sheet(L, H, W, 218); m = Mesh(); xf, xr = 2.34, -2.33; ax_f, ax_r, R, w = 1.42, -1.38, .355, .235; Y = .925
    o = dict(x=(xr, xf), top=[(xr, 1.02), (-2.26, 1.10), (-2.16, 1.24), (-1.98, 1.50), (-1.86, 1.585), (-1.5, 1.64), (-.6, 1.685), (.10, 1.665), (.42, 1.585), (.80, 1.36), (1.14, 1.135), (1.24, 1.085), (1.6, 1.035), (2.0, .965), (2.2, .885), (xf, .80)], belt=[(xr, .97), (-1.6, 1.02), (0, .985), (1.0, .94), (1.6, .86), (xf, .72)], wide=[(xr, .87), (-1.7, .915), (-.6, Y), (.9, Y), (1.7, .905), (xf, .85)], tumble=[(xr, .30), (-1.4, .34), (.4, .34), (1.1, .30), (xf, .2)], round=[(xr, .05), (-1.9, .07), (-1.4, .085), (.2, .085), (.7, .06), (1.2, .05), (xf, .07)], sill=[(xr, .36), (-1.95, .28), (-1.7, .235), (1.7, .235), (2.0, .22), (xf, .24)], corner=(.34, .22), crown=.020, bow=(.22, .10), nose=[(0, .10), (.22, .05), (.40, .0), (.56, 0), (.70, .035), (.95, .09), (2, .1)], tail=[(0, .12), (.32, .05), (.50, 0), (.62, .0), (.72, .045), (1.05, .05), (1.6, .08), (2, .1)], split=(.50, .52), n=66)
    body(m, s, o)
    for v in s.sides():
        v.fill(rounded([(-2.02, 1.09), (-1.74, 1.465), (-1.46, 1.525), (-.6, 1.575), (.10, 1.555), (.38, 1.475), (.86, 1.165), (1.02, 1.025), (.6, 1.02), (-1.3, 1.055)], [.03, .05, .05, .05, .05, .05, .03, .02, .02, .04]), (15, 16, 17), 60)
        glass(v, [(.92, 1.05), (.80, 1.165), (.36, 1.445), (.12, 1.52), (.06, 1.045)], .025, [rect(.10, 1.06, .26, 1.32)]); glass(v, [(-.02, 1.045), (.02, 1.525), (-.62, 1.545), (-.88, 1.535), (-.86, 1.06)], .025, [rect(-.80, 1.075, -.62, 1.34)]); glass(v, [(-.98, 1.065), (-1.0, 1.525), (-1.46, 1.495), (-1.70, 1.435), (-1.93, 1.10)], .025)
        v.line([(-2.0, 1.075), (-1.3, 1.045), (.6, 1.012), (1.0, 1.015)], (150, 153, 157), .014, rough=40)
        gap(v, rounded([(1.02, .30), (1.08, .62), (1.05, 1.0), (.98, 1.03)], .06)); gap(v, [(1.02, .30), (.10, .27)]); gap(v, rounded([(.02, 1.55), (.0, 1.0), (.03, .27)], .05)); gap(v, rounded([(-.93, 1.55), (-.90, 1.06), (-.98, .74), (-.88, .52), (-.80, .28)], .08)); gap(v, [(-.8, .28), (.03, .27)]); gap(v, rounded([(1.16, 1.03), (1.6, .955), (2.02, .86)], .1), w=.006)
        v.soft([(-2.1, .845), (1.9, .80), (1.9, .775), (-2.1, .82)], -.20, .016); v.soft([(-2.1, .885), (1.9, .84), (1.9, .815), (-2.1, .86)], .05, .012); v.soft([(-.9, .47), (.95, .44), (.95, .40), (-.9, .43)], -.22, .02); v.soft(rect(-2.4, .2, 2.4, .42), -.16, .10)
        v.fill([(-2.30, .60), (1.98, .535), (2.10, .67), (-2.30, .765)], NAVY, 60); v.fill([(-2.30, .565), (1.96, .502), (1.975, .522), (-2.30, .588)], SKY, 60); v.text((-.42, .672), 'משטרה', .118, (245, 246, 248)); v.text((.56, .640), 'POLICE', .080, (245, 246, 248)); v.text((-1.86, .69), '100', .085, (245, 246, 248))
        gap(v, [(1.055, .53), (1.075, .70)], w=.006); gap(v, [(.015, .55), (.005, .73)], w=.006); gap(v, [(-.885, .56), (-.965, .72)], w=.006)
        for x_ in (.17, -.76): v.fill(rounded(rect(x_ - .10, .885, x_ + .10, .925), .018), (225, 226, 227), 50); v.soft(rect(x_ - .10, .868, x_ + .10, .884), -.35, .008)
        v.fill([(-.95, .20), (-.98, .33), (1.0, .315), (1.0, .20)], (30, 31, 33), 185); v.fill(rounded([(-2.4, .30), (-2.4, .46), (-1.80, .44), (-1.76, .24)], .02), (30, 31, 33), 185); v.fill(rounded([(2.4, .20), (2.4, .38), (1.86, .36), (1.80, .20)], .02), (30, 31, 33), 185)
        lamp(v, [(1.84, .82), (1.95, .895), (2.22, .82), (2.36, .74), (2.36, .665), (2.05, .70)], 'head', .025); lamp(v, [(-2.36, .82), (-2.36, 1.0), (-1.93, .97), (-1.88, .90), (-2.02, .83)], 'tail', .03); v.fill(rounded(rect(-1.70, .80, -1.54, .96), .03), (233, 233, 232), 70); v.line(rounded(rect(-1.70, .80, -1.54, .96), .03), (110, 112, 115), .005, True)
        for x_ in (ax_f, ax_r): v.fill(circle(x_, R, R + .098), (30, 31, 33), 185); v.fill(circle(x_, R, R + .052), (10, 10, 11), 220, cut=255); v.fill(rect(x_ - R - .052, 0, x_ + R + .052, R), cut=255)
    f = s.front; f.fill(rounded([(-.77, 1.095), (-.60, 1.60), (.60, 1.60), (.77, 1.095)], .08), (9, 11, 13), 14)
    for sx in (-1, 1): f.line([(sx * .05, 1.115), (sx * .05 + .44, 1.165)], (8, 8, 9), .016, rough=200)
    f.fill(rounded([(-.50, .60), (-.56, .80), (.56, .80), (.50, .60)], .04), (150, 153, 157), 40); f.fill(rounded([(-.475, .615), (-.53, .785), (.53, .785), (.475, .615)], .035), (13, 14, 15), 150)
    for i in range(13): x_ = -.44 + i * .0733; f.fill(rect(x_ - .008, .62, x_ + .008, .78), (70, 72, 75), 60)
    f.fill(circle(0, .845, .042), (150, 153, 157), 40); f.fill(circle(0, .845, .030), (40, 41, 44), 60); f.fill(rounded([(-.88, .20), (-.88, .37), (-.60, .42), (.60, .42), (.88, .37), (.88, .20)], .04), (30, 31, 33), 185); f.fill(rounded(rect(-.52, .255, .52, .385), .03), (9, 9, 10), 200); f.line([(-.6, .235), (.6, .235)], (140, 142, 145), .018)
    for sx in (-1, 1): lamp(f, [(sx * .56, .70), (sx * .57, .80), (sx * .80, .86), (sx * .90, .84), (sx * .90, .72)], 'head', .025); f.fill(circle(sx * .68, .765, .034), (255, 255, 255), 10, 255); f.fill(circle(sx * .79, .785, .028), (255, 255, 255), 10, 235); lamp(f, [(sx * .57, .690), (sx * .57, .702), (sx * .90, .712), (sx * .90, .700)], 'drl', .004); f.fill(circle(sx * .72, .315, .042), (190, 195, 200), 30, 20)
    plate_il(f, 0, .505, '31 · 207 מ', .50, .108)
    r = s.rear; r.fill(rounded([(-.60, 1.20), (-.50, 1.55), (.50, 1.55), (.60, 1.20)], .05), (9, 11, 13), 14); r.line([(-.04, 1.215), (.34, 1.28)], (8, 8, 9), .014); gap(r, rounded([(-.66, .56), (-.72, 1.02), (-.60, 1.60), (.60, 1.60), (.72, 1.02), (.66, .56)], .05), True); r.fill(rounded(rect(-.9, .22, .9, .48), .03), (30, 31, 33), 185); r.fill(rounded(rect(-.36, .24, .36, .34), .02), (110, 112, 115), 90)
    for sx in (-1, 1): lamp(r, [(sx * .46, .86), (sx * .47, .98), (sx * .90, 1.0), (sx * .90, .82), (sx * .62, .84)], 'tail', .025); lamp(r, [(sx * .50, .915), (sx * .50, .945), (sx * .88, .955), (sx * .88, .925)], 'stop', .008); lamp(r, [(sx * .66, .845), (sx * .66, .885), (sx * .82, .885), (sx * .82, .845)], 'amber', .006); r.fill(rounded(rect(sx * .72 - .09, .425, sx * .72 + .09, .455), .008), (150, 20, 22), 60)
    lamp(r, rect(-.14, 1.615, .14, 1.64), 'stop', .006); plate_il(r, 0, .755, '31 · 207 מ', .50, .108); r.fill(rounded(rect(-.30, .825, .30, .845), .008), (150, 153, 157), 40); r.text((0, 1.09), 'משטרה', .085, NAVY)
    t = s.top; gap(t, rounded([(1.20, -.80), (1.20, .80), (2.04, .70), (2.04, -.70)], .12), True)
    for sx in (-1, 1): t.soft([(1.24, sx * .52), (2.0, sx * .46), (2.0, sx * .42), (1.24, sx * .48)], -.12, .02)
    t.text((-1.05, 0), '207', .34, NAVY); rim_paint(s, 5)
    for x_ in (ax_f, ax_r):
        for sd in (-1, 1): wheel(m, s, x_, sd * (Y - .150), R, w, sd); well(m, x_, sd * (Y - .03), R + .06, R, .36, sd); lip(m, x_, sd * (Y - .055), R + .048, R, sd, TRIM, .030, .020)
    box(m, [0, 0, .26], [4.0, 1.5, .12], DARK, .03)
    for sd in (-1, 1): mirror(m, .74, sd * .84, 1.015, .15, sd, WHITE); box(m, [-.72, sd * .565, 1.700], [1.9, .035, .030], TRIM, .012); [box(m, [x_, sd * .565, 1.682], [.10, .035, .04], TRIM, .01) for x_ in (-1.6, .16)]
    lightbar(m, -.10, 1.712, 1.16); lathe_up(m, [-1.55, .25, 1.66], .55); finish('patrol', m, s)
# ------------------------------------------------------------------ ordinary cars, painted light grey here and coloured by the game
CAR = dict(
    hatch=dict(size=(4.2, 1.60, 1.95), k=248, x=(-1.95, 1.96), axle=(1.24, -1.29), R=.312, Y=.862, spokes=5, plate='58 · 214 · 73', crown=.018, corner=(.36, .26), bow=(.24, .12),
        top=[(-1.95, .93), (-1.91, 1.04), (-1.82, 1.20), (-1.68, 1.33), (-1.50, 1.405), (-1.05, 1.450), (-.35, 1.468), (.12, 1.445), (.42, 1.365), (.80, 1.150), (1.08, .985), (1.18, .945), (1.45, .895), (1.70, .825), (1.85, .74), (1.96, .64)], belt=[(-1.95, .88), (-1.3, .945), (-.2, .905), (.9, .855), (1.4, .77), (1.96, .57)],
        wide=[(-1.95, .78), (-1.5, .835), (-.5, .862), (.8, .862), (1.45, .835), (1.96, .74)], door=(.93, -.10, -.98, -1.12), glass_=[(.98, .06), (-.03, -.93), (-1.03, -1.52)], pillar=.095, head=[(1.42, .72), (1.52, .80), (1.76, .745), (1.93, .65), (1.93, .585), (1.60, .62)], tail=[(-1.96, .70), (-1.96, 1.02), (-1.80, 1.10), (-1.64, .98), (-1.70, .78)]),
    sedan=dict(size=(4.75, 1.55, 2.0), k=226, x=(-2.30, 2.31), axle=(1.40, -1.32), R=.322, Y=.888, spokes=7, plate='271 · 40 · 805', crown=.018, corner=(.38, .30), bow=(.26, .14),
        top=[(-2.30, .92), (-2.25, 1.03), (-2.12, 1.075), (-1.80, 1.100), (-1.62, 1.135), (-1.30, 1.270), (-.98, 1.375), (-.60, 1.425), (-.15, 1.438), (.18, 1.415), (.50, 1.325), (.92, 1.095), (1.20, .955), (1.32, .925), (1.70, .868), (2.02, .785), (2.20, .70), (2.31, .61)], belt=[(-2.30, .87), (-1.5, .945), (-.2, .900), (.9, .855), (1.6, .765), (2.31, .55)],
        wide=[(-2.30, .79), (-1.7, .86), (-.5, .888), (.9, .888), (1.7, .855), (2.31, .75)], door=(1.06, .02, -.92, -1.06), glass_=[(1.06, .15), (.05, -.80), (-.91, -1.45)], pillar=.092, head=[(1.70, .70), (1.82, .785), (2.06, .735), (2.28, .635), (2.28, .565), (1.92, .60)], tail=[(-2.31, .74), (-2.31, .96), (-1.96, 1.00), (-1.84, .93), (-1.98, .78)]))
def car(name):
    q = CAR[name]; (xr, xf), (ax_f, ax_r), R, Y, (L, H, W) = q['x'], q['axle'], q['R'], q['Y'], q['size']; s = Sheet(L, H, W, q['k']); m = Mesh(); top, belt = (Curve(*zip(*q[k])) for k in ('top', 'belt')); w = .215; dk = (30, 31, 33)
    o = dict(x=(xr, xf), top=q['top'], belt=q['belt'], wide=q['wide'], tumble=[(xr, .30), (-1.2, .36), (.4, .36), (1.0, .32), (xf, .2)], round=[(xr, .05), (-1.7, .07), (-1.1, .08), (.2, .08), (.7, .06), (1.15, .05), (xf, .07)], sill=[(xr, .33), (xr + .36, .24), (xr + .6, .205), (xf - .6, .205), (xf - .32, .20), (xf, .22)], corner=q['corner'], crown=q['crown'], bow=q['bow'], nose=[(0, .10), (.20, .05), (.36, .0), (.50, 0), (.62, .035), (.85, .09), (2, .1)], tail=[(0, .11), (.30, .05), (.46, 0), (.60, .0), (.74, .045), (1.05, .05), (1.6, .08), (2, .1)], split=(.33, .45 if name == 'hatch' else .24), n=60)
    body(m, s, o); pane = lambda a, b, up: [(x, float(belt(x)) + .045) for x in np.linspace(a, b, 8)] + [(x, float(top(x)) - up) for x in np.linspace(b, a, 16) if float(top(x)) - up > float(belt(x)) + .055]
    for v in s.sides():
        a, _, _, b = q['glass_'][0][0], 0, 0, q['glass_'][2][1]; v.fill(rounded(pane(a + .06, b - .05, q['pillar'] - .022), .02), (15, 16, 17), 60); seats = (rect(.10, .93, .24, 1.18), rect(-.76, .95, -.60, 1.20), ())
        for (x0, x1), st in zip(q['glass_'], seats): glass(v, pane(x0, x1, q['pillar']), .02, [st] if len(st) else ())
        v.line([(x, float(belt(x)) + .030) for x in np.linspace(a + .05, b - .04, 14)], (150, 153, 157), .011, rough=40); d0, d1, d2, d3 = q['door']; bz = lambda x: float(belt(x)) + .03; tz = lambda x: float(top(x)) - .06
        gap(v, rounded([(d0, .27), (d0 + .05, .58), (d0 + .03, bz(d0) - .02), (d0 - .06, bz(d0))], .06)); gap(v, rounded([(d1, tz(d1)), (d1 - .015, .9), (d1 + .01, .25)], .05)); gap(v, rounded([(d2 + .02, tz(d2)), (d2, .95), (d3, .72), (d3 + .10, .48), (d3 + .22, .26)], .08)); gap(v, [(d0, .27), (d1, .245)]); gap(v, [(d3 + .22, .26), (d1 + .01, .245)]); gap(v, [(x, float(top(x)) - .055) for x in np.linspace(q['top'][-7][0], q['top'][-3][0], 8)], w=.006)
        zc = float(belt(0)) - .15; v.soft([(xr + .1, zc + .02), (xf - .4, zc - .05), (xf - .4, zc - .075), (xr + .1, zc - .005)], -.22, .016); v.soft([(xr + .1, zc + .055), (xf - .4, zc - .012), (xf - .4, zc - .035), (xr + .1, zc + .03)], .05, .012); v.soft([(-.95, .42), (.9, .39), (.9, .35), (-.95, .38)], -.22, .02); v.soft(rect(xr, .18, xf, .38), -.16, .10)
        for x_ in (d1 + .17, d2 + .14): v.fill(rounded(rect(x_ - .095, zc + .045, x_ + .095, zc + .080), .016), (222, 223, 224), 50); v.soft(rect(x_ - .095, zc + .026, x_ + .095, zc + .042), -.35, .008)
        v.fill([(ax_r + .35, .18), (ax_r + .33, .285), (ax_f - .33, .275), (ax_f - .35, .18)], dk, 185); v.fill(rounded([(xr - .05, .24), (xr - .05, .36), (ax_r - .36, .34), (ax_r - .34, .20)], .02), dk, 185); v.fill(rounded([(xf + .05, .17), (xf + .05, .30), (ax_f + .37, .28), (ax_f + .34, .17)], .02), dk, 185)
        lamp(v, q['head'], 'head', .025); lamp(v, q['tail'], 'tail', .03); v.fill(rounded(rect(ax_r - .06, zc + .03, ax_r + .08, zc + .17), .03), (233, 233, 232), 70); v.line(rounded(rect(ax_r - .06, zc + .03, ax_r + .08, zc + .17), .03), (110, 112, 115), .005, True)
        for x_ in (ax_f, ax_r): v.fill(circle(x_, R, R + .045), (10, 10, 11), 220, cut=255); v.fill(rect(x_ - R - .045, 0, x_ + R + .045, R), cut=255)
    f = s.front; zt = float(top(.2)); zw = float(top(1.0 if name == 'hatch' else 1.12)); f.fill(rounded([(-.70, zw + .02), (-.55, zt - .06), (.55, zt - .06), (.70, zw + .02)], .08), (9, 11, 13), 14); zl = q['head'][2][1]
    for sx in (-1, 1): f.line([(sx * .05, zw + .035), (sx * .05 + .42, zw + .085)], (8, 8, 9), .015, rough=200)
    f.fill(rounded([(-.42, zl - .15), (-.50, zl - .01), (.50, zl - .01), (.42, zl - .15)], .04), (13, 14, 15), 150); f.line([(-.49, zl - .012), (.49, zl - .012)], (165, 168, 172), .012, rough=40); [f.line([(-.45, zl - .045 - i * .032), (.45, zl - .045 - i * .032)], (62, 64, 67), .007, rough=60) for i in range(3)]
    f.fill(circle(0, zl - .075, .045), (170, 173, 177), 40); f.fill(circle(0, zl - .075, .032), (52, 54, 57), 60); f.fill(rounded([(-.80, .17), (-.80, .32), (-.55, .36), (.55, .36), (.80, .32), (.80, .17)], .04), dk, 185); f.fill(rounded(rect(-.50, .21, .50, .335), .03), (9, 9, 10), 200)
    for sx in (-1, 1): lamp(f, [(sx * .48, zl - .10), (sx * .50, zl - .01), (sx * .72, zl + .045), (sx * .83, zl + .02), (sx * .82, zl - .09)], 'head', .025); f.fill(circle(sx * .62, zl - .035, .034), (255, 255, 255), 10, 255); f.fill(circle(sx * .73, zl - .02, .026), (255, 255, 255), 10, 235); f.fill(circle(sx * .67, .275, .036), (190, 195, 200), 30, 20)
    yel = dict(bg=(240, 196, 24), ink=(20, 20, 20)); plate_il(f, 0, .425, q['plate'], .50, .108, **yel); r = s.rear; zr = float(top(-1.55 if name == 'hatch' else -1.45)); zb = 1.06 if name == 'hatch' else 1.16
    r.fill(rounded([(-.60, zb), (-.48, zr - .05 if name == 'hatch' else 1.36), (.48, zr - .05 if name == 'hatch' else 1.36), (.60, zb)], .05), (9, 11, 13), 14); gap(r, rounded([(-.60, .50), (-.66, .92), (-.60, 1.03 if name == 'sedan' else zr), (.60, 1.03 if name == 'sedan' else zr), (.66, .92), (.60, .50)], .05), True); r.fill(rounded(rect(-.85, .18, .85, .40), .03), dk, 185)
    if name == 'hatch': r.line([(-.02, zb + .02), (.32, zb + .07)], (8, 8, 9), .013)
    zq = q['tail'][0][1]
    for sx in (-1, 1): lamp(r, [(sx * .46, zq + .06), (sx * .47, zq + .20), (sx * .84, zq + .24), (sx * .84, zq + .02), (sx * .60, zq + .03)], 'tail', .025); lamp(r, [(sx * .50, zq + .13), (sx * .50, zq + .155), (sx * .82, zq + .17), (sx * .82, zq + .14)], 'stop', .008); lamp(r, [(sx * .64, zq + .05), (sx * .64, zq + .085), (sx * .80, zq + .085), (sx * .80, zq + .05)], 'amber', .006); r.fill(rounded(rect(sx * .68 - .08, .345, sx * .68 + .08, .37), .008), (150, 20, 22), 60)
    plate_il(r, 0, .70 if name == 'sedan' else .62, q['plate'], .50, .108, **yel); t = s.top; h0 = q['top'][-6][0]; gap(t, rounded([(h0, -.74), (h0, .74), (xf - .30, .62), (xf - .30, -.62)], .12), True); rim_paint(s, q['spokes'])
    for x_ in (ax_f, ax_r):
        for sd in (-1, 1): wheel(m, s, x_, sd * (Y - .178), R, w, sd); well(m, x_, sd * (Y - .055), R + .048, R, .34, sd)
    box(m, [0, 0, .22], [abs(xr) + xf - .7, 1.4, .11], DARK, .03)
    for sd in (-1, 1): mirror(m, q['glass_'][0][0] - .22, sd * (Y - .075), float(belt(.7)) + .055, .135, sd, TRIM)
    finish(name, m, s)
# ------------------------------------------------------------------ the water cannon: armoured body on a three-axle truck
def rod(mesh, a, b, r0, r1, part, seg=14):
    a, b = np.array(a, float), np.array(b, float); d = b - a; d /= np.linalg.norm(d); e = np.cross(d, [0, 0, 1.] if abs(d[2]) < .9 else [1., 0, 0]); e /= np.linalg.norm(e); g = np.cross(d, e); t = np.linspace(0, 2 * np.pi, seg + 1); ring = lambda c, r: c + r * (np.cos(t)[:, None] * e + np.sin(t)[:, None] * g); n = seg + 1
    P = np.concatenate([ring(a, r0 * .02), ring(a, r0), ring(b, r1), ring(b, r1 * .02)]); f = np.array([[i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j] for i in range(3) for j in range(seg)]); solid(mesh, P, f, part)
def cannon():
    L, H, W = 8.9, 3.35, 2.62; k = 132; s = Sheet(L, H, W, k); m = Mesh(); xf, xr = 4.18, -4.20; axles = (2.72, -1.55, -2.92); R, w = .52, .36; Y = 1.235; GREY = (146, 152, 158)
    o = dict(x=(xr, xf), top=[(xr, 2.86), (-4.0, 2.93), (1.0, 2.97), (1.5, 2.98), (3.3, 2.96), (3.52, 2.90), (3.80, 2.30), (3.98, 1.72), (4.10, 1.62), (xf, 1.50)], belt=[(xr, 1.9), (1.2, 1.9), (3.2, 1.72), (xf, 1.40)], wide=[(xr, Y), (3.2, Y), (xf, 1.20)], tumble=[(xr, .10), (1.2, .10), (3.2, .13), (xf, .13)], round=[(xr, .10), (xf, .07)], sill=[(xr, .80), (1.6, .80), (1.9, .74), (xf, .52)], corner=(.30, .08), crown=.02, bow=(.12, .0), nose=[(0, .0), (.9, .0), (1.2, .02), (1.6, .05), (4, .06)], tail=[(0, .06), (1.0, .0), (3, .04)], split=(.42, .62), n=70); body(m, s, o)
    for v in s.sides():
        v.fill(rect(-4.4, .4, 4.4, 3.3), (214, 219, 224), 78); v.fill([(-4.3, .7), (4.3, .7), (4.3, 1.02), (-4.3, 1.02)], GREY, 90)
        v.fill([(-4.3, 1.50), (2.3, 1.50), (2.75, 1.78), (-4.3, 1.78)], NAVY, 60); v.fill([(-4.3, 1.43), (2.25, 1.43), (2.32, 1.475), (-4.3, 1.475)], SKY, 60); v.text((-1.2, 1.64), 'משטרה', .20, (245, 246, 248)); v.text((.9, 1.64), 'POLICE', .15, (245, 246, 248)); v.text((-3.5, 1.64), '100', .15, (245, 246, 248))
        gap(v, rounded(rect(2.12, .92, 3.42, 2.74), .08), True, .012); glass(v, [(2.32, 1.92), (2.32, 2.58), (3.24, 2.58), (3.44, 2.12), (3.44, 1.92)], .05); v.line(rounded([(2.32, 1.92), (2.32, 2.58), (3.24, 2.58), (3.44, 2.12), (3.44, 1.92)], .05), (92, 96, 100), .035, True, 120)
        for i in range(12): v.line([(2.38 + i * .085, 1.95), (2.38 + i * .085, 2.55 - max(0, i - 9) * .15)], (118, 122, 126), .010, rough=110)
        for i in range(6): v.line([(2.36, 2.0 + i * .10), (3.40 - max(0, i - 2) * .06, 2.0 + i * .10)], (118, 122, 126), .010, rough=110)
        glass(v, [(.95, 2.05), (.95, 2.55), (1.75, 2.55), (1.75, 2.05)], .05); v.line(rounded(rect(.95, 2.05, 1.75, 2.55), .05), (92, 96, 100), .03, True, 120)
        for x0, x1 in ((-4.02, -3.0), (-2.92, -1.9), (-1.82, -.80), (-.72, .62)):
            gap(v, rounded(rect(x0, 1.06, x1, 1.40), .03), True, .010); gap(v, rounded(rect(x0, 1.90, x1, 2.74), .04), True, .010); v.soft(rect(x0, 1.86, x1, 1.895), -.18, .02); v.fill(rounded(rect((x0 + x1) / 2 - .09, 1.94, (x0 + x1) / 2 + .09, 1.98), .01), (40, 42, 45), 130)
        for j in range(9): v.fill(rect(-.60, 2.02 + j * .065, .50, 2.045 + j * .065), (52, 55, 58), 150)
        v.soft(rect(-4.3, .7, 4.3, 1.0), -.18, .16); v.fill(rounded(rect(2.02, 1.42, 2.09, 1.70), .01), (40, 42, 45), 130)
        lamp(v, rect(-4.22, 1.06, -4.10, 1.34), 'tail', .01); [lamp(v, rect(x_, .86, x_ + .12, .90), 'amber', .01) for x_ in (-3.6, -.6, .8)]
        for x_ in axles: v.fill(circle(x_, R, R + .17), (60, 63, 67), 160); v.fill(circle(x_, R, R + .10), (10, 10, 11), 220, cut=255); v.fill(rect(x_ - R - .10, 0, x_ + R + .10, R), cut=255)
    f = s.front; f.fill(rect(-1.4, .3, 1.4, 3.3), (214, 219, 224), 78); f.fill(rounded([(-1.06, 1.80), (-.96, 2.74), (.96, 2.74), (1.06, 1.80)], .06), (9, 11, 13), 14); f.line(rounded([(-1.06, 1.80), (-.96, 2.74), (.96, 2.74), (1.06, 1.80)], .06), (92, 96, 100), .045, True, 120); f.line([(0, 1.8), (0, 2.74)], (92, 96, 100), .05, rough=120)
    for i in range(23): x_ = -.98 + i * .0891; f.line([(x_, 1.83), (x_ * .93, 2.71)], (118, 122, 126), .010, rough=110)
    for i in range(9): f.line([(-1.0, 1.88 + i * .10), (1.0, 1.88 + i * .10)], (118, 122, 126), .010, rough=110)
    f.fill(rounded(rect(-.86, 1.06, .86, 1.52), .04), (30, 32, 34), 150); [f.fill(rect(-.80, 1.10 + i * .066, .80, 1.128 + i * .066), (150, 154, 158), 80) for i in range(6)]; f.text((0, 1.645), 'משטרה', .14, NAVY); f.fill(rounded(rect(-1.25, .50, 1.25, .96), .05), (92, 97, 103), 120)
    for sx in (-1, 1): lamp(f, rect(sx * 1.02 - .13, 1.12, sx * 1.02 + .13, 1.42), 'head', .04); f.fill(circle(sx * 1.02, 1.27, .095), (120, 125, 130), 20, 60); f.fill(circle(sx * 1.02, 1.27, .060), (255, 255, 255), 10, 255); lamp(f, rect(sx * 1.02 - .13, 1.04, sx * 1.02 + .13, 1.09), 'amber', .01); f.fill(circle(sx * .86, .72, .07), (200, 205, 210), 30, 60)
    plate_il(f, 0, .74, '40 · 118 מ', .52, .115)
    r = s.rear; r.fill(rect(-1.4, .3, 1.4, 3.3), (214, 219, 224), 78); r.fill(rect(-1.4, .7, 1.4, 1.02), GREY, 90); gap(r, rounded(rect(-1.0, 1.10, -.06, 2.74), .05), True, .012); gap(r, rounded(rect(.06, 1.10, 1.0, 2.74), .05), True, .012); r.fill(rect(-1.25, 1.50, 1.25, 1.78), NAVY, 60); r.text((0, 1.64), 'משטרה', .19, (245, 246, 248))
    for sx in (-1, 1): lamp(r, rect(sx * 1.02 - .14, .84, sx * 1.02 + .14, .96), 'tail', .02); lamp(r, rect(sx * .80 - .07, .84, sx * .80 + .07, .96), 'amber', .01); [r.fill(rect(sx * .5 - .3, 2.1 + j * .08, sx * .5 + .3, 2.13 + j * .08), (52, 55, 58), 150) for j in range(6)]
    plate_il(r, 0, .90, '40 · 118 מ', .52, .115); t = s.top; t.fill(rect(-4.5, -1.35, 4.5, 1.35), (205, 210, 215), 90)
    for x_ in np.arange(-3.9, 1.4, .66): gap(t, [(x_, -1.05), (x_, 1.05)], w=.01)
    d = s.disc; d.fill(circle(0, 0, .5), (22, 23, 25), 190); d.fill(circle(0, 0, .48), (176, 180, 184), 90); d.soft(circle(0, 0, .33), -.45, .03)
    for i in range(10): a = 2 * np.pi * i / 10; d.fill(circle(.355 * np.cos(a), .355 * np.sin(a), .045), (14, 15, 16), 200); d.fill(circle(.20 * np.cos(a + .3), .20 * np.sin(a + .3), .018), (70, 72, 75), 90)
    d.fill(circle(0, 0, .13), (120, 124, 128), 90); d.fill(circle(0, 0, .08), (60, 62, 65), 90)
    for x_ in axles:
        for sd in (-1, 1): wheel(m, s, x_, sd * (Y - .20), R, w, sd); well(m, x_, sd * (Y - .03), R + .11, R, .55, sd); lip(m, x_, sd * (Y - .035), R + .09, R, sd, TRIM, .06, .05)
    box(m, [0, 0, .74], [8.0, 1.0, .30], DARK, .04); box(m, [.55, .98, .58], [1.5, .42, .46], TRIM, .05); box(m, [.55, -.98, .58], [1.5, .42, .46], CHROME, .10); box(m, [4.24, 0, .73], [.20, 2.46, .44], TRIM, .05)
    for i in range(5): rod(m, [4.36, -1.0 + i * .5, .55], [4.36, -1.0 + i * .5, 1.55], .022, .022, TRIM, 8)
    for z_ in (.62, 1.05, 1.52): rod(m, [4.36, -1.12, z_], [4.36, 1.12, z_], .026, .026, TRIM, 8)
    for sd in (-1, 1): mirror(m, 3.62, sd * 1.20, 1.95, .46, sd, TRIM); [box(m, [1.84, sd * 1.21, z_], [.36, .16, .04], TRIM, .012) for z_ in (.62, .90)]; rod(m, [2.05, sd * 1.27, 1.25], [2.05, sd * 1.27, 2.55], .016, .016, TRIM, 8)
    for sd, a0 in ((1, .30), (-1, -.22)):                              # two monitors on the roof
        c = np.array([2.35, sd * .58, 2.98]); lathe_z(m, c, [(.27, 0), (.27, .07), (.20, .10), (.18, .26), (.13, .30)], TRIM); box(m, c + [0, 0, .38], [.34, .30, .24], WHITE, .06); d_ = np.array([np.cos(a0), np.sin(a0), .10]); d_ /= np.linalg.norm(d_); rod(m, c + [0, 0, .40] + d_ * .1, c + [0, 0, .40] + d_ * .95, .060, .048, TRIM); rod(m, c + [0, 0, .40] + d_ * .93, c + [0, 0, .40] + d_ * 1.10, .068, .060, DARK); box(m, c + [.02, -.20, .42], [.14, .09, .11], DARK, .02)
    lightbar(m, 3.05, 2.985, 1.9); [box(m, [-4.0, sd * .95, 2.99], [.22, .22, .13], BLUE_A if sd > 0 else BLUE_B, .05) for sd in (-1, 1)]; box(m, [-1.6, 0, 3.02], [1.6, 1.1, .12], WHITE, .05); box(m, [-3.1, 0, 3.02], [.7, .7, .10], TRIM, .04)
    for sd in (-1, 1): [rod(m, [x_, sd * 1.10, 2.95], [x_, sd * 1.10, 3.18], .014, .014, TRIM, 6) for x_ in (-3.9, -2.8, -1.7, -.6, .5)]; rod(m, [-3.9, sd * 1.10, 3.18], [.5, sd * 1.10, 3.18], .016, .016, TRIM, 8)
    finish('cannon', m, s)
def lathe_z(mesh, c, prof, part, seg=24):
    a = np.linspace(0, 2 * np.pi, seg + 1); P = np.array([[r * np.cos(t), r * np.sin(t), z] for r, z in prof for t in a]) + c; n = seg + 1; solid(mesh, P, np.array([[i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j] for i in range(len(prof) - 1) for j in range(seg)]), part)
def tower():
    """a light tower on a trailer, the kind that is wheeled in for a night event; front is where the lamps look"""
    m = Mesh(); s = Sheet(4.9, 1.85, 2.1, 218); FLOOD = 10; rg = np.array([0, 0, 0])
    box(m, [-.15, 0, 1.02], [1.75, 1.06, .92], WHITE, .05); box(m, [-.15, 0, 1.50], [1.80, 1.10, .06], TRIM, .02); box(m, [-.15, 0, .50], [2.15, .92, .12], TRIM, .02)
    for sd in (-1, 1):
        box(m, [-.45, sd * .535, 1.05], [.80, .02, .64], TRIM, .008); [box(m, [-.45, sd * .55, .80 + i * .075], [.74, .018, .026], WHITE, .006) for i in range(7)]; box(m, [.40, sd * .535, 1.02], [.52, .02, .70], WHITE, .008); box(m, [.60, sd * .55, 1.02], [.05, .03, .14], TRIM, .01); box(m, [-.15, sd * .545, .63], [1.70, .014, .05], RED, .004)
        lathe(m, np.array([-.25, sd * .66, .31]), [(.17, -.09), (.29, -.09), (.31, -.05), (.31, .05), (.29, .09), (.17, .09)][::1 if sd > 0 else -1], TYRE, 28); lathe(m, np.array([-.25, sd * .66, .31]), [(.18, .06 * sd), (.14, .03 * sd), (.001, .05 * sd)][::1 if sd > 0 else -1], CHROME, 24)
        box(m, [-.25, sd * .66, .68], [.80, .24, .03], TRIM, .012)
        for x_ in (-1.05, .85): rod(m, [x_, sd * .40, .50], [x_, sd * 1.25, .50], .032, .032, TRIM, 8); rod(m, [x_, sd * 1.22, .52], [x_, sd * 1.22, .04], .026, .026, CHROME, 8); lathe_z(m, np.array([x_, sd * 1.22, 0]), [(.12, 0), (.12, .025), (.04, .05)], TRIM, 14)
    rod(m, [.9, .30, .50], [2.0, 0, .46], .035, .035, TRIM, 8); rod(m, [.9, -.30, .50], [2.0, 0, .46], .035, .035, TRIM, 8); rod(m, [1.72, 0, .62], [1.72, 0, .04], .03, .03, TRIM, 8); rod(m, [-.85, .30, 1.5], [-.85, .30, 1.82], .035, .035, TRIM, 10)
    z0 = 1.05
    for i, (w, z1) in enumerate(((.105, 3.3), (.085, 5.2), (.066, 7.0), (.050, 8.30))): box(m, [.62, 0, (z0 + z1) / 2], [w * 2, w * 2, z1 - z0], CHROME if i % 2 else TRIM, .012); box(m, [.62, 0, z1], [w * 2 + .05, w * 2 + .05, .07], TRIM, .012); z0 = z1 - .4
    pts = np.array([[.74, .03 + .10 * np.sin(t * 9), 1.5 + 6.6 * t] for t in np.linspace(0, 1, 26)]); [rod(m, a, b, .011, .011, DARK, 5) for a, b in zip(pts[:-1], pts[1:])]
    box(m, [.66, 0, 8.32], [.09, 1.72, .08], TRIM, .012)
    for y_ in (-.66, -.22, .22, .66):
        a = np.radians(38); T_ = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); c = np.array([.80, y_, 8.38]); box(m, c, [.10, .40, .34], TRIM, .02, tilt=T_); box(m, c + T_ @ np.array([.055, 0, 0]), [.012, .355, .295], FLOOD, .004, tilt=T_); [box(m, c + T_ @ np.array([-.065, dy, 0]), [.05, .012, .30], TRIM, .003, tilt=T_) for dy in np.linspace(-.16, .16, 7)]
    finish('tower', m, s)
def fence():
    """a steel crowd barrier, 2.3 metres"""
    m = Mesh(); s = Sheet(4.9, 1.85, 2.1, 218); W = 1.12; Z = CHROME
    for y0, y1, z in ((-W + .06, W - .06, 1.08), (-W, W, .20)): rod(m, [0, y0, z], [0, y1, z], .019, .019, Z, 7)
    for sd in (-1, 1):
        rod(m, [0, sd * W, .05], [0, sd * W, 1.02], .019, .019, Z, 7); rod(m, [0, sd * W, 1.02], [0, sd * (W - .06), 1.08], .019, .019, Z, 7); y_ = sd * (W - .30); rod(m, [-.30, y_, .015], [.30, y_, .015], .017, .017, Z, 6); rod(m, [-.30, y_, .015], [0, y_, .20], .017, .017, Z, 6); rod(m, [.30, y_, .015], [0, y_, .20], .017, .017, Z, 6)
    for y_ in np.linspace(-W + .13, W - .13, 17): rod(m, [0, y_, .20], [0, y_, 1.08], .0075, .0075, Z, 5)
    finish('fence', m, s)
def roof():
    """what stands on the roofs of Tel Aviv: solar boilers, chillers, stair heads and masts; seen from the street only"""
    sh = lambda: Sheet(4.9, 1.85, 2.1, 218)
    m = Mesh(); a = np.radians(42); T_ = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])          # the panel looks along +x
    for y_ in (-.52, .52): c = np.array([.35, y_, .62]); box(m, c, [1.75, .94, .07], CHROME, .01, tilt=T_); box(m, c + T_ @ np.array([0, 0, .037]), [1.66, .85, .01], DARK, .002, tilt=T_)
    rod(m, [-.62, -.78, 1.58], [-.62, .78, 1.58], .27, .27, WHITE, 14); [rod(m, [-.62, s_ * .78, 1.58], [-.62, s_ * .84, 1.58], .24, .16, CHROME, 12) for s_ in (-1, 1)]
    for y_ in (-.6, .6): rod(m, [-.86, y_, 0], [-.74, y_, 1.36], .022, .022, CHROME, 5); rod(m, [-.30, y_, 0], [-.48, y_, 1.36], .022, .022, CHROME, 5); rod(m, [.98, y_, 0], [.98, y_, .16], .022, .022, CHROME, 5); rod(m, [-.84, y_, .12], [.98, y_, .06], .018, .018, CHROME, 5)
    rod(m, [-.62, .70, 1.30], [-.95, .70, .05], .016, .016, WHITE, 5); rod(m, [-.40, .95, 1.40], [.95, .95, .10], .014, .014, WHITE, 5); finish('roof0', m, sh())
    m = Mesh(); box(m, [0, 0, .95], [2.6, 1.15, 1.45], WHITE, .03); box(m, [0, 0, .12], [2.7, 1.2, .16], TRIM, .01)
    for sd in (-1, 1): [box(m, [x_, sd * .58, .95], [.78, .02, 1.20], TRIM, .006) for x_ in (-.86, 0, .86)]; [box(m, [0, sd * .595, .50 + i * .26], [2.5, .014, .06], WHITE, .004) for i in range(4)]
    for x_ in (-.64, .64): lathe_z(m, np.array([x_, 0, 1.67]), [(.50, 0), (.50, .16), (.46, .16), (.44, .03), (.001, .03)], TRIM, 12)
    rod(m, [1.3, .3, .5], [1.9, .3, .5], .06, .06, CHROME, 7); rod(m, [1.9, .3, .5], [1.9, .3, 0], .06, .06, CHROME, 7); finish('roof1', m, sh())
    m = Mesh(); box(m, [0, 0, 1.25], [3.4, 2.5, 2.5], WHITE, .02); box(m, [0, 0, 2.56], [3.7, 2.8, .14], WHITE, .02); box(m, [1.71, .3, 1.02], [.03, .92, 2.02], TRIM, .01); box(m, [1.74, .3, 2.25], [.06, .30, .10], TRIM, .02); box(m, [0, 1.26, 1.7], [.9, .02, .5], DARK, .01)
    rod(m, [-1.2, .8, 2.6], [-1.2, .8, 5.0], .025, .018, CHROME, 6); [rod(m, [-1.2 - w, .8, z], [-1.2 + w, .8, z], .008, .008, CHROME, 4) for w, z in ((.45, 4.8), (.38, 4.6), (.32, 4.4))]; finish('roof2', m, sh())
    m = Mesh(); H = 6.2
    for k in range(3):
        u = np.array([np.cos(k * 2.094), np.sin(k * 2.094), 0]) * .20; v = np.array([np.cos(k * 2.094 + 2.094), np.sin(k * 2.094 + 2.094), 0]) * .20; up_ = np.array([0, 0, 1.]); rod(m, u, u * .8 + up_ * H, .018, .015, CHROME, 5)
        for i in range(12): z = i * H / 12; rod(m, u + up_ * z, v + up_ * (z + H / 12), .008, .008, CHROME, 4)
        w = u * 2.0; box(m, w * 1.0 + up_ * (H - .9), [.12, .16, 1.5], WHITE, .02); rod(m, [0, 0, H * .72], u / .20 * 1.7, .006, .006, CHROME, 4)
    rod(m, [0, 0, H], [0, 0, H + 1.6], .014, .008, CHROME, 5); lathe_z(m, np.array([.0, .0, H + .02]), [(.055, 0), (.055, .10), (.001, .13)], RED, 10); finish('roof3', m, sh())
def seats():
    """a plastic chair from the kiosk, a wheelchair, and a box of water; whoever sits looks along +x"""
    sh = lambda: Sheet(4.9, 1.85, 2.1, 218); m = Mesh(); t = lambda a: np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    box(m, [.02, 0, .425], [.46, .46, .035], WHITE, .016); box(m, [-.235, 0, .66], [.035, .44, .46], WHITE, .016, tilt=t(-.20))
    for sd in (-1, 1): rod(m, [.20, sd * .19, .42], [.25, sd * .23, 0], .021, .017, WHITE, 7); rod(m, [-.17, sd * .19, .42], [-.27, sd * .23, 0], .021, .017, WHITE, 7); rod(m, [.20, sd * .235, .64], [-.27, sd * .235, .65], .020, .020, WHITE, 7); rod(m, [.20, sd * .235, .64], [.21, sd * .22, .43], .018, .018, WHITE, 7)
    finish('seat', m, sh())
    m = Mesh(); box(m, [.02, 0, .475], [.44, .44, .05], DARK, .02); box(m, [-.225, 0, .73], [.035, .42, .46], DARK, .015, tilt=t(-.10))
    for sd in (-1, 1):
        lathe(m, np.array([-.10, sd * .30, .305]), [(.262, -.012), (.300, -.014), (.305, 0), (.300, .014), (.262, .012)][::1 if sd > 0 else -1], TYRE, 30); lathe(m, np.array([-.10, sd * .33, .305]), [(.246, -.006), (.258, -.006), (.258, .006), (.246, .006)][::1 if sd > 0 else -1], CHROME, 26)
        for a in np.linspace(0, 2 * np.pi, 13)[:12]: rod(m, [-.10, sd * .30, .305], [-.10 + .27 * np.cos(a), sd * .30, .305 + .27 * np.sin(a)], .0028, .0028, CHROME, 4)
        rod(m, [-.10, sd * .26, .305], [-.10, sd * .335, .305], .022, .022, CHROME, 8); lathe(m, np.array([.31, sd * .235, .075]), [(.03, -.014), (.072, -.014), (.075, 0), (.072, .014), (.03, .014)][::1 if sd > 0 else -1], TYRE, 16)
        for a, b in (([-.22, .24, .20], [-.27, .24, .95]), ([-.24, .24, .305], [.27, .24, .40]), ([.27, .24, .72], [-.24, .24, .72]), ([.24, .24, .72], [.29, .24, .15]), ([-.22, .24, .47], [.25, .24, .47]), ([.27, .235, .45], [.47, .17, .12])): rod(m, [a[0], sd * a[1], a[2]], [b[0], sd * b[1], b[2]], .0115, .0115, CHROME, 7)
        rod(m, [-.27, sd * .24, .95], [-.38, sd * .24, .97], .017, .017, TRIM, 8); box(m, [.05, sd * .24, .735], [.30, .05, .03], TRIM, .01); box(m, [.50, sd * .13, .11], [.17, .13, .014], TRIM, .005, tilt=t(-.2))
    finish('wheel', m, sh())
    m = Mesh(); box(m, [0, 0, .14], [.40, .28, .28], BLUE_A if False else WHITE, .02); box(m, [0, 0, .30], [.42, .30, .05], RED, .015)
    for i in range(3):
        c = np.array([.34 + .02 * i, -.16 + i * .11, 0]); lathe_z(m, c, [(.030, 0), (.033, .02), (.033, .15), (.014, .19), (.014, .215), (.001, .22)], WHITE, 10)
    finish('water', m, sh())
    m = Mesh(); rg = np.random.default_rng(4)      # a bonfire: tyres and broken pallets, glowing inside
    for x_, y_, tl in ((-.25, .12, .12), (.34, -.18, -.2), (.05, .42, .5)): T_ = np.array([[1, 0, 0], [0, np.cos(tl), -np.sin(tl)], [0, np.sin(tl), np.cos(tl)]]); a = np.linspace(0, 2 * np.pi, 21); pr = [(.20, -.09), (.31, -.10), (.335, 0), (.31, .10), (.20, .09)]; V = np.array([[r * np.cos(t_), r * np.sin(t_), z_] for r, z_ in pr for t_ in a]) @ T_.T + [x_, y_, .13 + .12 * abs(tl)]; solid(m, V, np.array([[i * 21 + j, i * 21 + j + 1, (i + 1) * 21 + j + 1, (i + 1) * 21 + j] for i in range(4) for j in range(20)]), TYRE)
    for i in range(16): t_ = rg.uniform(0, 6.28); e = rg.uniform(.25, .95); c, s_ = np.cos(t_), np.sin(t_); lean = np.array([[c * np.cos(e), -s_, -c * np.sin(e)], [s_ * np.cos(e), c, -s_ * np.sin(e)], [np.sin(e), 0, np.cos(e)]]); box(m, [-.32 * c + rg.uniform(-.1, .1), -.32 * s_ + rg.uniform(-.1, .1), .26 + .1 * e], [rg.uniform(.7, 1.15), .10, .022], 27, .004, tilt=lean)
    lathe_z(m, np.array([0, 0, 0]), [(.001, .10), (.30, .09), (.55, .02), (.80, .004)], 28, 18)
    finish('pile', m, sh())
    m = Mesh(); lathe_z(m, np.array([0, 0, 0]), [(.20, 0), (.24, .02), (.29, .88), (.31, .90), (.31, .94), (.27, .94), (.25, .60), (.001, .58)], TRIM, 24)
    for z_ in (.25, .55): lathe_z(m, np.array([0, 0, z_]), [(.245 + .055 * z_, 0), (.262 + .055 * z_, .006), (.262 + .055 * z_, .024), (.245 + .055 * z_, .03)], TRIM, 24)
    finish('bin', m, sh())
def heli():
    """a light police helicopter: egg cabin, thin tail, five blades; seen from the street below, so the belly and the lamps matter most"""
    m = Mesh(); s = Sheet(4.9, 1.85, 2.1, 218); GLASS = 11; NAVY_, STRIPE = 14, WHITE
    st = [(3.05, .02, 1.05, .02), (2.95, .30, 1.06, .30), (2.6, .62, 1.12, .60), (1.9, .90, 1.24, .84), (1.0, 1.0, 1.32, .96), (0, .98, 1.34, .98), (-.9, .84, 1.42, .86), (-1.7, .56, 1.62, .60), (-2.4, .30, 1.82, .33), (-3.2, .19, 1.94, .21), (-6.4, .11, 2.05, .13), (-6.6, .02, 2.05, .02)]
    X, W, Z, H = map(np.array, zip(*st)); xs = np.linspace(X[0], X[-1], 60); w, z, h = (Curve(-X, v)(-xs) for v in (W, Z, H)); a = np.linspace(0, 2 * np.pi, 25); V = np.array([[x_, w_ * np.cos(t), z_ + h_ * np.sin(t)] for x_, w_, z_, h_ in zip(xs, w, z, h) for t in a]); F = np.array([[i * 25 + j, i * 25 + j + 1, (i + 1) * 25 + j + 1, (i + 1) * 25 + j] for i in range(59) for j in range(24)]); c = V[F].mean(1)
    win = (c[:, 0] > .55) & (c[:, 2] > 1.02) & (c[:, 2] < 1.95) & ~((np.abs(c[:, 0] - 1.42) < .09)) & ~(np.abs(c[:, 1]) < .05); band = ~win & (np.abs(c[:, 2] - 1.55) < .16) & (c[:, 0] < .55)
    N = normals(V, F); [m.add(V, N, F[k], np.zeros((len(V), 2)), F[k], np.zeros((len(V), 1)), part) for k, part in ((win, GLASS), (band, STRIPE), (~win & ~band, NAVY_))]
    box(m, [-.5, 0, 2.30], [2.1, .72, .46], NAVY_, .16); rod(m, [-.1, 0, 2.4], [-.1, 0, 3.02], .09, .07, TRIM, 10); lathe_z(m, np.array([-.1, 0, 2.98]), [(.20, 0), (.22, .05), (.20, .12), (.001, .14)], TRIM, 14); rod(m, [-1.35, .22, 2.25], [-1.95, .26, 2.30], .11, .11, CHROME, 10)
    for i in range(5): t = 2 * np.pi * i / 5; R_ = np.array([[np.cos(t), -np.sin(t), 0], [np.sin(t), np.cos(t), 0], [0, 0, 1.]]); box(m, np.array([-.1, 0, 3.06]) + R_ @ np.array([2.62, 0, 0]), [5.0, .19, .028], 17, .004, tilt=R_)
    box(m, [-6.35, 0, 2.72], [.62, .07, 1.30], NAVY_, .03); box(m, [-6.0, 0, 2.10], [.42, 1.9, .05], NAVY_, .02); lathe(m, np.array([-6.55, .16, 2.12]), [(.001, 0), (.62, .0), (.62, .015), (.001, .015)], DARK, 20)
    for sd in (-1, 1):
        rod(m, [1.75, sd * .98, .02], [-1.55, sd * .98, .02], .045, .045, TRIM, 8); rod(m, [2.15, sd * .98, .20], [1.75, sd * .98, .02], .045, .045, TRIM, 8); [rod(m, [x_, sd * .62, .62], [x_ + .04, sd * .98, .03], .035, .035, TRIM, 8) for x_ in (1.1, -.9)]
        box(m, [-6.0, sd * .96, 2.10], [.36, .16, .20], 13 if sd > 0 else 15, .05)
    rod(m, [2.35, .34, .50], [2.35, .34, .28], .16, .16, TRIM, 12); rod(m, [2.42, .34, .40], [2.62, .34, .30], .20, .20, 16, 12); box(m, [2.35, -.30, .42], [.30, .30, .30], TRIM, .10); box(m, [-.3, 0, .33], [.40, .34, .20], 13, .06); box(m, [-6.35, 0, 3.40], [.34, .22, .22], 18, .06)
    finish('heli', m, s)
def stage():
    """the rally's stage: deck, truss, roof, a wall of LED, line arrays and lamps. x points at the crowd, 0 is the front edge"""
    m = Mesh(); s = Sheet(4.9, 1.85, 2.1, 218); D, W, H = 8.0, 14.0, 7.3; LED, ALU, CLOTH, FLOOD, SPOT = 22, 23, 4, 10, 16
    box(m, [-D / 2, 0, 1.22], [D, W, .10], TRIM, .012); box(m, [-.02, 0, .60], [.03, W, 1.18], CLOTH, .004); [box(m, [-D / 2, sd * W / 2, .60], [D, .03, 1.18], CLOTH, .004) for sd in (-1, 1)]
    for y_ in np.arange(-W / 2 + .3, W / 2, .55): box(m, [.012, y_, .60], [.035, .10, 1.16], CLOTH, .015)      # folds of the skirt
    box(m, [.015, 0, 1.24], [.05, W, .07], ALU, .01)
    def truss(a, b, r=.17):
        a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; L = np.linalg.norm(d); d /= L; u = np.cross(d, [0, 0, 1.] if abs(d[2]) < .9 else [1., 0, 0]); u /= np.linalg.norm(u); v = np.cross(d, u); c = [u * r + v * r, v * r - u * r, -u * r - v * r, u * r - v * r]
        [rod(m, a + q, b + q, .026, .026, ALU, 6) for q in c]; n = max(2, int(round(L / .62))); t = np.linspace(0, L, n + 1)
        for i in range(n):
            for k in range(4): p, q = (c[k], c[(k + 1) % 4]) if (i + k) % 2 else (c[(k + 1) % 4], c[k]); rod(m, a + d * t[i] + p, a + d * t[i + 1] + q, .011, .011, ALU, 4)
    X = (-.35, -D + .35)
    for x_ in X:
        for sd in (-1, 1): truss([x_, sd * (W / 2 + .35), .06], [x_, sd * (W / 2 + .35), H]); box(m, [x_, sd * (W / 2 + .35), .04], [1.1, 1.1, .06], TRIM, .01); box(m, [x_, sd * (W / 2 + .35), H + .05], [.5, .5, .42], ALU, .02)
        truss([x_, -W / 2 - .1, H], [x_, W / 2 + .1, H])
    for sd in (-1, 1): truss([X[0], sd * (W / 2 + .35), H], [X[1], sd * (W / 2 + .35), H])
    truss([-3.6, -W / 2 - .1, H], [-3.6, W / 2 + .1, H], .13)
    # roof cloth, pitched to the back
    a = np.array([[.55, -W / 2 - .9, H + .72], [.55, W / 2 + .9, H + .72], [-D - .4, W / 2 + .9, H + .34], [-D - .4, -W / 2 - .9, H + .34]]); solid(m, np.r_[a, a - [0, 0, .05]], np.array([[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]), CLOTH, flat=True); box(m, [.56, 0, H + .52], [.03, W + 1.8, .46], 24, .004)
    # LED wall
    y0, z0, z1, x0 = 4.7, 2.15, 6.85, -6.75; V = np.array([[x0, y0, z0], [x0, -y0, z0], [x0, -y0, z1], [x0, y0, z1]]); F = np.array([[0, 3, 2, 1]]); m.add(V, np.tile([1., 0, 0], (4, 1)), F, np.array([[0, 1], [1, 1], [1, 0], [0, 0.]]), F, np.ones((4, 1)), LED); box(m, [x0 - .12, 0, (z0 + z1) / 2], [.18, 2 * y0 + .16, z1 - z0 + .16], TRIM, .02); [box(m, [x0 - .3, y_, 1.7], [.10, .10, 1.0], ALU, .01) for y_ in np.linspace(-4.2, 4.2, 5)]
    # black side drapes
    [box(m, [-6.2, sd * 5.95, 4.0], [.06, 2.1, 5.5], CLOTH, .01) for sd in (-1, 1)]; [box(m, [-6.16, sd * 5.95 + y_, 4.0], [.06, .10, 5.5], CLOTH, .02) for sd in (-1, 1) for y_ in np.arange(-.9, 1., .36)]
    # line arrays and subwoofers
    for sd in (-1, 1):
        for i in range(8): z_ = 6.55 - i * .30; box(m, [.55 - .012 * i * i, sd * 6.35, z_], [.52, .98, .275], TRIM, .02); box(m, [.815 - .012 * i * i, sd * 6.35, z_], [.012, .90, .215], CLOTH, .004)
        rod(m, [.45, sd * 6.35, 6.7], [.45, sd * 6.35, H + .1], .03, .03, ALU, 6)
        for i in range(3): box(m, [.62, sd * (3.2 + i * 1.12), .31], [.85, 1.05, .60], TRIM, .03); box(m, [1.05, sd * (3.2 + i * 1.12), .31], [.012, .95, .50], CLOTH, .004)
    # lamps on the front truss: some for the speakers, some for the public; coloured heads at the back
    def head(p, d, id_, r=.13, L=.32): p, d = np.asarray(p, float), np.asarray(d, float) / np.linalg.norm(d); rod(m, p - d * L, p, r * .82, r, TRIM, 12); rod(m, p, p + d * .012, r * .92, .001, id_, 12); rod(m, p - d * L * .5, [p[0] - d[0] * L * .5, p[1], H - .15], .018, .018, TRIM, 5)
    for i, y_ in enumerate(np.linspace(-6.2, 6.2, 12)): head([-.35, y_, H - .42], ([-.62, 0, -.80] if i % 3 else [.86, 0, -.50]), SPOT)
    for i, y_ in enumerate(np.linspace(-5.6, 5.6, 8)): head([-3.6, y_, H - .40], [-.35, .2 * (i % 2 - .5), -.9], 25 + i % 2, .12)
    for y_ in (-4.6, -1.6, 1.6, 4.6): box(m, [-.30, y_, H - .30], [.10, .62, .30], TRIM, .02); box(m, [-.24, y_, H - .30], [.02, .56, .24], FLOOD, .004)
    for i, y_ in enumerate((-6.3, -5.2, 5.2, 6.3)): box(m, [-5.6, y_, 1.42], [.34, .34, .26], TRIM, .04); head([-5.5, y_, 1.92], [.45, -.10 * np.sign(y_), .9], 25 + i % 2, .15, .30)
    # lectern with microphones, monitors, steps
    box(m, [-1.35, 0, 1.82], [.46, .66, 1.08], TRIM, .03); box(m, [-1.10, 0, 1.86], [.02, .60, .92], 24, .01); box(m, [-1.33, 0, 2.38], [.56, .76, .05], TRIM, .015, tilt=np.array([[.97, 0, .24], [0, 1, 0], [-.24, 0, .97]]))
    for sd in (-1, 1): rod(m, [-1.18, sd * .10, 2.40], [-1.42, sd * .04, 2.74], .007, .007, TRIM, 6); rod(m, [-1.42, sd * .04, 2.74], [-1.48, sd * .035, 2.79], .024, .024, CLOTH, 8)
    [box(m, [-.55, y_, 1.42], [.46, .62, .30], TRIM, .04, tilt=np.array([[.86, 0, -.5], [0, 1, 0], [.5, 0, .86]])) for y_ in (-1.7, 1.7)]
    for i in range(5): box(m, [-5.6, -W / 2 - .35 - .30 * i - .15, 1.10 - i * .24], [1.2, .30, .05], ALU, .01)
    [rod(m, [x_, -W / 2 - .2, 2.2], [x_, -W / 2 - 1.85, 1.0], .02, .02, ALU, 6) for x_ in (-6.2, -5.0)]
    # cable cases behind the skirt line
    [box(m, [-D - .7, y_, .42], [.7, 1.1, .8], CLOTH, .03) for y_ in (-3.4, -1.9, 2.8)]
    finish('stage', m, s)
if __name__ == '__main__':
    todo = sys.argv[1:] or ['command', 'rescue', 'patrol', 'cannon', 'hatch', 'sedan', 'tower', 'fence', 'roof', 'seats', 'heli', 'stage']
    if 'command' in todo: van('command', 'command')
    if 'rescue' in todo: van('rescue', 'rescue')
    if 'patrol' in todo: patrol()
    if 'cannon' in todo: cannon()
    if 'tower' in todo: tower()
    if 'fence' in todo: fence()
    if 'roof' in todo: roof()
    if 'seats' in todo: seats()
    if 'heli' in todo: heli()
    if 'stage' in todo: stage()
    for k in CAR:
        if k in todo: car(k)
