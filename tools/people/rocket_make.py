"""Turn the Rocketbox characters into the game's people: assets/people/{people.gz,people.json,*.webp}

Civilians keep their photographed clothes. The police are dressed here: dark blue, with the word on chest, back and cap.
KAPLAN_EXT points at the folder that holds rb/ ; needs numpy, opencv, pillow and node with meshoptimizer
"""
import gzip, json, subprocess, sys, types
from pathlib import Path
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
sys.modules.setdefault('bpy', types.ModuleType('bpy')); sys.path.insert(0, str(Path(__file__).parent))
from rocket_read import BONES, IDX, PAR, OUT, EXT
from assemble import openness, normals
ROOT = Path(__file__).resolve().parents[2]; DST = ROOT / 'assets/people'; TMP = OUT / 'raw'; TMP.mkdir(exist_ok=True); SPAN = 1.1
FONT = '/usr/share/fonts/truetype/freefont/FreeSansBold.ttf'; NAVY = np.array([24, 32, 52.])
HEAD, UPPER, LOWER, EXTRA, KIPPAH, EYE = 0, 1, 2, 3, 4, 6
P = dict(  # name: source, female, police, kippah
    m1=('Male_Adult_02', 0, 0, 1), m2=('Male_Adult_03', 0, 0, 1), m3=('Male_Adult_05', 0, 0, 1), m4=('Male_Adult_06', 0, 0, 0), m5=('Male_Adult_08', 0, 0, 1), m6=('Male_Adult_12', 0, 0, 0), m7=('Male_Adult_14', 0, 0, 1), m8=('Male_Adult_17', 0, 0, 0), m9=('Business_Male_06', 0, 0, 1), m10=('Male_Adult_04', 0, 0, 0),
    m11=('Business_Male_07', 0, 0, 1), m12=('Male_Adult_07', 0, 0, 0), m13=('Male_Adult_13', 0, 0, 1), m14=('Male_Adult_20', 0, 0, 0),
    f1=('Female_Adult_01', 1, 0, 0), f2=('Female_Adult_05', 1, 0, 0), f3=('Female_Adult_09', 1, 0, 0), f4=('Female_Adult_14', 1, 0, 0), f5=('Female_Adult_15', 1, 0, 0), f6=('Female_Adult_02', 1, 0, 0), f7=('Female_Adult_07', 1, 0, 0), f8=('Business_Female_03', 1, 0, 0), f9=('Female_Adult_04', 1, 0, 0),
    p1=('Male_Adult_10', 0, 1, 0), p2=('Security_Female_01', 1, 1, 0), p3=('Police_Male_04', 0, 1, 0), p4=('Police_Male_06', 0, 1, 0), p5=('Police_Female_01', 0, 1, 0))
SKIP = ('shotgun', 'machinegun'); CAP = 5; CAPS = ('m2', 'm3', 'm5', 'm6', 'm7', 'm10', 'm12', 'm14')
def pic(folder, stem, size, mode='RGB'):
    f = next(iter((EXT / 'av' / folder).glob(f'*{stem}.tga')), None)
    if f is None: return None
    im = Image.open(f); im = im.convert('RGBA' if im.mode == 'RGBA' else 'RGB'); return im.resize((size, size), Image.LANCZOS) if im.size != (size, size) else im
def posmap(p, n, uv, t, S):
    """where on the body each texel lies"""
    pos, nor, hit = np.zeros((S, S, 3), np.float32), np.zeros((S, S, 3), np.float32), np.zeros((S, S), bool)
    for a, b, c in t:
        T = np.mod(uv[[a, b, c]], 1.0001) * S; lo = np.maximum(np.floor(T.min(0)).astype(int) - 1, 0); hi = np.minimum(np.ceil(T.max(0)).astype(int) + 2, S)
        d = (T[1, 0] - T[0, 0]) * (T[2, 1] - T[0, 1]) - (T[2, 0] - T[0, 0]) * (T[1, 1] - T[0, 1])
        if abs(d) < 1e-9 or (hi <= lo).any(): continue
        X, Y = np.meshgrid(np.arange(lo[0], hi[0]) + .5, np.arange(lo[1], hi[1]) + .5); u = ((X - T[0, 0]) * (T[2, 1] - T[0, 1]) - (T[2, 0] - T[0, 0]) * (Y - T[0, 1])) / d; v = ((T[1, 0] - T[0, 0]) * (Y - T[0, 1]) - (X - T[0, 0]) * (T[1, 1] - T[0, 1])) / d; e = 1.2 / max(3, np.sqrt(abs(d))); ok = (u > -e) & (v > -e) & (u + v < 1 + e)
        y, x = np.nonzero(ok); u, v = u[ok][:, None], v[ok][:, None]; y += lo[1]; x += lo[0]; pos[y, x] = p[a] * (1 - u - v) + p[b] * u + p[c] * v; nor[y, x] = n[a] * (1 - u - v) + n[b] * u + n[c] * v; hit[y, x] = True
    return pos, nor, hit
