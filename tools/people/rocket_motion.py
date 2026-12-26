"""Cut the Rocketbox motion into loops and pose flags on top: work/people/rb_loops.npz

Rotations are world rotations of each bone, the same for every body; a body turns them into skinning with its own rest pose.
"""
import sys, types
from pathlib import Path
import numpy as np
sys.modules.setdefault('bpy', types.ModuleType('bpy')); sys.path.insert(0, str(Path(__file__).parent))
from rocket_read import BONES, IDX, PAR, OUT
D = np.load(OUT / 'rbc_all.npz'); REF = np.load(OUT / 'rb_Male_Adult_02.npz'); J, B = REF['J'], REF['B']; I = IDX
OFF = {b: B[I[PAR[b]]].T @ (J[I[b]] - J[I[PAR[b]]]) for b in BONES if b in PAR}
def fk(G, H):
    P = np.zeros((len(G), len(BONES), 3)); P[:, 0] = H
    for b in BONES[1:]: p = I[PAR[b]]; P[:, I[b]] = P[:, p] + G[:, p] @ OFF[b]
    return P
def ortho(R): u, _, w = np.linalg.svd(R); d = np.linalg.det(u @ w); u[..., -1] *= d[..., None]; return u @ w
def loop(G, H, s, n, fade):
    A, h = G[s:s + n].copy(), H[s:s + n].copy(); w = np.linspace(0, 1, fade + 2)[1:-1]; w = w * w * (3 - 2 * w); T, t = G[s + n:s + n + fade], H[s + n:s + n + fade]      # the first frames grow out of what follows the last
    A[:fade] = ortho(A[:fade] * w[:, None, None, None] + T * (1 - w)[:, None, None, None]); h[:fade] = h[:fade] * w[:, None] + t * (1 - w)[:, None]; return A, h
def cut(name, n, lo=40, hi=None, fade=14, busy=0., step=2):
    """the stretch that closes best on itself; busy > 0 asks for lively hands"""
    G, H = D[name + '/G'].astype(float), D[name + '/H'].astype(float); P = fk(G, H); hi = (len(G) - 40 if hi is None else hi) - n - fade; hands = [I['L Hand'], I['R Hand']]; v = np.r_[0, np.linalg.norm(np.diff(P[:, hands], axis=0), axis=2).sum(1)]; best = None
    for s in range(lo, max(lo + 1, hi), 2):
        k = np.arange(0, fade, 4); c = np.linalg.norm(P[s + k] - P[s + n + k], axis=2).mean() - busy * v[s:s + n].mean()
        if best is None or c < best[0]: best = (c, s)
    A, h = loop(G, H, best[1], n, fade); print(f'{name:32s} from {best[1]:4d} of {len(G):4d}, seam {best[0]:.3f}'); return A[::step], h[::step], 30 / step
def turn(ax, a): ax = ax / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def arc(a, b): a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
# how a closed hand sits on a stick, taken from the umbrella (left hand there; mirrored for the right)
gU, hU = D['m_umbrella_idle_01/G'].astype(float), D['m_umbrella_idle_01/H'].astype(float); M = np.diag([1, -1, 1.])
FING = ['Finger0', 'Finger01', 'Finger1', 'Finger11', 'Finger2', 'Finger21']; mid = slice(300, 900)
relL = {f: ortho(np.mean(np.einsum('nji,njk->nik', gU[mid][:, I['L Hand']], gU[mid][:, I['L ' + f]]), 0)[None])[0] for f in FING}
def grip(G, side, amount=1.):
    """close the fingers round a stick"""
    h = I[side + ' Hand']; Bh = B[h]
    for f in FING:
        i = I[f'{side} {f}']; rest = Bh.T @ B[i]; 
        if side == 'L': R = relL[f]
        else: BL = B[I['L Hand']]; w = (BL @ relL[f]) @ B[I['L ' + f]].T; w = M @ w @ M; R = Bh.T @ w @ B[i]      # the same turn, seen in a mirror
        G[:, i] = G[:, h] @ R
    return G
