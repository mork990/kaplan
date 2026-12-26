"""More of the fleet: a patrol motorcycle (police and rescue liveries), a van for detainees, a city bus.

python tools/things/fleet.py  ->  work/things/{moto,transport,bus}.npz + {moto,medbike,transport,bus}.png (packed by pack.py)
Metres; x forward, y left, z up, ground at 0. No real maker, operator, badge or emblem is copied.
"""
import sys
import numpy as np
import vehicle as V
from assemble import normals
from vehicle import (Mesh, Sheet, body, box, rod, lathe, lathe_z, lathe_up, solid, finish, wheel, well, lip, mirror, lightbar, rounded, rect, circle, glass, gap, lamp, plate_il, rim_paint,
                     BODY, TYRE, TRIM, CHROME, DARK, BLUE_A, BLUE_B, LAMP, WHITE, RED, NAVY, SKY, ORANGE, RED_)
GLASS, SHUT = 11, 23
tip = lambda a: np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])


def shell(m, s, st, part=BODY, seg=22, close=True):
    """a skin over rings along x. st: (x, half width, bottom, top, squareness); painted from the side, the front or above"""
    a = np.linspace(0, 2 * np.pi, seg + 1)[:-1]; P = []
    for x, w, z0, z1, e in st:
        c, n = np.cos(a), np.sin(a); k = lambda t: np.sign(t) * np.abs(t) ** (2 / e); P.append(np.stack([np.full(seg, x), w * k(c), (z0 + z1) / 2 + (z1 - z0) / 2 * k(n)], 1))
    n0 = len(P); P = np.concatenate(P); f = [[i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j] for i in range(n0 - 1) for j in range(seg)]
    if close:
        for i, flip in ((0, 1), (n0 - 1, 0)):
            c = len(P); P = np.concatenate([P, P[i * seg:(i + 1) * seg].mean(0)[None]]); f += [[i * seg + (j + 1) % seg, i * seg + j, c, c] if flip else [i * seg + j, i * seg + (j + 1) % seg, c, c] for j in range(seg)]
    f = np.array(f); N = normals(P, np.where(f[:, 3:] == f[:, 2:3], np.c_[f[:, :3], np.full(len(f), -1)], f)); mid = np.array([np.mean([q[0] for q in st]), 0, np.mean([(q[2] + q[3]) / 2 for q in st])])
    if ((P - mid) * N).sum() < 0: f = f[:, [1, 0, 3, 2]]; N = -N
    f = np.where((f[:, 3:] == f[:, 2:3]) | (f[:, 0:1] == f[:, 3:]), f, f)
    tri = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
    if part != BODY: solid(m, P, np.c_[tri, np.full(len(tri), -1)], part); return
    fn = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-9); g = np.c_[tri, np.full(len(tri), -1)]
    pick = np.where(fn[:, 0] > .72, 0, np.where(fn[:, 0] < -.72, 1, np.where(np.abs(fn[:, 1]) > np.abs(fn[:, 2]) * .8, np.where(fn[:, 1] < 0, 2, 3), 4)))
    for k, (view, u, v) in enumerate(((s.front, 1, 2), (s.rear, 1, 2), (s.right, 0, 2), (s.left, 0, 2), (s.top, 0, 1))):
        q = g[pick == k]
        if len(q): m.add(P, N, q, view.uv(P[:, [u, v]]), q, np.zeros((len(P), 1)), BODY)


def arc_guard(m, s, x, z, R, w, a0, a1, part=BODY):
    """a mudguard: a strip bent round a wheel"""
    a = np.radians(np.linspace(a0, a1, 15)); pr = [(-w, -.030), (-w * .96, -.004), (-w * .6, .010), (0, .016), (w * .6, .010), (w * .96, -.004), (w, -.030)]; P = np.array([[x + (R + d) * np.cos(t), y, z + (R + d) * np.sin(t)] for t in a for y, d in pr]); n = len(pr)
    f = np.array([[i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1] for i in range(len(a) - 1) for j in range(n - 1)]); N = normals(P, f); c = P - [x, 0, z]
    if (N * c).sum() < 0: f = f[:, ::-1]; N = -N
    m.add(P, N, f, s.right.uv(P[:, [0, 2]]), f, np.zeros((len(P), 1)), part)