def word(txt, w, h, ink=(236, 238, 240), bg=None, line=None):
    im = Image.new('RGBA', (w, h), (*(bg or (0, 0, 0)), 255 if bg else 0)); d = ImageDraw.Draw(im); s = h
    while True:
        f = ImageFont.truetype(FONT, s); b = d.textbbox((0, 0), txt, font=f, direction='rtl' if any('\u0590' < c < '\u05ff' for c in txt) else 'ltr')
        if b[2] - b[0] < w * .94 and b[3] - b[1] < h * .80: break
        s -= 2
    d.text(((w - b[2] - b[0]) / 2, (h - b[3] - b[1]) / 2), txt, font=f, fill=(*ink, 255), direction='rtl' if any('\u0590' < c < '\u05ff' for c in txt) else 'ltr')
    if line: d.rectangle((2, 2, w - 3, h - 3), outline=(*line, 255), width=max(2, h // 26))
    return np.asarray(im, np.float32)
def decal(tex, M, at, size, art, back=False, shade=True):
    """project a word straight onto the chest (or the back)"""
    pos, nor, hit = M; s = -1 if back else 1; u = (pos[..., 1] - at[0]) / size[0] * s + .5; v = .5 - (pos[..., 2] - at[1]) / size[1]; m = hit & (nor[..., 0] * s > .25) & (u > 0) & (u < 1) & (v > 0) & (v < 1); h, w = art.shape[:2]; a = cv2.remap(art, (u * w - .5).astype(np.float32), (v * h - .5).astype(np.float32), cv2.INTER_AREA if False else cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT); k = (a[..., 3:] / 255) * m[..., None]; l = tex.mean(-1, keepdims=True); fold = np.clip(l / np.maximum(cv2.GaussianBlur(l[..., 0], (0, 0), 12)[..., None], 6), .55, 1.35) if shade else 1; tex[:] = tex * (1 - k) + np.clip(a[..., :3] * fold, 0, 255) * k
def lum(a): return (a * [.3, .59, .11]).sum(-1)
def paint(tex, m, rgb, keep=.75, mean=None):
    """recolour cloth, folds and seams kept"""
    l = lum(tex); mu = mean or np.median(l[m]) ; k = np.clip((l / max(mu, 8)), .25, 2.2) ** keep; out = np.clip(k[..., None] * np.array(rgb, float), 0, 255); w = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2)[..., None]; tex[:] = tex * (1 - w) + out * w
def skinlike(tex, ref):
    """bare arms and hands: pixels whose colour family is the face's"""
    f = tex / np.maximum(tex.sum(-1, keepdims=True), 1); r = ref / ref.sum(); d = np.linalg.norm(f - r, axis=-1); l = lum(tex); return (d < .052) & (l > .42 * lum(ref)) & (l < 1.75 * lum(ref))
def garments(T, M, cloth, waist, arms):
    """upper garment 1, lower garment 0: by height, and close to the waist by which of the two the colour belongs to"""
    z = M[0][..., 2]; L = cv2.cvtColor(cv2.bilateralFilter(np.clip(T, 0, 255).astype(np.uint8), 7, 40, 5), cv2.COLOR_RGB2LAB).astype(np.float32); body = cloth & ~arms; up, dn = body & (z > waist + .16) & (z < waist + .42), body & (z < waist - .42) & (z > waist - .75); out = ((z > waist) | arms).astype(np.float32); mid = body & (z < waist + .22) & (z > waist - .42)
    if up.sum() < 500 or dn.sum() < 500: return out
    def far(m):
        q = L[m]; q = q[:: max(1, len(q) // 6000)]; _, _, c = cv2.kmeans(q, 5, None, (3, 30, .5), 2, cv2.KMEANS_PP_CENTERS); return np.min([np.linalg.norm((L[mid] - k) * [.7, 1.2, 1.2], axis=1) for k in c], 0)
    d = far(dn) - far(up) + (z[mid] - waist) * 60; v = np.zeros(z.shape, np.float32); v[mid] = np.clip(d / 14, -1, 1); k = cv2.GaussianBlur(mid.astype(np.float32), (0, 0), 3.) + 1e-3; v = cv2.GaussianBlur(v, (0, 0), 3.) / k; out[mid] = np.clip(v[mid] * 3 + .5, 0, 1); return out
def kippah(p, t, n, J):
    c = np.array([J[IDX['Head']][0] + .005, 0, p[:, 2].max() - .095]); up = np.array([-.46, 0, .888]); up /= np.linalg.norm(up); e1 = np.array([0, 1., 0]); e2 = np.cross(up, e1); R, K = 7, 20; tri = p[t].astype('f4'); V, r = [], np.zeros((R + 1, K))
    for i in range(R + 1):
        for j in range(K):
            th, ph = i / R * .80, j / K * 6.2832; d = np.cos(th) * up + np.sin(th) * (np.cos(ph) * e1 + np.sin(ph) * e2); a, b, q = tri[:, 0] - c, tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]; h = np.cross(d, q); det = (b * h).sum(1); g = np.where(np.abs(det) < 1e-12, 1, det); s = -a; u = (s * h).sum(1) / g; qv = np.cross(s, b); v = (qv @ d) / g; w = (q * qv).sum(1) / g; ok = (np.abs(det) > 1e-12) & (u >= -1e-4) & (v >= -1e-4) & (u + v <= 1.0001) & (w > 0); r[i, j] = w[ok].max() if ok.any() else .1
    r[0] = r[0].mean()
    for _ in range(3): r = .5 * r + .25 * (np.roll(r, 1, 1) + np.roll(r, -1, 1)); r[1:-1] = .5 * r[1:-1] + .25 * (r[:-2] + r[2:])
    r += .0055 - .0025 * (np.arange(R + 1)[:, None] / R)
    for i in range(R + 2):
        k = min(i, R); th = k / R * .80
        for j in range(K): ph = j / K * 6.2832; d = np.cos(th) * up + np.sin(th) * (np.cos(ph) * e1 + np.sin(ph) * e2); V.append(c + d * (r[k, j] - (.009 if i > R else 0)))
    V = np.array(V); f = np.array([[i * K + j, (i + 1) * K + j, (i + 1) * K + (j + 1) % K, i * K + (j + 1) % K] for i in range(R + 1) for j in range(K)]); N = normals(V, f)
    if (N[:K * 3] @ up).mean() < 0: f = f[:, ::-1]; N = -N
    return V, N, np.concatenate([f[:, :3], f[:, [0, 2, 3]]])
def cap(p, t, eye):
    """a baseball cap that fits this head and its hair"""
    c = np.array([eye[0] - .075, 0, eye[2] + .035]); K, R = 32, 8; tri = p[t].astype('f4'); tri = tri[tri[:, :, 2].min(1) > c[2] - .13]; rim = lambda ph: np.radians(6 + 13 * np.cos(ph)); r = np.zeros((R + 1, K)); D = np.zeros((R + 1, K, 3))
    for i in range(R + 1):
        for j in range(K):
            ph = j / K * 6.28319; e = rim(ph) + (np.pi / 2 - rim(ph)) * (i / R) ** .92; d = np.array([np.cos(e) * np.cos(ph), np.cos(e) * np.sin(ph), np.sin(e)]); D[i, j] = d; a, b, q = c - tri[:, 0], tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]; h = np.cross(d, q); det = (b * h).sum(1); g = np.where(np.abs(det) < 1e-12, 1, det); u = (a * h).sum(1) / g; qv = np.cross(a, b); v = (qv @ d) / g; w = (q * qv).sum(1) / g; ok = (np.abs(det) > 1e-12) & (u >= -1e-4) & (v >= -1e-4) & (u + v <= 1.0001) & (w > 0); r[i, j] = w[ok].max() if ok.any() else .1
    r[-1] = r[-1].mean(); r = np.clip(r, .085, np.percentile(r, 72))
    for _ in range(4): r = np.maximum(r, .5 * r + .25 * (np.roll(r, 1, 1) + np.roll(r, -1, 1))); r[1:-1] = np.maximum(r[1:-1], .5 * r[1:-1] + .25 * (r[:-2] + r[2:]))
    for _ in range(3): r = .5 * r + .25 * (np.roll(r, 1, 1) + np.roll(r, -1, 1)); r[1:-1] = .5 * r[1:-1] + .25 * (r[:-2] + r[2:])
    r += .0055; r[1:-2] += .004 * np.sin(np.linspace(0, np.pi, R - 2))[:, None]; V = [*(c + D * r[..., None]).reshape(-1, 3), *(c + D[0] * (r[0] - .012)[:, None])]; F = [[i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j] for i in range(R) for j in range(K)] + [[(R + 1) * K + j, (R + 1) * K + (j + 1) % K, (j + 1) % K, j] for j in range(K)]; o = len(V); M = 13; A = np.linspace(-1, 1, M)
    top = c + np.array([0, 0, r[-1, 0] + .001]); [V.append(top + [.007 * np.cos(a), .007 * np.sin(a), z]) for z in (0, .004) for a in np.linspace(0, 6.283, 7)[:6]]; F += [[o + i, o + (i + 1) % 6, o + 6 + (i + 1) % 6, o + 6 + i] for i in range(6)] + [[o + 6, o + 7, o + 8, o + 9], [o + 6, o + 9, o + 10, o + 11]]; o = len(V)
    for lay in (0, -.0035):                                   # the peak, curved over the brow
        for k in np.linspace(0, 1, 4):
            for a in A: ph = a * .92; e = rim(ph); q = np.interp((ph % 6.28319) / 6.28319 * K, np.arange(K + 1), np.r_[r[0], r[0][0]]); b = c + np.array([np.cos(e) * np.cos(ph), np.cos(e) * np.sin(ph), np.sin(e)]) * (q - .003); V.append(b + np.array([(.082 * k) * (1 - abs(a) ** 3.2) + .003 * k, 0, -.010 * k - .016 * k * k - .012 * k * a * a + lay]))
    for lay in (0, 1): F += [[o + lay * 4 * M + i * M + j + q_ for q_ in ((0, M, M + 1, 1) if lay == 0 else (0, 1, M + 1, M))] for i in range(3) for j in range(M - 1)]
    F += [[o + 3 * M + j, o + 7 * M + j, o + 7 * M + j + 1, o + 3 * M + j + 1] for j in range(M - 1)]; V, F = np.array(V), np.array(F); return V, normals(V, F), np.concatenate([F[:, :3], F[:, [0, 2, 3]]])
def winter(src, T):
    """dressed for a December night: dark tights under a skirt, and a plain front instead of a loud pattern"""
    S = len(T); y, x = np.mgrid[0:S, 0:S] / S; global TIGHTS; TIGHTS = np.zeros((S, S), bool)
    if src in ('Female_Adult_02', 'Business_Female_03'):
        m = (((y > .70) & ((x < .30) | (x > .70))) | ((y > .12) & (y < .30) & (((x > .13) & (x < .32)) | ((x > .68) & (x < .87))))) & (T[..., 0] > T[..., 1] * 1.16) & (lum(T) > 70); m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9))).astype(bool); paint(T, m, (40, 37, 42) if src[0] == 'F' else (30, 27, 27), .5); TIGHTS = m
    if src == 'Male_Adult_13':                        # the knit of the back, over the diamonds of the front
        a = T[int(.10 * S):int(.40 * S), int(.36 * S):int(.65 * S)]; y0, y1, x0, x1 = int(.485 * S), int(.80 * S), int(.352 * S), int(.652 * S); b = cv2.resize(a, (x1 - x0, y1 - y0)); k = np.zeros((S, S), np.float32); k[y0:y1, x0:x1] = 1
        k = cv2.GaussianBlur(k, (0, 0), 1.5)[..., None]; full = T.copy(); full[y0:y1, x0:x1] = b; full[y0:y1, int(.4975 * S):int(.5025 * S)] *= .45; T[:] = T * (1 - k) + full * k
    return T