def palm(side):
    """in the hand's own frame: along the fingers, out of the palm, and the way a gripped stick runs (towards the thumb)"""
    h = I[side + ' Hand']; f = J[I[side + ' Finger2']] - J[h]; t = J[I[side + ' Finger0']] - J[h]; f /= np.linalg.norm(f); t -= f * (t @ f); t /= np.linalg.norm(t); n = np.cross(f, t) * (1 if side == 'R' else -1); return B[h].T @ f, B[h].T @ n, B[h].T @ t
def hold(G, H, side, at, pole, up, elbow):
    """hand at `at` (frames,3; chest frame), gripping a stick that runs along `up` (frames,3)"""
    G = G.copy(); P = fk(G, H); s, e, h = (I[f'{side} {k}'] for k in ('UpperArm', 'Forearm', 'Hand')); f, n, t = palm(side); l1, l2 = np.linalg.norm(J[e] - J[s]), np.linalg.norm(J[h] - J[e]); ow, oh = OFF[f'{side} Forearm'], OFF[f'{side} Hand']; ch = P[:, I['Spine2']]
    face = G[:, I['Spine2']] @ B[I['Spine2']].T
    for i in range(len(G)):
        tgt = ch[i] + face[i] @ at[i]; S = P[i, s]; d = tgt - S; L = np.clip(np.linalg.norm(d), .12, (l1 + l2) * .985); u = d / np.linalg.norm(d); c = (l1 ** 2 + L ** 2 - l2 ** 2) / (2 * l1 * L); q = face[i] @ elbow; q = q - (q @ u) * u; q /= np.linalg.norm(q); E = S + u * l1 * c + q * l1 * np.sqrt(max(0, 1 - c * c)); T = S + u * L
        G[i, s] = arc(G[i, s] @ ow, E - S) @ G[i, s]; G[i, e] = arc(G[i, e] @ oh, T - E) @ G[i, e]
        # hand: stick axis along `up`, fingers wrapped forwards and inwards
        a = up[i] / np.linalg.norm(up[i]); fw = T - E; fw = fw - (fw @ a) * a; fw /= np.linalg.norm(fw); hand = np.stack([t, f - (f @ t) * t, np.cross(t, f)], 1); hand[:, 1] /= np.linalg.norm(hand[:, 1]); hand[:, 2] = np.cross(hand[:, 0], hand[:, 1]); want = np.stack([a, fw, np.cross(a, fw)], 1); G[i, h] = want @ hand.T
        # share the twist between forearm and wrist
        ax = (T - E) / np.linalg.norm(T - E); r = G[i, h] @ (B[h].T @ B[e]); x = r @ [0, 1, 0]; y = G[i, e] @ [0, 1, 0]; x, y = x - (x @ ax) * ax, y - (y @ ax) * ax; an = np.arctan2(np.cross(y, x) @ ax, x @ y); G[i, e] = turn(ax, np.clip(an, -1.3, 1.3) * .6) @ G[i, e]
    return grip(G, side)