def moto_paint(s, medic):
    base = (238, 239, 240); band, thin, word, eng = (ORANGE, RED_, 'מד״א', '101') if medic else (NAVY, SKY, 'משטרה', 'POLICE')
    for v in s.sides():
        v.fill(rect(-1.2, 0, 1.2, 1.55), base, 55)
        # the fairing: a blade of colour that rises to the front, vents, a seam
        v.fill([(.10, .44), (.42, .40), (.95, .86), (.95, 1.02), (.46, .74), (.10, .60)], band, 50); v.fill([(.10, .635), (.46, .775), (.95, 1.055), (.95, 1.085), (.46, .805), (.10, .660)], thin, 50)
        v.text((.555, .935), eng, .052, band); v.fill(rounded([(.20, .50), (.38, .50), (.33, .40), (.18, .40)], .02), (18, 19, 21), 170); gap(v, [(.12, .40), (.16, .72), (.30, .98)], w=.005); gap(v, [(.62, .52), (.60, .98)], w=.004)
        v.fill(rounded([(.52, .985), (.66, .985), (.80, .905), (.66, .93)], .01), (16, 17, 18), 120)
        # the panniers and the box behind
        v.fill(rounded(rect(-.93, .42, -.40, .82), .04), base, 60); v.fill([(-.94, .53), (-.39, .53), (-.39, .69), (-.94, .69)], band, 50); v.text((-.665, .61), word, .100, (246, 247, 248)); v.fill([(-.94, .49), (-.39, .49), (-.39, .512), (-.94, .512)], thin, 50); gap(v, [(-.94, .755), (-.39, .755)], w=.005); v.fill(rounded(rect(-.70, .765, -.62, .79), .006), (30, 31, 33), 150)
        v.fill(rect(-1.05, .88, -.55, 1.25), base, 60); v.fill([(-1.06, .985), (-.55, .985), (-.55, 1.10), (-1.06, 1.10)], band, 50); v.text((-.80, 1.043), word, .078, (246, 247, 248)); gap(v, [(-1.06, 1.14), (-.55, 1.14)], w=.005)
        # the tank and the tail under the seat
        v.fill(rect(-.10, .72, .34, 1.06), base, 45); v.soft([(-.08, .80), (.30, .84), (.30, .80), (-.08, .76)], -.22, .015)
    f = s.front; f.fill(rect(-.5, 0, .5, 1.5), base, 50); f.fill(rounded([(-.17, .80), (-.19, .96), (0, 1.00), (.19, .96), (.17, .80), (0, .74)], .03), (18, 20, 22), 30)
    for sx in (-1, 1): f.fill(rounded([(sx * .02, .82), (sx * .025, .945), (sx * .155, .93), (sx * .145, .82)], .02), (235, 240, 246), 14, 255); f.fill(rounded([(sx * .20, .70), (sx * .24, .92), (sx * .29, .90), (sx * .27, .66)], .02), band, 50)
    f.text((0, 1.055), word, .050, band); f.fill(rounded(rect(-.12, .50, .12, .62), .02), (20, 21, 23), 150)
    r = s.rear; r.fill(rect(-.5, 0, .5, 1.5), base, 55); r.fill(rect(-.26, .985, .26, 1.10), band, 50); r.text((0, 1.043), word, .078, (246, 247, 248)); r.fill(rect(-.46, .53, .46, .69), band, 50); lamp(r, rect(-.10, .80, .10, .85), 'tail', .01); lamp(r, rect(-.07, .815, .07, .835), 'stop', .005); lamp(r, rect(-.24, .91, .24, .935), 'stop', .006)
    t = s.top; t.fill(rect(-1.2, -.5, 1.2, .5), base, 50); t.text((-.80, 0), '101' if medic else '100', .16, band)
    d = s.disc; d.fill(circle(0, 0, .5), (24, 25, 27), 150); d.fill(circle(0, 0, .49), (150, 153, 157), 60); d.fill(circle(0, 0, .43), (14, 15, 16), 210)
    for i in range(10): a = np.radians(36 * i); c, n = np.cos(a), np.sin(a); q = np.array([[-.022, .06], [.022, .06], [.016, .46], [-.016, .46]]); d.fill(q @ np.array([[c, n], [-n, c]]), (150, 153, 157), 60)
    d.line(circle(0, 0, .27), (120, 123, 126), .035, True, 40); d.fill(circle(0, 0, .11), (120, 123, 126), 70); d.fill(circle(0, 0, .05), (30, 31, 33), 90)