def place(im, S, fill=None):
    return np.asarray(im.resize((S, S), Image.LANCZOS), np.float32)
meta = {}; body, head, extra, nrm = [], [], [], []; BS, HS, XS, NS = 768, 768, 512, 512
for k, (src, fem, pol, kip) in P.items():
    d = np.load(OUT / f'rb_{src}.npz'); p, n, uv, w, mat, eye, t, J, B = (d[q] for q in ('p', 'n', 'uv', 'w', 'mat', 'eye', 't', 'J', 'B')); mats = [m.split('_', 1)[1] for m in d['mats']]
    if k == 'p1':                                     # the cap and face of another man on the jacket
        e = np.load(OUT / 'rb_Male_Adult_17.npz'); hm = [i for i, m in enumerate(e['mats']) if m.endswith('head')][0]; keep = np.array([mats[m] == 'body' for m in mat]); vm = e['mat'] == hm; off = J[IDX['Neck']] - e['J'][IDX['Neck']]; o = len(p); mt = keep[t[:, 0]]; et = e['t'][vm[e['t'][:, 0]]] + o
        p = np.concatenate([p, e['p'] + off]); n = np.concatenate([n, e['n']]); uv = np.concatenate([uv, e['uv']]); w = np.concatenate([w, e['w']]); mat = np.concatenate([mat, np.full(len(e['p']), len(mats))]); eye = np.concatenate([eye, e['eye']]); t = np.concatenate([t[mt], et]); mats = mats + ['head']
        for b in ('Head', 'MJaw', 'LEyeBlinkTop', 'REyeBlinkTop'): J[IDX[b]] = e['J'][IDX[b]] + off
    name = np.array(mats)[mat]; use = ~np.isin(name, SKIP); t = t[use[t[:, 0]]]
    if src == 'Business_Male_07': c_ = np.mod(uv[t].mean(1), 1.0001); t = t[~((name[t[:, 0]] == 'body') & (c_[:, 0] > .34) & (c_[:, 0] < .66) & (c_[:, 1] > .825))]      # no tie
    part = np.full(len(p), EXTRA); legs = w[:, [IDX[f'{s} {b}'] for s in 'LR' for b in ('Thigh', 'Calf', 'Foot', 'Toe0')]].sum(1)
    part[name == 'body'] = np.where((legs > .5) | (p[:, 2] < J[IDX['Pelvis'], 2] - .02), LOWER, UPPER)[name == 'body']; hands_ = w[:, [i for i, b in enumerate(BONES) if 'Hand' in b or 'Finger' in b]].sum(1) > .35; part[(part == LOWER) & hands_] = UPPER; part[name == 'head'] = HEAD; part[(name == 'head') & (eye > .5)] = EYE
    # a triangle belongs to one garment
    pt = part[t]; mix = (pt[:, 0] != pt[:, 1]) | (pt[:, 1] != pt[:, 2]); u_, inv = np.unique(np.c_[t[mix].ravel(), np.repeat(np.sort(pt[mix], 1)[:, 1], 3)], axis=0, return_inverse=True); o = len(p); t = t.copy(); t[mix] = (inv.ravel() + o).reshape(-1, 3); s_ = u_[:, 0]; p, n, uv, w, name, eye = np.concatenate([p, p[s_]]), np.concatenate([n, n[s_]]), np.concatenate([uv, uv[s_]]), np.concatenate([w, w[s_]]), np.concatenate([name, name[s_]]), np.concatenate([eye, eye[s_]]); part = np.concatenate([part, u_[:, 1]])
    # --- pictures
    H = np.asarray(pic('Male_Adult_17' if k == 'p1' else src, 'head_color', 1024), np.float32).copy(); T = winter(src, np.asarray(pic(src, 'body_color', 1024), np.float32).copy()); isb = name[t[:, 0]] == 'body'; Mb = posmap(p, n, uv, t[isb], 1024); ish = name[t[:, 0]] == 'head'; face = posmap(p, n, uv, t[ish], 512); hp, hn, hh = face; fr = hh & (hn[..., 0] > .6) & (hp[..., 2] > J[IDX['Head'], 2] + .02) & (hp[..., 2] < J[IDX['Head'], 2] + .09); ref = np.median(cv2.resize(H, (512, 512), interpolation=cv2.INTER_AREA)[fr], 0) if fr.any() else np.array([190, 140, 115.])
    hands = posmap(p, n, uv, t[isb & hands_.take(np.minimum(t[:, 0], len(hands_) - 1)) & (t[:, 0] < len(hands_))], 1024)[2] if hands_.any() else np.zeros((1024, 1024), bool)
    skin = skinlike(T, ref) & Mb[2] & (cv2.blur(skinlike(T, ref).astype(np.float32), (9, 9)) > .6); 
    if src in ('Male_Adult_05', 'Female_Adult_05', 'Female_Adult_14', 'Female_Adult_09', 'Male_Adult_02', 'Female_Adult_04', 'Female_Adult_07', 'Business_Female_03'): skin &= False       # beige cloth is not skin
    if src == 'Police_Female_01': skin &= False
    skin |= cv2.dilate(hands.astype(np.uint8), np.ones((3, 3))).astype(bool) if src not in ('Police_Female_01',) else False; low = Mb[2] & (Mb[0][..., 2] < J[IDX['Pelvis'], 2] - .02) & ~hands; top = Mb[2] & ~low; shoe = Mb[2] & (Mb[0][..., 2] < .085)
    if hands.any():                                   # a cuff that reaches over the wrist is cloth: past the knuckle line all is hand, before it only what looks like skin
        q = Mb[0]; s_ = np.zeros(q.shape[:2], np.float32)
        for S_, sg in (('L', 1), ('R', -1)):
            a, b = J[IDX[f'{S_} Forearm']], J[IDX[f'{S_} Hand']]; u = (b - a) / np.linalg.norm(b - a); m_ = np.sign(q[..., 1]) == np.sign(b[1]); s_[m_] = ((q - b) @ u)[m_]
        near_ = cv2.dilate(hands.astype(np.uint8), np.ones((3, 3))).astype(bool); like = skinlike(T, ref); cuff = near_ & (s_ < .045) & ~(like & (s_ > (.012 if src in ('Male_Adult_05', 'Female_Adult_05', 'Female_Adult_14', 'Female_Adult_09', 'Male_Adult_02') else -.2)))
        if src not in ('Police_Female_01',): skin &= ~cuff; low &= ~cuff; top |= cuff
    chest, hipz = J[IDX['Spine2'], 2], J[IDX['Pelvis'], 2]
    if k == 'p1':
        l = lum(T); c = top & ~skin; hi = c & (l > 1.9 * np.median(l[c])); T[hi] = np.median(T[c], 0); paint(T, c, NAVY, .55); paint(T, low & ~shoe, NAVY * .92, .8); paint(T, shoe, (26, 26, 28), .6); decal(T, Mb, (0, chest + .035), (.30, .085), word('משטרה', 620, 176), back=True); decal(T, Mb, (.085, chest - .01), (.105, .034), word('משטרה', 300, 96, bg=(20, 27, 45)))
        cap = hh & (hp[..., 2] > J[IDX['Head'], 2] + .118); cap = cv2.resize(cap.astype(np.uint8), (1024, 1024)).astype(bool); paint(H, cap & (lum(H) < 70), NAVY * .9, .4)
    if k == 'p2':
        paint(T, top & ~skin, NAVY * 1.02, .8); paint(T, low & ~shoe, NAVY * .92, .8); decal(T, Mb, (0, chest + .02), (.28, .080), word('משטרה', 620, 176), back=True); decal(T, Mb, (.075, chest - .035), (.115, .040), word('משטרה', 300, 104, bg=(21, 28, 46)))
        decal(T, Mb, (-.075, chest - .035), (.115, .040), word('POLICE', 300, 104, bg=(21, 28, 46)))
    if k == 'p3':
        hsv = cv2.cvtColor(H.astype(np.uint8), cv2.COLOR_RGB2HSV); red = ((hsv[..., 0] < 9) | (hsv[..., 0] > 168)) & (hsv[..., 1] > 120); up = cv2.resize((hh & (hp[..., 2] > J[IDX['Head'], 2] + .10)).astype(np.uint8), (1024, 1024)).astype(bool); red = cv2.morphologyEx((red & up).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9))).astype(bool); paint(H, red, (38, 62, 40), .7); paint(T, top & ~skin, (47, 52, 45), .7); paint(T, low & ~shoe, (44, 49, 42), .75); decal(T, Mb, (0, chest + .02), (.24, .07), word('משטרה', 620, 176), back=True)
    if k == 'p4':
        l = lum(T); white = top & ~skin & (l > 150) & (cv2.blur((l > 150).astype(np.float32), (15, 15)) > .55); paint(T, white, (58, 66, 80), .9); decal(T, Mb, (0, chest - .055), (.23, .085), word('משטרה', 620, 200, bg=(17, 18, 20))); decal(T, Mb, (0, chest - .03), (.27, .085), word('משטרה', 620, 176, bg=(17, 18, 20)), back=True)
    if k == 'p5': paint(T, Mb[2] & (lum(T) < 90), (34, 42, 62), .55); T[851:1000, 515:587] = (24, 30, 46); q = np.rot90(cv2.resize(word('משטרה', 620, 310, bg=(20, 26, 40)), (108, 54), interpolation=cv2.INTER_AREA), -1); r_ = T[893:893 + 108, 524:524 + 54]; r_[:] = r_ * (1 - q[..., 3:] / 255.) + q[..., :3] * (q[..., 3:] / 255.); decal(T, Mb, (0, chest - .075), (.22, .075), word('משטרה', 620, 200, bg=(16, 20, 32)))
    dye = Mb[2] & ~skin & ~shoe & ~TIGHTS & ~(cv2.dilate(((lum(T) > 150) & bool(pol)).astype(np.uint8), np.ones((3, 3))) > 0); aw = w[:, [i for i, b in enumerate(BONES) if any(q in b for q in ('UpperArm', 'Forearm', 'Hand', 'Finger'))]].sum(1) > .5; up = garments(T, Mb, dye, hipz + .02, cv2.dilate(posmap(p, n, uv, t[isb & aw[t].all(1)], 1024)[2].astype(np.uint8), np.ones((3, 3))).astype(bool)); dye = cv2.GaussianBlur((cv2.dilate(dye.astype(np.uint8), np.ones((5, 5))) * (1 - cv2.dilate((skin & Mb[2]).astype(np.uint8), np.ones((3, 3))))).astype(np.float32), (0, 0), 1.); g_ = dict(f7=1.65, f9=1.45, m14=1.5, m12=1.2).get(k)      # dark cloth takes no dye: a little light on it
    if g_: T *= 1 + (g_ - 1) * (up * dye)[..., None]
    avg = [float(lum(T)[m & ~skin & ~shoe].mean()) if (m & ~skin & ~shoe).any() else 90 for m in (top, low)]
    body.append(Image.fromarray(np.dstack([np.clip(T, 0, 255), 64 + dye * 191]).astype(np.uint8)).resize((BS, BS), Image.LANCZOS)); head.append(Image.fromarray(np.clip(H, 0, 255).astype(np.uint8)).resize((HS, HS), Image.LANCZOS))
    nb = np.asarray(pic(src, 'body_normal', NS), np.float32).copy(); nb[..., 2] = cv2.resize(cv2.dilate(up, np.ones((3, 3))) if False else up, (NS, NS), interpolation=cv2.INTER_AREA) * 255; nrm.append(Image.fromarray(np.clip(nb, 0, 255).astype(np.uint8)))
    xs = [m for m in dict.fromkeys(mats) if m not in ('body', 'head') + SKIP]; X = np.zeros((XS, XS, 4), np.float32); X[..., 3] = 255; g = 1 if len(xs) < 2 else 2; c = XS // g
    for i, m in enumerate(xs[:4]):
        im = pic(src, m + '_color', c)
        if im is None: print('no picture for', k, m); continue
        a = np.asarray(im.convert('RGBA'), np.float32).copy(); x, y = (i % g) * c, (i // g) * c
        if m == 'opacity' : 
            q = a[..., 3:] / 255; f = cv2.GaussianBlur(a[..., :3] * q, (0, 0), 6) / np.maximum(cv2.GaussianBlur(q[..., 0], (0, 0), 6)[..., None], .02); a[..., :3] = np.where(q > .15, a[..., :3], np.clip(f, 0, 255))
        else: a[..., 3] = 255
        if pol and m in ('hat', 'helmet'): l = np.ones((c, c), bool); paint(a[..., :3], l, NAVY * (1. if m == 'hat' else .8), .45)
        X[y:y + c, x:x + c] = a; q = name == m; uv[q] = np.clip(np.mod(uv[q], 1.0001), .004, .996) / g + [(i % g) / g, (i // g) / g]
    extra.append(Image.fromarray(np.clip(X, 0, 255).astype(np.uint8)))
    if k == 'p2':                                     # the word on the cap
        q = name == 'hat'; Mh = posmap(p, n, uv, t[q[t[:, 0]]], XS); zc = np.percentile(p[q][:, 2], 58); a = np.asarray(extra[-1], np.float32).copy(); r = a[..., :3].copy(); decal(r, Mh, (0, zc), (.075, .026), word('משטרה', 300, 104), shade=False); a[..., :3] = r; extra[-1] = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    if not pol and k in CAPS:
        V, N, F = cap(p, t[np.isin(part[t[:, 0]], [HEAD, EXTRA])], J[IDX['LEyeBlinkTop']]); o = len(p); hw = np.zeros((len(V), len(BONES))); hw[:, IDX['Head']] = 1; p, n, w = np.concatenate([p, V]), np.concatenate([n, N]), np.concatenate([w, hw]); uv = np.concatenate([uv, np.zeros((len(V), 2))]); part = np.concatenate([part, np.full(len(V), CAP)]); t = np.concatenate([t, F + o])
    if kip: V, N, F = kippah(p, t[np.isin(part[t[:, 0]], [HEAD, EXTRA])], n, J); o = len(p); hw = np.zeros((len(V), len(BONES))); hw[:, IDX['Head']] = 1; p, n, w = np.concatenate([p, V]), np.concatenate([n, N]), np.concatenate([w, hw]); uv = np.concatenate([uv, np.zeros((len(V), 2))]); part = np.concatenate([part, np.full(len(V), KIPPAH)]); t = np.concatenate([t, F + o])
    floor = p[:, 2].min(); ao = np.clip(openness(p[t[~np.isin(part[t[:, 0]], [EXTRA, KIPPAH, CAP])]].reshape(-1, 9), p, n, .26) * 1.22, 0, 1); ao[part == EYE] = np.clip(ao[part == EYE] * 1.2, .5, 1); top4 = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, top4, 1); ww /= ww.sum(1, keepdims=True)
    np.concatenate([p - [0, 0, floor], n, uv, part[:, None], ao[:, None], top4, ww], 1).astype('<f4').tofile(TMP / f'{k}.v'); t.astype('<u4').tofile(TMP / f'{k}.i')
    meta[k] = dict(joints=(J - [0, 0, floor]).round(5).tolist(), rest=B.round(5).tolist(), i=len(body) - 1, avg=[round(a) for a in avg], police=bool(pol), female=bool(fem), kippah=bool(kip), cap=k in CAPS and not pol, tall=round(float(p[:, 2].max()), 3)); print(k, src, len(p), 'verts', len(t), 'tris', 'skin %.2f' % (skin & Mb[2]).mean(), 'avg', meta[k]['avg'], xs, flush=True)
# --- the horses: coat, reins, and a police cloth over the back
hz = np.load(OUT / 'rb_horse_mesh.npz'); mv = np.load(OUT / 'rb_horse.npz')
def cloth(p, t, w):
    """a blanket laid over the back behind the saddle: rays from inside the barrel find the coat"""
    X, A = np.linspace(-.80, -.12, 13), np.radians(np.linspace(-118, 118, 31)); tri = p[t].astype('f4'); V, U = np.zeros((13, 31, 3)), np.zeros((13, 31, 2)); r = np.zeros((13, 31))
    for i, x in enumerate(X):
        near = tri[(tri[:, :, 0].min(1) < x) & (tri[:, :, 0].max(1) > x)]
        for j, a in enumerate(A):
            o, d = np.array([x, 0, 1.18]), np.array([0, np.sin(a), np.cos(a)]); e1, e2 = near[:, 1] - near[:, 0], near[:, 2] - near[:, 0]; h = np.cross(d, e2); det = (e1 * h).sum(1); g = np.where(np.abs(det) < 1e-12, 1, det); s = o - near[:, 0]; u = (s * h).sum(1) / g; q = np.cross(s, e1); v = (q @ d) / g; k = (e2 * q).sum(1) / g; ok = (np.abs(det) > 1e-12) & (u >= 0) & (v >= 0) & (u + v <= 1) & (k > 0); r[i, j] = k[ok].max() if ok.any() else .28
    r = np.minimum(r, cv2.blur(r.astype('f4'), (5, 5)) + .02); r = cv2.GaussianBlur(r.astype('f4'), (0, 0), 1.); r += .016 + .010 * np.clip((np.abs(np.degrees(A)) - 80) / 38, 0, 1) + .006 * np.sin(np.arange(13)[:, None] * 1.7) * np.clip((np.abs(np.degrees(A)) - 70) / 48, 0, 1)
    for i, x in enumerate(X):
        for j, a in enumerate(A): V[i, j] = [x, r[i, j] * np.sin(a), 1.18 + r[i, j] * np.cos(a)]; U[i, j] = [.004 + .992 * j / 30, .504 + .492 * (1 - i / 12)]
    V = V.reshape(-1, 3); q = np.array([[i * 31 + j, i * 31 + j + 1, i * 31 + j + 32, i * 31 + j + 31] for i in range(12) for j in range(30)]); N = normals(V, q)
    if (N * (V - [0, 0, 1.18])).sum(1).mean() < 0: q = q[:, ::-1]; N = -N
    D = np.linalg.norm(p[None, :, :] - V[:, None], axis=2); k = np.argsort(D, 1)[:, :6]; W = w[k].mean(1); return V, N, U.reshape(-1, 2), W, np.concatenate([q[:, :3], q[:, [0, 2, 3]]])
for k, tag, src in (('h1', 'a', 'horse_brown_saddle'), ('h2', 'b', 'horse_lightbrown_saddle')):
    D_ = EXT / 'av' / ('Horse_Brown_Saddle_01' if tag == 'a' else 'Horse_LightBrown_Saddle_01'); p, n, uv, w, mat, t, J = (hz[tag + q] for q in ('p', 'n', 'uv', 'w', 'mat', 't', 'J')); T = np.asarray(Image.open(D_ / f'{src}_color.tga').convert('RGB').resize((1024, 1024), Image.LANCZOS), np.float32); hsv = cv2.cvtColor(T.astype(np.uint8), cv2.COLOR_RGB2HSV); M_ = posmap(p, n, uv, t[mat[t[:, 0]] == 0], 1024)
    coat = M_[2] & (cv2.blur((hsv[..., 1] > 60).astype(np.float32), (13, 13)) > .4); T = np.clip(T * (1.35 if tag == 'a' else .86), 0, 255); avg = float(lum(T)[coat].mean()); body.append(Image.fromarray(np.dstack([T, 64 + 191 * cv2.GaussianBlur(coat.astype(np.float32), (0, 0), 1.5)]).astype(np.uint8)).resize((BS, BS), Image.LANCZOS)); head.append(Image.new('RGB', (HS, HS)))
    h = np.asarray(Image.open(D_ / f'{src}_bump.tga').convert('L').resize((1024, 1024), Image.LANCZOS), np.float32); gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0) / 8, cv2.Sobel(h, cv2.CV_32F, 0, 1) / 8; nrm.append(Image.fromarray(np.dstack([np.clip(128 - gx * 4, 0, 255), np.clip(128 - gy * 4, 0, 255), np.full_like(h, 255)]).astype(np.uint8)).resize((NS, NS), Image.LANCZOS))
    X = np.zeros((XS, XS, 4), np.float32); X[..., 3] = 255; X[:256, :256, :3] = np.asarray(Image.open(D_ / 'horse_reins_color.tga').convert('RGB').resize((256, 256), Image.LANCZOS)); b = np.zeros((1024, 2048, 3), np.float32) + NAVY * 1.05; b += np.random.default_rng(4).normal(0, 5, (1024, 2048, 1)); b[930:985] = (196, 200, 204); b[905:930] = b[985:1010] = (188, 196, 40); b[:, 60:110] = b[:, 1938:1988] = (196, 200, 204)
    for x0, turn_ in ((150, -1), (1390, 1)): a = word('משטרה', 640, 330); a = np.rot90(a, turn_)[::-1]; a = cv2.resize(a, (250, 700)); x1 = x0 + (110 if x0 < 900 else 145); y1 = 120; q = a[..., 3:] / 255; b[y1:y1 + 700, x1:x1 + 250] = b[y1:y1 + 700, x1:x1 + 250] * (1 - q) + a[..., :3] * q
    X[256:, :, :3] = cv2.resize(np.clip(b, 0, 255), (512, 256), interpolation=cv2.INTER_AREA); extra.append(Image.fromarray(np.clip(X, 0, 255).astype(np.uint8))); part = np.where(mat == 2, EXTRA, UPPER); uv = uv.copy(); uv[mat == 2] = np.clip(np.mod(uv[mat == 2], 1.0001), .004, .996) * .5
    V, N, U, W, F = cloth(p, t[mat[t[:, 0]] == 0], w); o = len(p); p, n, uv, w, part, t = np.concatenate([p, V]), np.concatenate([n, N]), np.concatenate([uv, U]), np.concatenate([w, W]), np.concatenate([part, np.full(len(V), EXTRA)]), np.concatenate([t, F + o]); ao = np.clip(openness(p[t].reshape(-1, 9), p, n, .5) * 1.2, 0, 1); top4 = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, top4, 1); ww /= ww.sum(1, keepdims=True)
    np.concatenate([p, n, uv, part[:, None], ao[:, None], top4, ww], 1).astype('<f4').tofile(TMP / f'{k}.v'); t.astype('<u4').tofile(TMP / f'{k}.i'); P[k] = None; meta[k] = dict(joints=J.round(5).tolist(), i=len(body) - 1, avg=[round(avg), round(avg)], horse=True, tall=2.0); print(k, len(p), 'verts', len(t), 'tris, coat', round(avg), flush=True)