if __name__ == '__main__':
    C = {}; put = lambda n, r: C.__setitem__(n, r)
    put('idle', cut('m_idle_neutral_03', 200)); put('idle2', cut('m_idle_neutral_07', 200)); put('idlef', cut('f_idle_neutral_03', 180)); put('hips', cut('m_idle_waiting_01', 150, 280, 620)); put('listen', cut('m_gestic_listen_neutral_01', 180))
    put('talk', cut('m_gestic_talk_neutral_01', 220, busy=2.)); put('talk2', cut('m_gestic_talk_self_assured_01', 220, busy=2.)); put('talkf', cut('f_gestic_talk_neutral_01', 200, busy=2.)); put('angry', cut('m_gestic_talk_angry_02', 200, busy=3.)); put('angry2', cut('m_gestic_talk_angry_01', 200, busy=2.))
    put('cheer', cut('m_cheer_04', 76, 34, 136, fade=10)); put('cheer2', cut('m_cheer_02', 200, busy=2.)); put('fist', cut('m_cheer_01', 200, busy=2.)); put('cheerf', cut('f_cheer_01', 180, busy=2.)); put('wave', cut('m_wave_02', 90, 44, 160, fade=10))
    put('clap', cut('m_claphands_02', 100, 60, 360, fade=6, step=1)); put('clapf', cut('f_claphands_01', 100, 60, 420, fade=6, step=1)); put('call', cut('m_cell_phone_talk_01', 200, 160)); put('text', cut('m_cell_phone_textmessage', 180, 160)); put('film', cut('m_take_picture', 60, 70, 150, fade=10))
    speed = {}
    for n, s in (('walk', 'm_walk_neutral_01'), ('walk2', 'm_walk_stroll_01'), ('walkf', 'f_walk_neutral_01'), ('run', 'm_run_neutral_01'), ('runf', 'f_run_neutral_01')):           # the way forward is taken out; the game moves people itself
        G, H = D[s + '/G'].astype(float), D[s + '/H'].astype(float); k = len(G) - 1; go = (H[-1] - H[0]) * [1, 1, 0]; H = H - go * (np.arange(k + 1) / k)[:, None]; speed[n] = float(np.linalg.norm(go)) / k * 30; put(n, (G[:-1], H[:-1] - H[:-1].mean(0) * [1, 1, 0], 30.)); print(n, 'goes', go.round(2), 'speed %.2f m/s, cycle %.2f m' % (speed[n], np.linalg.norm(go)))
    tt = lambda n, k: 2 * np.pi * k * np.arange(n) / n
    def flag(src, n, k, base, amp, lean, sway, left=None):
        G, H, fps = C[src]; G, H = G[:n].copy(), H[:n].copy(); a, b = tt(len(G), k), tt(len(G), 2 * k); at = np.array(base) + np.stack([amp[0] * np.cos(a), amp[1] * np.sin(a), amp[2] * np.sin(b + .6)], 1); up = np.stack([lean[0] + sway[0] * np.cos(a + .5), lean[1] + sway[1] * np.sin(a - .5), np.ones(len(G))], 1); G = hold(G, H, 'R', at, None, up, np.array([-.30, -.42, -1.]))
        if left is not None:
            P = fk(G, H); face = G[:, I['Spine2']] @ B[I['Spine2']].T; f, nn, t = palm('R'); u = up / np.linalg.norm(up, axis=1, keepdims=True); low = P[:, I['R Hand']] + (G[:, I['R Hand']] @ (f * .07 + nn * .03)) - u * left - P[:, I['Spine2']]; G = hold(G, H, 'L', np.einsum('nji,nj->ni', face, low) + [-.05, .02, 0], None, up, np.array([-.2, .5, -1.]))
        return G, H, fps
    put('flag', flag('idle', 100, 1, (.31, -.17, -.03), (.02, .03, .015), (.16, -.06), (.05, .08))); put('flag2', flag('idle2', 100, 2, (.34, -.10, .22), (.05, .15, .03), (.12, 0), (.10, .34), left=.22)); put('walkflag', flag('walk2', 48, 1, (.31, -.18, -.02), (.02, .02, .02), (.18, -.05), (.05, .06)))
    # on a chair; and the same, bent over by somebody who is not well
    G, H, fps = cut('m_sit_chair_idle_neutral_01', 180); put('sit', (G, H, fps)); G = G.copy(); up_ = lambda b: b.startswith(('Spine', 'Neck', 'Head', 'MJaw', 'LEye', 'REye')) or any(q in b for q in ('Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Finger')); hd = lambda b: b.startswith(('Neck', 'Head', 'MJaw', 'LEye', 'REye'))
    for b in BONES:
        if up_(b): G[:, I[b]] = turn(np.array([0, 1., 0]), .42 + (.34 if hd(b) else 0)) @ G[:, I[b]]
    put('slump', (G, H, fps)); print('seat', H[:, 2].mean().round(3), 'of', J[0, 2].round(3))
    # in the saddle: 0 of this clip is the seat, thighs along the horse's sides, both hands on the reins
    G, H, fps = cut('m_sit_chair_idle_neutral_01', 120); P = fk(G, H); v = (P[:, I['Neck']] - P[:, 0]).mean(0); fix = arc(v, np.array([.05, 0, 1.])); G = fix @ G; P = fk(G, H); way = lambda a, b: P[:, I[b]] - P[:, I[a]]
    for s, k in (('L', 1), ('R', -1)):
        for a, b, d, sub in (('Thigh', 'Calf', (.62, .40 * k, -.68), ('Thigh', 'Calf', 'Foot', 'Toe0')), ('Calf', 'Foot', (-.16, .02 * k, -1.), ('Calf', 'Foot', 'Toe0')), ('Foot', 'Toe0', (.95, .22 * k, -.24), ('Foot', 'Toe0'))):
            P = fk(G, H); w = way(f'{s} {a}', f'{s} {b}')
            for i in range(len(G)):
                R = arc(w[i], np.array(d))
                for q in sub: G[i, I[f'{s} {q}']] = R @ G[i, I[f'{s} {q}']]
    H = H * 0 + [0, 0, .10] + (H - H.mean(0)) * .5; z = np.linspace(0, 2 * np.pi, len(G), endpoint=False); up = np.stack([.35 + 0 * z, 0 * z, 1 + 0 * z], 1)
    for s, k in (('R', -1), ('L', 1)): G = hold(G, H, s, np.array([.33, .07 * k, -.20]) + np.stack([.012 * np.sin(z), 0 * z, .01 * np.cos(z)], 1), None, up, np.array([-.35, .35 * k, -1.]))
    put('ride', (G, H, fps))
    # on a motorcycle: 0 of this clip is the seat. Knees against the tank, feet on the rests, a hand on each grip
    G, H, fps = cut('m_sit_chair_idle_neutral_01', 120); P = fk(G, H); v = (P[:, I['Neck']] - P[:, 0]).mean(0); fix = arc(v, np.array([.17, 0, 1.])); G = fix @ G
    for b in BONES:
        if hd(b): G[:, I[b]] = turn(np.array([0, 1., 0]), -.10) @ G[:, I[b]]
    for s, k in (('L', 1), ('R', -1)):
        for a, b, d, sub in (('Thigh', 'Calf', (.80, .24 * k, -.30), ('Thigh', 'Calf', 'Foot', 'Toe0')), ('Calf', 'Foot', (-.52, .10 * k, -.84), ('Calf', 'Foot', 'Toe0')), ('Foot', 'Toe0', (.95, .10 * k, -.22), ('Foot', 'Toe0'))):
            P = fk(G, H); w = P[:, I[f'{s} {b}']] - P[:, I[f'{s} {a}']]
            for i in range(len(G)):
                R = arc(w[i], np.array(d))
                for q in sub: G[i, I[f'{s} {q}']] = R @ G[i, I[f'{s} {q}']]
    H = H * 0 + [0, 0, .095] + (H - H.mean(0)) * .3
    for s, k in (('R', -1), ('L', 1)):
        P = fk(G, H); face = G[:, I['Spine2']] @ B[I['Spine2']].T; at = np.array([.475, .335 * k, .275]) - P[:, I['Spine2']]; G = hold(G, H, s, np.einsum('nji,nj->ni', face, at), None, np.tile([.045, -.085 * k, .004], (len(G), 1)), np.array([-.25, .75 * k, -.6]))
    P = fk(G, H); print('bike: hands', P[:, I['R Hand']].mean(0).round(2), P[:, I['L Hand']].mean(0).round(2), 'feet', P[:, I['R Foot']].mean(0).round(2), 'head', P[:, I['Head']].mean(0).round(2)); put('bike', (G, H, fps))
    # leaning into a crowd with both arms; and standing in a line, hands ready in front of the chest
    for nm, src, n, lean, at, amp in (('push', 'idle2', 100, .30, (.47, .19, .02), .055), ('guard', 'idle', 100, .06, (.30, .13, -.06), .010)):
        G, H, fps = C[src]; G, H = G[:n].copy(), H[:n].copy(); z = np.linspace(0, 2 * np.pi, n, endpoint=False)
        for b in BONES:
            if up_(b): G[:, I[b]] = turn(np.array([0, 1., 0]), lean * (.55 if hd(b) else 1)) @ G[:, I[b]]
        for s, k in (('R', -1), ('L', 1)): G = hold(G, H, s, np.array([at[0], at[1] * k, at[2]]) + np.stack([amp * np.sin(z * 2 + (0 if k > 0 else 1.1)), 0 * z, amp * .4 * np.cos(z * 3)], 1), None, np.stack([.15 + 0 * z, .1 * k + 0 * z, 1 + 0 * z], 1), np.array([-.25, .55 * k, -.9]))
        put(nm, (G, H, fps))
    # on the asphalt with the legs crossed, arms linked with whoever sits next; and hauled away by the arms, heels on the ground
    def legs(G, H, ways):
        for s, k in (('L', 1), ('R', -1)):
            for a, b, d, sub in (('Thigh', 'Calf', ways[0](k), ('Thigh', 'Calf', 'Foot', 'Toe0')), ('Calf', 'Foot', ways[1](k), ('Calf', 'Foot', 'Toe0')), ('Foot', 'Toe0', ways[2](k), ('Foot', 'Toe0'))):
                P = fk(G, H); w = P[:, I[f'{s} {b}']] - P[:, I[f'{s} {a}']]
                for i in range(len(G)):
                    R = arc(w[i], np.array(d, float))
                    for q in sub: G[i, I[f'{s} {q}']] = R @ G[i, I[f'{s} {q}']]
        return G
    base = cut('m_sit_chair_idle_neutral_01', 120); G, H, fps = (a.copy() if hasattr(a, 'copy') else a for a in base); P = fk(G, H); v = (P[:, I['Neck']] - P[:, 0]).mean(0); G = arc(v, np.array([.06, 0, 1.])) @ G; H = H * 0 + [0, 0, .125] + (H - H.mean(0)) * .3
    G = legs(G, H, (lambda k: (.66, .70 * k, .10), lambda k: (.16 if k > 0 else -.10, -.96 * k, -.20), lambda k: (.62, -.55 * k, -.10))); n = len(G); z = np.linspace(0, 2 * np.pi, n, endpoint=False); one = np.ones(n)
    for b in BONES:
        if hd(b): G[:, I[b]] = turn(np.array([0, 1., 0]), -.42) @ G[:, I[b]]
    for s, k in (('R', -1), ('L', 1)): G = hold(G, H, s, np.stack([(.27 if k > 0 else .22) + .006 * np.sin(z), .02 * k * one, -.27 + .006 * np.cos(z)], 1), None, np.stack([.3 * one, -.9 * k * one, .3 * one], 1), np.array([-.45, 1.0 * k, -.35]))
    P = fk(G, H); print('floor: knees', P[:, I['L Calf']].mean(0).round(2), 'feet', P[:, I['L Foot']].mean(0).round(2), P[:, I['R Foot']].mean(0).round(2), 'head', P[:, I['Head']].mean(0).round(2)); put('floor', (G, H, fps))
    G, H, fps = (a.copy() if hasattr(a, 'copy') else a for a in base); G, H = G[:40], H[:40]; P = fk(G, H); v = (P[:, I['Neck']] - P[:, 0]).mean(0); G = arc(v, np.array([-.80, 0, .60])) @ G; n = len(G); z = np.linspace(0, 2 * np.pi, n, endpoint=False); one = np.ones(n)
    for b in BONES:
        if hd(b): G[:, I[b]] = turn(np.array([0, 1., 0]), .62) @ G[:, I[b]]
    G = np.repeat(G.mean(0)[None], n, 0) * .75 + G * .25; G = ortho(G); H = H * 0 + [0, 0, .40] + np.stack([0 * z, .012 * np.sin(z), .012 * np.sin(2 * z)], 1)
    G = legs(G, H, (lambda k: (.87, .13 * k, -.40), lambda k: (.90, .05 * k, -.44), lambda k: (.42, .25 * k, .88)))
    for s, k in (('R', -1), ('L', 1)): G = hold(G, H, s, np.stack([-.10 * one, .43 * k * one, .13 + .012 * np.sin(2 * z)], 1), None, np.stack([0 * one, .2 * k * one, 1 * one], 1), np.array([.10, .5 * k, -1.]))
    P = fk(G, H); print('hauled: heels', P[:, I['L Foot']].mean(0).round(2), 'hands', P[:, I['L Hand']].mean(0).round(2), 'head', P[:, I['Head']].mean(0).round(2)); put('hauled', (G, H, fps))
    # those who haul him: a walk with both hands low on one side
    for nm, inner in (('walkhl', 1), ('walkhr', -1)):
        G, H, fps = C['walk2']; G, H = G.copy(), H.copy(); n = len(G); one = np.ones(n)
        for b in BONES:
            if up_(b): G[:, I[b]] = turn(np.array([1., 0, 0]), -.14 * inner * (.4 if hd(b) else 1)) @ turn(np.array([0, 1., 0]), .20 * (.3 if hd(b) else 1)) @ G[:, I[b]]
        near, far = ('L', 'R') if inner > 0 else ('R', 'L')
        G = hold(G, H, near, np.stack([-.36 * one, .30 * inner * one, -.42 * one], 1), None, np.stack([.5 * one, .2 * inner * one, .8 * one], 1), np.array([-.6, .5 * inner, -.4]))
        put(nm, (G, H, fps))
    # under an umbrella
    put('umb', flag('idle', 60, 1, (.25, -.13, .03), (.005, .006, .005), (.01, .06), (.015, .02))); put('walkumb', flag('walk2', 48, 1, (.26, -.13, .03), (.008, .006, .008), (.03, .06), (.02, .02)))
    names = list(C); lens = [len(C[n][0]) for n in names]; start = np.cumsum([0] + lens[:-1]); G = np.concatenate([C[n][0] for n in names]); H = np.concatenate([C[n][1] for n in names]); G = ortho(G)
    T = np.einsum('...ii', G); q = np.zeros(G.shape[:2] + (4,)); q[..., 0] = np.sqrt(np.maximum(0, 1 + T)) / 2
    for a, (i, j, k) in enumerate(((0, 1, 2), (1, 2, 0), (2, 0, 1))): q[..., 1 + a] = np.copysign(np.sqrt(np.maximum(0, 1 + G[..., i, i] - G[..., j, j] - G[..., k, k])) / 2, G[..., k, j] - G[..., j, k])
    q /= np.linalg.norm(q, axis=-1, keepdims=True); f, n, t = palm('R')
    np.savez(OUT / 'rb_loops.npz', names=names, start=start, lens=lens, fps=[C[n_][2] for n_ in names], q=q, H=H, speed=[speed[n_] for n_ in ('walk', 'walk2', 'walkf', 'run', 'runf')], palmR=np.stack([f, n, t]), G=G, hipRef=J[0, 2]); print(len(G), 'frames', dict(zip(names, lens)))