def moto(medic=False):
    s = Sheet(2.4, 1.55, 1.0, 372); m = Mesh(); moto_paint(s, medic); xf, xr, R = .80, -.72, .305
    for x, w in ((xf, .058), (xr, .080)):
        lathe(m, np.array([x, 0, R]), [(R * .70, -w * .80), (R * .86, -w), (R * .955, -w * .74), (R, -w * .30), (R, w * .30), (R * .955, w * .74), (R * .86, w), (R * .70, w * .80)], TYRE, 34)
        rim = R * .72; uv = lambda q: s.disc.uv(np.stack([q[:, 0] / rim * .5, q[:, 2] / rim * .5], 1))
        for sd in (-1, 1): pr = [(rim, sd * w * .78), (rim * .92, sd * w * .52), (rim * .30, sd * w * .60), (.001, sd * w * .74)]; lathe(m, np.array([x, 0, R]), pr if sd > 0 else pr[::-1], BODY, 30, uv=uv)
        rod(m, [x, -.13, R], [x, .13, R], .013, .013, CHROME, 8)
    for sd in (-1, 1):
        rod(m, [xf, sd * .088, R], [.62, sd * .088, .80], .026, .026, CHROME, 10); rod(m, [.66, sd * .088, .69], [.545, sd * .088, 1.0], .032, .032, DARK, 10); box(m, [xf - .065, sd * .078, R + .015], [.05, .04, .13], TRIM, .012)      # fork and brake
        rod(m, [xr, sd * .105, R], [-.14, sd * .10, .40], .028, .034, TRIM, 9); rod(m, [-.50, sd * .13, .40], [-.42, sd * .13, .72], .020, .020, CHROME, 8)
        lathe(m, np.array([.13, sd * .235, .42]), [(.001, sd * .11), (.075, sd * .10), (.095, sd * .055), (.098, 0), (.085, -sd * .08)][::sd], SHUT, 14); [box(m, [.13, sd * (.215 + .018 * i), .42], [.215, .006, .205], TRIM, .002) for i in range(5)]      # a cylinder to each side
        q = [[.30, sd * .20, .30], [.38, sd * .37, .36], [.33, sd * .39, .54], [.24, sd * .24, .66]]; [rod(m, u, v, .015, .015, CHROME, 8) for u, v in zip(q[:-1], q[1:])]      # crash bar
        box(m, [-.10, sd * .235, .335], [.11, .13, .022], TYRE, .008); box(m, [-.44, sd * .22, .42], [.09, .11, .020], TYRE, .008); rod(m, [-.10, sd * .10, .40], [-.10, sd * .19, .34], .014, .014, CHROME, 6)
        rod(m, [.40, sd * .04, 1.045], [.27, sd * .30, 1.12], .014, .014, DARK, 8); rod(m, [.27, sd * .25, 1.115], [.225, sd * .385, 1.105], .019, .019, TYRE, 10); rod(m, [.30, sd * .27, 1.125], [.275, sd * .385, 1.115], .006, .006, CHROME, 5)
        rod(m, [.44, sd * .21, 1.02], [.46, sd * .34, 1.14], .009, .009, DARK, 6); shell(m, s, [(.43, .05, 1.10, 1.19, 3), (.47, .062, 1.09, 1.20, 3), (.52, .03, 1.12, 1.17, 3)], DARK) if False else box(m, [.46, sd * .385, 1.155], [.045, .125, .080], TRIM, .022); box(m, [.436, sd * .385, 1.155], [.006, .108, .064], CHROME, .004)
        # painted cases
        c = [(-.93, .055, .46, .78, 4), (-.90, .085, .43, .81, 4), (-.66, .100, .42, .82, 4), (-.42, .085, .43, .81, 4), (-.39, .055, .46, .78, 4)]; k = Mesh(); shell(k, s, c); q = k.done(); q['p'] = q['p'] + [0, sd * .325, 0]; m.parts.append(q) if hasattr(m, 'parts') else m.add(q['p'], q['n'], np.c_[q['t'], np.full(len(q['t']), -1)], q['uv'], np.c_[q['t'], np.full(len(q['t']), -1)], np.zeros((len(q['p']), 1)), BODY)
        rod(m, [-.62, sd * .14, .70], [-.62, sd * .25, .70], .014, .014, DARK, 6)
        rod(m, [-.16, -.20 + .02 * sd, .30], [-.88, -.225, .345 + .03 * sd], .030, .044, CHROME, 12) if sd > 0 else None      # exhaust on the right
    box(m, [.10, 0, .47], [.46, .27, .30], TRIM, .05); box(m, [.06, 0, .30], [.40, .24, .08], DARK, .02); box(m, [-.24, 0, .60], [.36, .20, .20], DARK, .04); rod(m, [.02, .12, .28], [-.06, .24, .012], .011, .011, CHROME, 6)
    shell(m, s, [(.95, .035, .80, .92, 2.4), (.90, .115, .72, .985, 2.6), (.80, .185, .62, 1.045, 2.8), (.66, .245, .50, 1.080, 3.0), (.50, .270, .42, 1.050, 3.0), (.34, .255, .40, .98, 3.0), (.18, .205, .44, .86, 2.8), (.10, .150, .52, .80, 2.6)])
    shell(m, s, [(.36, .13, .80, 1.00, 2.6), (.26, .165, .78, 1.045, 2.6), (.10, .165, .76, 1.030, 2.6), (-.06, .125, .74, .955, 2.6), (-.14, .09, .74, .88, 2.6)])
    shell(m, s, [(-.06, .10, .78, .860, 3), (-.14, .150, .765, .865, 3), (-.34, .175, .770, .870, 3), (-.44, .165, .790, .905, 3), (-.62, .160, .800, .935, 3), (-.72, .120, .82, .915, 3)], TYRE)      # the seat, with a step
    shell(m, s, [(-.40, .10, .66, .80, 2.8), (-.60, .125, .68, .84, 2.8), (-.86, .095, .72, .87, 2.8), (-.96, .055, .76, .85, 2.8)])
    shell(m, s, [(-.60, .190, .93, 1.19, 4), (-.63, .235, .90, 1.225, 4), (-.82, .250, .89, 1.240, 4), (-1.00, .225, .90, 1.220, 4), (-1.03, .180, .93, 1.18, 4)]); box(m, [-.80, 0, .885], [.34, .20, .04], DARK, .01)
    # the screen, bent and leaning back
    g = np.array([[x - .10 * (y / .2) ** 2, y, z] for x, z, w in ((.70, 1.05, .20), (.62, 1.15, .195), (.545, 1.24, .165), (.515, 1.28, .125)) for y in np.linspace(-w, w, 9)]); f = np.array([[i * 9 + j, i * 9 + j + 1, (i + 1) * 9 + j + 1, (i + 1) * 9 + j] for i in range(3) for j in range(8)]); solid(m, g, f, GLASS); solid(m, g - [.006, 0, 0], f[:, ::-1], GLASS)
    arc_guard(m, s, xf, R, R + .035, .082, 20, 165); arc_guard(m, s, xr, R, R + .05, .10, 55, 175, DARK); box(m, [-1.02, 0, .60], [.02, .19, .15], RED, .008, tilt=tip(-.2)); [rod(m, [-.50, q * .11, .845], [-.98, q * .13, .885], .013, .013, DARK, 7) for q in (-1, 1)]; [rod(m, [u, -.13, .862 + .02 * k], [u, .13, .862 + .02 * k], .011, .011, DARK, 6) for k, u in enumerate((-.60, -.92))]; box(m, [.40, 0, 1.075], [.05, .20, .10], DARK, .02, tilt=tip(.5))
    # blue lamps: two in the nose, two under the mirrors, one on a pole behind
    A, B = (BLUE_A, BLUE_B)
    for sd in (-1, 1): box(m, [.80, sd * .165, 1.045], [.06, .075, .045], A if sd > 0 else B, .014); box(m, [.60, sd * .262, .80], [.075, .022, .035], B if sd > 0 else A, .008); box(m, [-.98, sd * .20, 1.262], [.06, .10, .040], A if sd > 0 else B, .014)
    rod(m, [-1.0, .10, 1.20], [-1.02, .10, 1.62], .010, .010, CHROME, 7); lathe_z(m, np.array([-1.02, .10, 1.62]), [(.030, 0), (.036, .01), (.034, .075), (.018, .095), (.001, .098)], A, 14); lathe_up(m, [-.96, -.14, 1.22], .75)
    finish('medbike' if medic else 'moto', m, s)