hand = [i for i, b in enumerate(BONES) if 'Hand' in b or 'Finger' in b]; (TMP / 'list.json').write_text(json.dumps(dict(ids=list(P), hand=hand, big=['h1', 'h2']))); subprocess.run(['node', str(Path(__file__).parent / 'lod_rb.mjs'), str(TMP), str(ROOT / 'work/node/node_modules/meshoptimizer/index.js')], check=True); V, I, nv, ni = [], [], 0, 0
for k in P:
    lods = []
    for l in range(5):
        v = np.fromfile(TMP / f'{k}.{l}.v', '<f4').reshape(-1, 18); i = np.fromfile(TMP / f'{k}.{l}.i', '<u4'); o = np.zeros(len(v), np.dtype([('p', '<i2', 3), ('part', 'u1'), ('ao', 'u1'), ('n', 'i1', 4), ('uv', '<u2', 2), ('j', 'u1', 4), ('w', 'u1', 4)]))
        o['p'] = np.round((v[:, :3] - [0, 0, 1]) / (SPAN * (2 if k[0] == 'h' else 1)) * 32767); q = v[:, 3:6] / np.maximum(np.linalg.norm(v[:, 3:6], axis=1, keepdims=True), 1e-6); o['n'][:, :3] = np.round(q * 127); o['uv'] = np.round(np.clip(v[:, 6:8], 0, 1) * 65535); o['part'] = v[:, 8].round(); o['ao'] = np.round(np.clip(v[:, 9], 0, 1) * 255); o['j'] = v[:, 10:14].round(); q = np.floor(v[:, 14:18] * 255); q[:, 0] += 255 - q.sum(1); o['w'] = q; V.append(o.tobytes()); I.append((i + nv).astype('<u4')); lods.append([ni, len(i), int((TMP / f'{k}.{l}.n').read_text())]); nv += len(v); ni += len(i)
    meta[k]['lods'] = lods