def transport():
    """the van that takes detainees away: the high van with a closed box, small barred windows high up"""
    keep = V.finish; got = {}
    def hold(name, m, s, extra=None):
        for v in s.sides():
            v.fill(rounded(rect(-2.90, 1.30, .74, 2.40), .05), (237, 238, 239), 60); gap(v, rounded(rect(-.60, .40, .68, 2.42), .05), True)
            for x0 in (-2.62, -1.72, -.42):
                w = rounded(rect(x0, 1.78, x0 + .68, 2.12), .04); v.fill(w, (9, 11, 13), 18); v.line(w, (60, 62, 65), .030, True, 120)
                for i in range(9): v.line([(x0 + .06 + i * .07, 1.80), (x0 + .06 + i * .07, 2.10)], (92, 95, 99), .014, rough=110)
                v.line([(x0 + .02, 1.95), (x0 + .66, 1.95)], (92, 95, 99), .014, rough=110)
            v.text((-1.30, 1.52), 'משטרת ישראל', .165, NAVY); v.text((.10, 1.52), '44', .16, NAVY)
        r = s.rear; r.fill(rounded(rect(-.84, 1.36, .84, 2.44), .05), (237, 238, 239), 60); gap(r, [(0, .56), (0, 2.50)]); gap(r, rounded(rect(-.86, .56, .86, 2.52), .06), True)
        for sx in (-1, 1):
            w = rounded(rect(sx * .42 - .24, 1.76, sx * .42 + .24, 2.12), .04); r.fill(w, (9, 11, 13), 18); r.line(w, (60, 62, 65), .030, True, 120); [r.line([(sx * .42 - .18 + i * .07, 1.78), (sx * .42 - .18 + i * .07, 2.10)], (92, 95, 99), .014, rough=110) for i in range(6)]
        r.text((0, 1.52), 'עצורים', .13, NAVY); got['done'] = 1; keep('transport', m, s)
    V.finish = hold
    try: V.van('transport', 'command')
    finally: V.finish = keep