c = np.load(OUT / 'rb_loops.npz'); clip = np.round(c['q'] * 32767).astype('<i2').tobytes() + np.round(c['H'] * 10000).astype('<i2').tobytes() + np.round(mv['q'] * 32767).astype('<i2').tobytes() + np.round(mv['H'] * 10000).astype('<i2').tobytes(); I = np.concatenate(I); [f.unlink() for f in DST.glob('*')]; (DST / 'people.gz').write_bytes(gzip.compress(b''.join(V) + I.tobytes() + clip, 9, mtime=0))
for lst, nm, q in ((body, 'body', 84), (head, 'head', 86), (extra, 'extra', 82), (nrm, 'nrm', 82)): [im.save(DST / f'{nm}{i:02d}.webp', quality=q, method=4, exact=True) for i, im in enumerate(lst)]
info = dict(span=SPAN, verts=nv, indices=ni, frames=len(c['q']), bones=len(BONES), names=BONES, parent=[-1 if b not in PAR else IDX[PAR[b]] for b in BONES], hipRef=float(c['hipRef']), palm=c['palmR'].round(4).tolist(), walk=c['speed'].round(3).tolist(), clips={str(a): [int(s), int(l), round(float(f), 2)] for a, s, l, f in zip(c['names'], c['start'], c['lens'], c['fps'])}, people=meta, horse=dict(frames=len(mv['q']), parent=mv['parent'].tolist(), stride=float(mv['stride']), walk=[0, int(mv['walk'])], stand=[int(mv['walk']), int(mv['stand'])]))
(DST / 'people.json').write_text(json.dumps(info, separators=(',', ':'))); print(nv, 'verts', ni // 3, 'tris', (DST / 'people.gz').stat().st_size // 1024, 'KB', {k: [l[1] // 3 for l in meta[k]['lods']] for k in meta}, {n: sum(f.stat().st_size for f in DST.glob(n + '*')) // 1024 for n in ('body', 'head', 'extra', 'nrm')})