def bus():
    """a low-floor city bus, 12 m; white above, two blues below, no operator's name"""
    L, H, W = 12.2, 3.15, 2.62; s = Sheet(L, H, W, 103); m = Mesh(); xf, xr, Y = 5.98, -5.98, 1.265; ax_f, ax_r, R = 3.28, -2.72, .485; BL, TE, WH = (22, 62, 128), (36, 150, 168), (236, 237, 238)
    o = dict(x=(xr, xf), top=[(xr, 2.92), (-5.8, 2.98), (5.4, 2.98), (5.75, 2.94), (xf, 2.80)], belt=[(xr, 1.02), (5.0, 1.02), (xf, .98)], wide=[(xr, Y), (xf, Y)], tumble=[(xr, .030), (xf, .030)], round=[(xr, .13), (xf, .13)], sill=[(xr, .33), (xf, .31)], corner=(.24, .14), crown=.045, bow=(.14, .05), nose=[(0, .03), (.6, .0), (1.0, .0), (2.0, .07), (2.9, .20), (4, .24)], tail=[(0, .02), (.6, 0), (2.4, .02), (3.0, .06), (4, .08)], split=(.62, .66), n=70)
    body(m, s, o)
    for v in s.sides():
        right = v is s.right; v.fill(rect(-6.1, .2, 6.1, 3.2), WH, 55); v.fill(rect(-6.1, .2, 6.1, .86), BL, 55); v.fill([(-6.1, .86), (6.1, .86), (6.1, .98), (-6.1, .98)], TE, 55); v.fill([(-6.1, .98), (-3.4, .98), (-5.0, 2.98), (-6.1, 2.98)], BL, 55); v.fill([(-3.4, .98), (-3.12, .98), (-4.72, 2.98), (-5.0, 2.98)], TE, 55)
        # one band of dark glass with thin posts; it is the shader that puts seats and people behind it
        v.fill(rounded([(-5.55, 1.18), (-5.55, 2.50), (5.86, 2.50), (5.98, 1.30), (5.9, 1.12), (5.0, 1.18)], .08), (10, 12, 14), 14)
        for x in (-4.35, -2.95, -1.55, -.15, 1.25, 2.65, 4.05, 5.15): v.line([(x, 1.18), (x, 2.50)], (20, 21, 23), .05, rough=60)
        for x in (-4.35, -2.95, -1.55, -.15, 1.25): v.line([(x + .06, 2.18), (x + 1.34, 2.18)], (24, 25, 27), .022, rough=60)
        if right:
            for x0, x1 in ((4.12, 5.32), (.02, 1.30), (-4.62, -3.40)):
                v.fill(rounded(rect(x0, .36, x1, 2.52), .05), (17, 18, 20), 120); mid = (x0 + x1) / 2
                for a, b in ((x0 + .05, mid - .02), (mid + .02, x1 - .05)): v.fill(rounded(rect(a, .46, b, 2.44), .05), (10, 12, 14), 14); v.line([(a + .06, 1.05), (a + .06, 1.65)], (196, 160, 32), .03, rough=70)
                gap(v, rounded(rect(x0, .36, x1, 2.52), .05), True, .010)
        v.fill(rounded(rect(2.2 if right else 3.0 - 1.1, 2.60, 3.9 if right else 3.6, 2.86), .02), (8, 9, 10), 60)      # the side sign
        for x_ in (-5.2, -1.6, -.9, 2.0, 4.6): gap(v, [(x_, .36), (x_, .95)], w=.008)
        v.soft(rect(-6.1, .30, 6.1, .52), -.25, .10); v.soft(rect(-6.1, 2.56, 6.1, 2.60), -.18, .03); lamp(v, rect(-5.98, .62, -5.88, 1.0), 'tail', .01); lamp(v, [(5.70, .62), (5.62, .78), (5.80, .88), (6.05, .88), (6.05, .62)], 'head', .03); [lamp(v, rect(x_, .64, x_ + .10, .68), 'amber', .01) for x_ in (-4.4, -1.2, .8, 2.3)]
        for x_ in (ax_f, ax_r): v.fill(circle(x_, R, R + .10), (12, 12, 13), 220, cut=255); v.fill(rect(x_ - R - .10, 0, x_ + R + .10, R), cut=255)
    f = s.front; f.fill(rect(-1.4, .2, 1.4, 3.2), WH, 55); f.fill(rect(-1.4, .2, 1.4, .92), BL, 55); f.fill(rounded([(-1.16, 1.06), (-1.10, 2.42), (1.10, 2.42), (1.16, 1.06)], .12), (9, 11, 13), 14); f.fill(rounded(rect(-1.08, 2.46, 1.08, 2.82), .05), (8, 9, 10), 60); f.line([(-.9, 1.09), (-.1, 1.26)], (7, 7, 8), .03, rough=210); f.line([(.1, 1.09), (.9, 1.26)], (7, 7, 8), .03, rough=210)
    f.fill(rounded(rect(-1.2, .30, 1.2, .52), .06), (34, 35, 37), 170); f.fill(rounded(rect(-.42, .60, .42, .84), .04), (18, 19, 21), 150)
    for sx in (-1, 1): lamp(f, [(sx * .70, .62), (sx * .72, .84), (sx * 1.16, .88), (sx * 1.18, .64)], 'head', .05); [f.fill(circle(sx * x, .75, .062), (255, 255, 255), 10, 255) for x in (.85, 1.03)]
    plate_il(f, 0, .43, '72 · 184 · 60', .52, .11, bg=(240, 196, 24), ink=(20, 20, 20))
    # the destination, in amber lights that shine by themselves
    def sign(v, at, box_, txt, size): v.fill(box_, (8, 8, 9), 60, 235); v.text(at, txt, size, (255, 158, 30))
    sign(f, (0, 2.64), rounded(rect(-1.04, 2.49, 1.04, 2.79), .04), 'תל אביב  66', .19)
    for v in s.sides(): a, b = (2.24, 3.86) if v is s.right else (1.94, 3.56); sign(v, ((a + b) / 2, 2.73), rounded(rect(a, 2.62, b, 2.84), .02), 'תל אביב  66', .125)
    r = s.rear; r.fill(rect(-1.4, .2, 1.4, 3.2), BL, 55); r.fill(rounded(rect(-1.0, 1.42, 1.0, 2.40), .08), (10, 12, 14), 14); r.fill(rounded(rect(-.95, .60, .95, 1.28), .04), (20, 40, 82), 90); [r.line([(-.88, .68 + i * .075), (.88, .68 + i * .075)], (12, 24, 52), .022, rough=170) for i in range(8)]; sign(r, (0, 2.64), rounded(rect(-.42, 2.50, .42, 2.78), .03), '66', .19); r.fill(rounded(rect(-1.2, .30, 1.2, .52), .06), (34, 35, 37), 170); plate_il(r, 0, .43, '72 · 184 · 60', .52, .11, bg=(240, 196, 24), ink=(20, 20, 20))
    for sx in (-1, 1): lamp(r, rect(sx * 1.12 - .07, .70, sx * 1.12 + .07, 1.30), 'tail', .03); lamp(r, rect(sx * 1.12 - .05, .74, sx * 1.12 + .05, .92), 'stop', .02); lamp(r, rect(sx * 1.12 - .05, 1.34, sx * 1.12 + .05, 1.44), 'amber', .02)
    t = s.top; t.fill(rect(-6.1, -1.31, 6.1, 1.31), (214, 216, 218), 110); [t.soft(rect(-5.6, y - .02, 5.6, y + .02), -.15, .02) for y in (-.8, 0, .8)]
    d = s.disc; d.fill(circle(0, 0, .5), (22, 23, 25), 190); d.fill(circle(0, 0, .48), (150, 153, 157), 90); d.soft(circle(0, 0, .34), -.45, .03)
    for i in range(10): a = 2 * np.pi * i / 10; d.fill(circle(.33 * np.cos(a), .33 * np.sin(a), .05), (14, 15, 16), 200); d.fill(circle(.19 * np.cos(a), .19 * np.sin(a), .02), (80, 83, 86), 70)
    d.fill(circle(0, 0, .12), (110, 113, 116), 80)
    for x_ in (ax_f, ax_r):
        for sd in (-1, 1): wheel(m, s, x_, sd * (Y - .20), R, .30, sd); well(m, x_, sd * (Y - .02), R + .11, R, .55, sd); lip(m, x_, sd * (Y - .025), R + .098, R, sd, TRIM, .030, .014)
    box(m, [0, 0, .40], [10.6, 2.2, .16], DARK, .03); box(m, [-1.2, 0, 3.10], [3.4, 1.9, .20], WHITE, .07); box(m, [2.9, 0, 3.07], [1.5, 1.6, .15], WHITE, .06); box(m, [-4.6, 0, 3.06], [1.3, 1.7, .13], TRIM, .04)
    for sd in (-1, 1): rod(m, [5.80, sd * 1.12, 2.72], [6.18, sd * 1.36, 2.58], .022, .022, DARK, 7); box(m, [6.18, sd * 1.38, 2.30], [.10, .20, .52], DARK, .05); box(m, [6.126, sd * 1.38, 2.30], [.008, .17, .46], CHROME, .004)
    finish('bus', m, s)


if __name__ == '__main__':
    todo = sys.argv[1:] or ['moto', 'medbike', 'transport', 'bus']
    if 'moto' in todo: moto()
    if 'medbike' in todo: moto(True)
    if 'transport' in todo: transport()
    if 'bus' in todo: bus()
