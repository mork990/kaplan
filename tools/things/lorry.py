"""The heavy vehicles that stand close to you: a fire engine, a tipper and a recovery truck with the same cab.

python tools/things/lorry.py  ->  work/things/{engine,truck,tow}.npz + engine.png, truck.png (packed by pack.py; tow wears the picture of truck)
Metres; x forward, y left, z up, ground at 0. No real maker, badge or emblem is copied.
"""
import sys
import numpy as np
from vehicle import (Mesh, Sheet, body, box, rod, lathe_z, solid, finish, wheel, well, lip, mirror, rounded, rect, circle, glass, gap, lamp, plate_il, lathe_up,
                     BODY, TYRE, TRIM, CHROME, DARK, BLUE_A, BLUE_B, LAMP, WHITE, RED, NAVY)
GLASS, ORANGE_, AMBER, SHUT = 11, 12, 13, 23
REDP, LIME, ALU, BLACK, IVORY = (168, 20, 24), (206, 222, 46), (172, 176, 180), (26, 27, 29), (232, 232, 228)


def hub(s):
    """a heavy wheel: ten nuts, ten round holes"""
    d = s.disc; d.fill(circle(0, 0, .5), (20, 21, 23), 190); d.fill(circle(0, 0, .482), (168, 171, 174), 90); d.soft(circle(0, 0, .36), -.42, .03); d.soft(circle(0, 0, .20), .30, .02)
    for i in range(10):
        a = 2 * np.pi * i / 10; d.fill(circle(.365 * np.cos(a), .365 * np.sin(a), .046), (13, 14, 15), 200); d.fill(circle(.205 * np.cos(a + .3), .205 * np.sin(a + .3), .020), (92, 95, 98), 70)
    d.fill(circle(0, 0, .135), (126, 129, 132), 80); d.fill(circle(0, 0, .085), (62, 64, 67), 90)


def cab_side(v, x0, x1, paint, stripe, crew):
    """doors, windows, steps and seams of a cab over the engine, between x0 and x1"""
    f = x1 - .12; w = [(f - .98, 1.72), (f - .98, 2.52), (f - .42, 2.52), (f - .13, 1.98), (f - .11, 1.72)]
    glass(v, w, .05, [rect(f - .94, 1.74, f - .70, 2.12)]); v.line(rounded(w, .05), (20, 21, 22), .030, True, 150); v.line([(f - .33, 1.74), (f - .33, 2.32)], (20, 21, 22), .020, rough=150)
    gap(v, rounded([(f - 1.06, .92), (f - 1.06, 2.60), (f - .36, 2.60), (f - .03, 1.98), (f - .01, .92)], .06), True, .010); v.fill(rounded(rect(f - .99, 1.50, f - .81, 1.545), .015), BLACK, 140); v.soft(rect(f - .99, 1.475, f - .81, 1.498), -.35, .010)
    if crew:
        a, b = x0 + .12, f - 1.16; w = [(a + .06, 1.72), (a + .06, 2.52), (b - .06, 2.52), (b - .06, 1.72)]; glass(v, w, .05, [rect(a + .10, 1.74, a + .34, 2.14)]); v.line(rounded(w, .05), (20, 21, 22), .030, True, 150); gap(v, rounded([(a, .92), (a, 2.60), (b, 2.60), (b, .92)], .05), True, .010); v.fill(rounded(rect(a + .08, 1.50, a + .26, 1.545), .015), BLACK, 140)
    else: v.fill(rounded(rect(x0 + .10, 1.80, x0 + .34, 2.46), .04), tuple(.86 * c for c in paint), 70); [v.line([(x0 + .13, 1.86 + i * .08), (x0 + .31, 1.86 + i * .08)], tuple(.5 * c for c in paint), .012) for i in range(8)]
    v.soft(rect(x0, 1.60, x1, 1.64), -.20, .016); v.soft(rect(x0, 1.66, x1, 1.69), .12, .012); v.fill(rect(x0 - .02, .40, x1 + .1, .86), BLACK, 170)
    for z in (.52, .76): v.fill(rounded(rect(f - .96, z - .07, f - .22, z + .03), .02), (74, 77, 80), 120); v.line([(f - .94, z + .02), (f - .24, z + .02)], (150, 153, 156), .012)
    lamp(v, rect(f - .02, 1.02, f + .07, 1.20), 'amber', .02); v.soft(rect(x0, .86, x1, 1.05), -.22, .10)


def cab_front(f, H, paint, name, plate):
    f.fill(rounded([(-1.10, 1.66), (-1.02, 2.62), (1.02, 2.62), (1.10, 1.66)], .08), (9, 11, 13), 14); f.line(rounded([(-1.10, 1.66), (-1.02, 2.62), (1.02, 2.62), (1.10, 1.66)], .08), (20, 21, 22), .035, True, 160)
    for x in (-.62, .05, .72): f.line([(x - .30, 1.685), (x + .18, 1.80)], (6, 6, 7), .022, rough=210); f.line([(x + .18, 1.80), (x - .02, 2.10)], (6, 6, 7), .016, rough=210)
    f.fill(rounded(rect(-.94, 1.02, .94, 1.56), .05), (18, 19, 20), 160)
    for i in range(6): f.fill(rounded(rect(-.90, 1.055 + i * .082, .90, 1.095 + i * .082), .012), (58, 60, 63) if i % 2 else (96, 99, 102), 90)
    if name: f.text((0, 2.735), name, .15, (248, 248, 246))
    f.fill(rounded(rect(-1.26, .44, 1.26, .96), .06), (58, 61, 64), 130); f.fill(rounded(rect(-.72, .50, .72, .70), .03), (14, 15, 16), 200); f.line([(-1.2, .965), (1.2, .965)], (14, 15, 16), .020)
    for sx in (-1, 1):
        lamp(f, [(sx * .74, .72), (sx * .74, .90), (sx * 1.20, .92), (sx * 1.20, .70)], 'head', .035); [f.fill(circle(sx * x, .81, r), (255, 255, 255), 10, g) for x, r, g in ((.86, .058, 255), (1.03, .050, 235))]; lamp(f, rect(sx * 1.17 - .035, .735, sx * 1.17 + .035, .885), 'amber', .01); lamp(f, [(sx * .76, .925), (sx * .76, .940), (sx * 1.18, .940), (sx * 1.18, .925)], 'drl', .004); f.fill(circle(sx * .98, .56, .052), (190, 195, 200), 30, 24)
    plate_il(f, 0, .60, plate, .52, .115, bg=(240, 196, 24), ink=(20, 20, 20))


CAB = dict(corner=(.26, .05), crown=.02, bow=(.13, .0), nose=[(0, .02), (.5, .0), (1.0, .0), (1.4, .03), (4, .03)], split=(.36, .60))


def axle(m, s, x, Y, R=.50, w=.34, twin=False):
    for sd in (-1, 1): wheel(m, s, x, sd * (Y - .19), R, w, sd); well(m, x, sd * (Y - .03), R + .10, R, .60 if twin else .50, sd); lip(m, x, sd * (Y - .03), R + .09, R, sd, TRIM, .055, .035)


def engine():
    L, H, W = 8.4, 3.30, 2.66; k = 138; s = Sheet(L, H, W, k); m = Mesh(); xr, xf, Y = -4.10, 4.10, 1.25; ax = (2.98, -2.30); R = .50; cab = 1.78
    o = dict(CAB, x=(xr, xf), top=[(xr, 2.92), (-3.9, 2.96), (1.55, 2.96), (1.66, 2.80), (1.80, 2.82), (3.30, 2.86), (3.58, 2.80), (3.78, 2.62), (3.92, 2.20), (4.03, 1.66), (xf, 1.50)], belt=[(xr, 1.9), (1.4, 1.9), (3.2, 1.72), (xf, 1.40)], wide=[(xr, Y), (3.2, Y), (xf, 1.21)], tumble=[(xr, .015), (1.5, .015), (1.8, .06), (3.2, .10), (xf, .12)], round=[(xr, .05), (1.6, .05), (2.0, .10), (xf, .07)], sill=[(xr, .64), (1.2, .62), (1.9, .46), (xf, .42)], tail=[(0, .03), (1.0, .0), (3, .0)], n=84); body(m, s, o)
    for v in s.sides():
        v.fill(rect(-4.4, .3, 4.4, 3.4), REDP, 52); cab_side(v, cab, xf, REDP, LIME, True); v.fill(rect(1.60, .3, cab - .02, 3.3), (12, 12, 13), 200)
        # equipment lockers behind roller shutters, each with its bar; the last one is over the rear wheel
        for x0, x1, z0 in ((.52, 1.52, .74), (-.62, .42, .74), (-1.60, -.72, .74), (-3.00, -1.70, 1.34), (-4.00, -3.10, .74)):
            v.fill(rounded(rect(x0 - .035, z0 - .035, x1 + .035, 2.60), .03), (118, 122, 126), 90); v.fill(rect(x0, z0, x1, 2.565), ALU, 78)
            for z in np.arange(z0 + .06, 2.55, .058): v.line([(x0, z), (x1, z)], (104, 108, 112), .009, rough=130); v.line([(x0, z + .014), (x1, z + .014)], (210, 213, 216), .008)
            v.soft(rect(x0, 2.42, x1, 2.565), -.45, .05); v.soft(rect(x0, z0, x1, z0 + .3), -.16, .10); v.fill(rounded(rect(x0 + .05, z0 + .035, x1 - .05, z0 + .085), .02), (52, 54, 57), 110); v.fill(rounded(rect((x0 + x1) / 2 - .09, z0 + .10, (x0 + x1) / 2 + .09, z0 + .16), .02), (30, 31, 33), 120)
        for x0, x1 in ((-4.4, 1.60), (cab, 4.4)): v.fill(rect(x0, 1.02 if x0 > 0 else .655, x1, 1.26 if x0 > 0 else .70), LIME, 40)
        v.fill(rect(cab, 1.285, 4.4, 1.315), IVORY, 50); v.fill(rect(-4.4, 2.625, 1.60, 2.645), LIME, 40)
        for i in range(26): x = -4.06 + i * .215; (v.fill([(x, 1.02), (x + .11, 1.02), (x + .19, 1.24), (x + .08, 1.24)], LIME, 40) if x < 1.40 else None)
        v.text((-1.25, 2.79), 'כבאות והצלה', .165, (250, 250, 248)); v.text((1.05, 2.79), '102', .165, (250, 250, 248)); v.text((-3.35, 2.79), 'FIRE & RESCUE', .105, (250, 250, 248)); v.text((3.42, 1.43), '102', .15, (250, 250, 248)); v.text((2.30, 1.42), 'כבאות', .13, (250, 250, 248))
        for x in ax: v.fill(circle(x, R, R + .17), BLACK, 170); v.fill(circle(x, R, R + .09), (10, 10, 11), 220, cut=255); v.fill(rect(x - R - .09, 0, x + R + .09, R), cut=255)
        lamp(v, rect(-4.10, 1.36, -4.03, 1.62), 'tail', .01); [lamp(v, rect(x, .66, x + .10, .695), 'amber', .008) for x in (-3.5, -1.2, .6)]
    f = s.front; f.fill(rect(-1.4, .3, 1.4, 3.4), REDP, 52); cab_front(f, H, REDP, 'כבאות והצלה', '15 · 341 · 07'); f.fill(rect(-1.3, 1.585, 1.3, 1.63), LIME, 40)
    r = s.rear; r.fill(rect(-1.4, .3, 1.4, 3.4), REDP, 60)
    for sx in (-1, 1):
        for j in range(8): z = .70 + j * .24; r.fill([(sx * .80, z), (sx * 1.30, z + .30), (sx * 1.30, z + .42), (sx * .80, z + .12)], LIME, 40)
        lamp(r, rect(sx * 1.05 - .09, .72, sx * 1.05 + .09, 1.02), 'tail', .02); lamp(r, rect(sx * 1.05 - .09, 1.05, sx * 1.05 + .09, 1.16), 'amber', .01)
    r.fill(rect(-.72, .80, .72, 2.55), ALU, 80); [r.line([(-.72, z), (.72, z)], (104, 108, 112), .009) for z in np.arange(.86, 2.54, .058)]; r.soft(rect(-.72, 2.38, .72, 2.55), -.4, .05); r.fill(rounded(rect(-.60, .84, .60, .90), .02), (52, 54, 57)); r.text((0, 2.74), '102', .20, (250, 250, 248)); plate_il(r, 0, .55, '15 · 341 · 07', .52, .115, bg=(240, 196, 24), ink=(20, 20, 20))
    t = s.top; t.fill(rect(-4.4, -1.4, 1.62, 1.4), (120, 124, 128), 110); t.fill(rect(1.62, -1.4, 4.4, 1.4), REDP, 60)
    for x in np.arange(-4.2, 1.5, .12):
        for y in np.arange(-1.15, 1.2, .12): t.line([(x, y), (x + .035, y + .035)], (150, 154, 158), .010)
    t.text((2.6, 0), '102', .5, (248, 248, 246)); hub(s)
    for x in ax: axle(m, s, x, Y, R, .36, x < 0)
    box(m, [-.6, 0, .62], [6.6, 1.0, .28], DARK, .04); box(m, [4.15, 0, .70], [.18, 2.50, .46], TRIM, .05); box(m, [4.17, 0, .955], [.14, 2.2, .03], CHROME, .008)
    for sd in (-1, 1):
        mirror(m, 3.70, sd * 1.22, 1.90, .50, sd, TRIM); box(m, [3.88, sd * 1.33, 2.54], [.16, .22, .10], TRIM, .03); rod(m, [1.72, sd * 1.24, 1.0], [1.72, sd * 1.24, 2.5], .018, .018, CHROME, 8); box(m, [.9, sd * 1.02, .56], [1.0, .42, .30], TRIM, .05); box(m, [-3.98, sd * .98, 3.02], [.20, .26, .13], BLUE_A if sd > 0 else BLUE_B, .05); box(m, [4.09, sd * .52, 1.30], [.05, .20, .08], BLUE_A if sd > 0 else BLUE_B, .02)
        [rod(m, [x, sd * 1.14, 2.94], [x, sd * 1.14, 3.20], .015, .015, CHROME, 7) for x in (-3.8, -2.5, -1.2, .1, 1.3)]; rod(m, [-3.8, sd * 1.14, 3.20], [1.3, sd * 1.14, 3.20], .017, .017, CHROME, 8); rod(m, [-4.12, sd * .30, .9], [-4.12, sd * .30, 3.05], .018, .018, CHROME, 8)
    [rod(m, [-4.12, -.30, z], [-4.12, .30, z], .014, .014, CHROME, 7) for z in np.arange(1.0, 3.0, .28)]
    box(m, [2.72, 0, 2.885], [.36, 2.02, .05], TRIM, .012); [box(m, [2.72, y, 2.975], [.31, .60, .125], p, .05) for y, p in ((-.66, BLUE_B), (.66, BLUE_A))]; box(m, [2.72, 0, 2.965], [.28, .66, .105], WHITE, .035)
    # on the roof: a ladder in two parts, hoses rolled in a trough, the monitor
    for y0, z in ((.34, 3.06), (.40, 3.17)):
        for y in (y0, y0 + .50): rod(m, [-4.0, y, z], [1.1 - (z - 3.06) * 6, y, z], .030, .030, CHROME, 9)
        [rod(m, [x, y0, z], [x, y0 + .50, z], .016, .016, CHROME, 6) for x in np.arange(-3.9, 1.1 - (z - 3.06) * 6, .30)]
    [box(m, [x, .64, 3.0], [.06, .74, .07], TRIM, .01) for x in (-3.3, -1.2, .7)]; box(m, [-2.4, -.62, 3.05], [2.5, .80, .20], TRIM, .03)
    for i in range(7): lathe_z(m, np.array([-3.38 + i * .33, -.62, 3.14]), [(.15, 0), (.155, .03), (.15, .075), (.10, .085), (.05, .080), (.001, .080)], WHITE if i % 3 else ORANGE_, 18)
    lathe_z(m, np.array([.55, -.55, 2.95]), [(.20, 0), (.20, .06), (.11, .10), (.10, .30), (.13, .33), (.13, .42), (.001, .43)], TRIM, 18); rod(m, [.50, -.55, 3.30], [1.30, -.55, 3.42], .062, .046, RED, 14); rod(m, [1.28, -.55, 3.417], [1.44, -.55, 3.44], .058, .060, DARK, 14); lathe_up(m, [1.95, -.8, 2.84], .9)
    finish('engine', m, s)


def lorry(kind):
    """the cab is drawn once, for both"""
    L, H, W = 2.5, 3.1, 2.62; k = 172; s = Sheet(L, H, W, k); m = Mesh(); back = 2.86; Y = 1.24; R = .50        # the picture is centred on the cab
    shift = np.array([back, 0, 0]); xr, xf = -1.02, 1.12; one = Mesh()
    o = dict(CAB, x=(xr, xf), top=[(xr, 2.78), (-.9, 2.86), (.40, 2.90), (.62, 2.84), (.82, 2.64), (.95, 2.20), (1.05, 1.66), (xf, 1.50)], belt=[(xr, 1.74), (.3, 1.72), (xf, 1.40)], wide=[(xr, Y), (.3, Y), (xf, 1.20)], tumble=[(xr, .10), (.3, .10), (xf, .12)], round=[(xr, .09), (.4, .10), (xf, .07)], sill=[(xr, .74), (-.6, .60), (.5, .52), (xf, .44)], tail=[(0, .0), (3, .0)], n=44)
    body(one, s, o); paint = (214, 218, 220)
    for v in s.sides():
        v.fill(rect(-1.3, .3, 1.3, 3.2), paint, 58); cab_side(v, xr, xf, paint, None, False); v.fill(rect(-1.3, 1.02, 1.3, 1.14), (214, 104, 26), 60); v.fill(rect(-1.3, 1.165, 1.3, 1.185), (214, 104, 26), 60); x = .10
        v.fill(circle(x, R, R + .16), BLACK, 170); v.fill(circle(x, R, R + .09), (10, 10, 11), 220, cut=255); v.fill(rect(x - R - .09, 0, x + R + .09, R), cut=255)
    f = s.front; f.fill(rect(-1.4, .3, 1.4, 3.2), paint, 58); cab_front(f, H, paint, '', '62 · 908 · 31'); f.fill(rect(-1.3, 1.575, 1.3, 1.62), (214, 104, 26), 60)
    r = s.rear; r.fill(rect(-1.4, .3, 1.4, 3.2), tuple(.72 * c for c in paint), 80); glass(r, rect(-.55, 1.95, .55, 2.45), .06); s.top.fill(rect(-1.4, -1.4, 1.4, 1.4), paint, 70); hub(s)
    axle(one, s, .10, Y, R, .34); box(one, [1.17, 0, .70], [.18, 2.48, .46], TRIM, .05)
    for sd in (-1, 1): mirror(one, .74, sd * 1.21, 1.86, .52, sd, TRIM); box(one, [.90, sd * 1.32, 2.50], [.16, .20, .10], TRIM, .03)
    m = Moved(one, shift)
    for x in ((-1.55, -2.92) if kind == 'truck' else (-2.05,)): axle(m, s, x, Y, R, .40, True)
    box(m, [-.55, 0, .80], [7.0 if kind == 'truck' else 6.2, .94, .26], DARK, .03); box(m, [1.42, -.84, .74], [.84, .66, .52], SHUT, .14); [box(m, [q, -.84, .74], [.05, .69, .55], TRIM, .13) for q in (1.16, 1.68)]; box(m, [1.42, .86, .74], [.80, .62, .46], TRIM, .05); rod(m, [1.74, .95, .95], [1.74, .95, 2.95], .055, .055, CHROME, 12); box(m, [1.72, .95, 1.75], [.16, .20, .72], DARK, .04)
    if kind == 'truck':
        # a ribbed steel tipper: sides that lean out, a guard over the cab, a net of rust and dents comes from the shader
        x0, x1, z0, z1 = -4.30, 1.42, 1.18, 2.62
        for sd in (-1, 1):
            T = np.array([[1, 0, 0], [0, np.cos(.06 * sd), np.sin(.06 * sd)], [0, -np.sin(.06 * sd), np.cos(.06 * sd)]]).T; box(m, [(x0 + x1) / 2, sd * 1.17, (z0 + z1) / 2], [x1 - x0, .05, z1 - z0], ORANGE_, .010, tilt=T)
            for x in np.linspace(x0 + .06, x1 - .06, 10): box(m, [x, sd * 1.235, (z0 + z1) / 2], [.085, .085, z1 - z0], ORANGE_, .014, tilt=T)
            box(m, [(x0 + x1) / 2, sd * 1.24, z1], [x1 - x0 + .08, .13, .11], ORANGE_, .025); box(m, [(x0 + x1) / 2, sd * 1.15, z0 + .02], [x1 - x0, .10, .14], ORANGE_, .02); box(m, [(x0 + x1) / 2 - .2, sd * 1.21, .92], [3.4, .04, .10], WHITE, .008)
            for i in range(8): box(m, [-3.9 + i * .62, sd * 1.225, 1.205], [.30, .015, .055], RED if i % 2 else WHITE, .004)
            box(m, [-4.42, sd * .92, .90], [.06, .46, .15], RED, .015); box(m, [-4.42, sd * .60, .90], [.05, .14, .13], ORANGE_, .012); [box(m, [q, sd * 1.05, 1.13], [1.24, .46, .035], TRIM, .012) for q in (-1.55, -2.92)]; box(m, [-3.62, sd * 1.05, .62], [.03, .46, .56], TYRE, .008)
        box(m, [x1 + .02, 0, 1.98], [.07, 2.42, 1.62], ORANGE_, .014); [box(m, [x1 + .07, y, 1.92], [.06, .10, 1.46], ORANGE_, .014) for y in (-.8, 0, .8)]; box(m, [x0 - .03, 0, 1.88], [.07, 2.34, 1.32], ORANGE_, .014); [box(m, [x0 - .09, y, 1.88], [.07, .10, 1.32], ORANGE_, .014) for y in (-.9, -.3, .3, .9)]
        box(m, [(x0 + x1) / 2, 0, 1.24], [x1 - x0, 2.30, .10], TRIM, .02); box(m, [2.24, 0, 3.02], [1.66, 2.36, .055], ORANGE_, .012, tilt=np.array([[np.cos(.07), 0, np.sin(.07)], [0, 1, 0], [-np.sin(.07), 0, np.cos(.07)]])); box(m, [(x0 + x1) / 2, 0, 1.72], [x1 - x0 - .16, 2.26, .06], TYRE, .01)
        rng = np.random.default_rng(5)
        for i in range(60): x, y = rng.uniform(x0 + .3, x1 - .3), rng.uniform(-.95, .95); q = rng.uniform(.16, .46); lathe_z(m, np.array([x, y, 1.72]), [(q, 0), (q * .8, q * .30), (q * .4, q * .52), (.001, q * .60)], TRIM if i % 3 else TYRE, 7)
        amber = [(2.95, y, 2.93) for y in (-.42, .42)]
    else:
        for sd in (-1, 1):
            box(m, [-1.35, sd * 1.18, 1.12], [5.7, .09, .17], ORANGE_, .02); box(m, [-4.28, sd * .92, .86], [.06, .46, .14], RED, .015); box(m, [-.55, sd * 1.0, .70], [1.3, .42, .46], ORANGE_, .05); box(m, [-3.25, sd * 1.0, .74], [.95, .42, .40], ORANGE_, .05); [box(m, [-3.95 + i * .52, sd * 1.23, 1.12], [.26, .015, .075], RED if i % 2 else WHITE, .004) for i in range(11)]; [rod(m, [x, sd * 1.10, 1.19], [x, sd * 1.10, 1.50], .022, .022, CHROME, 8) for x in (-3.9, -2.2, -.5)]; rod(m, [-3.9, sd * 1.10, 1.50], [-.5, sd * 1.10, 1.50], .020, .020, CHROME, 8); box(m, [-2.05, sd * 1.05, 1.02], [1.24, .46, .035], TRIM, .012)
        box(m, [-1.35, 0, 1.12], [5.7, 2.30, .09], SHUT, .008); [box(m, [-1.35, y, 1.172], [5.6, .04, .014], TRIM, .002) for y in np.arange(-.9, 1., .2)]; box(m, [-4.55, 0, 1.0], [.70, 2.2, .06], SHUT, .008, tilt=np.array([[np.cos(.32), 0, -np.sin(.32)], [0, 1, 0], [np.sin(.32), 0, np.cos(.32)]])); rod(m, [-4.75, -.75, .52], [-4.75, .75, .52], .06, .06, TRIM, 10)
        # the crane folded behind the cab, a winch, straps
        lathe_z(m, np.array([1.02, 0, 1.12]), [(.34, 0), (.34, .14), (.22, .20), (.20, .92), (.24, .96), (.24, 1.06), (.001, 1.08)], ORANGE_, 22); rod(m, [1.02, 0, 2.10], [.62, .52, 2.86], .125, .105, ORANGE_, 12); lathe_z(m, np.array([.62, .52, 2.76]), [(.13, 0), (.15, .04), (.15, .18), (.13, .22), (.001, .22)], TRIM, 14); rod(m, [.62, .52, 2.86], [-1.60, -.25, 2.12], .095, .066, ORANGE_, 12); rod(m, [.95, .10, 1.66], [.70, .42, 2.58], .052, .052, CHROME, 10); rod(m, [.40, .44, 2.92], [-.70, .06, 2.60], .040, .040, CHROME, 10)
        rod(m, [-1.60, -.25, 2.12], [-1.60, -.25, 1.66], .012, .012, TRIM, 6); box(m, [-1.60, -.25, 1.58], [.12, .10, .17], ORANGE_, .03); rod(m, [.35, -.42, 1.36], [.35, .42, 1.36], .15, .15, TRIM, 16); [box(m, [.35, y, 1.32], [.40, .05, .40], ORANGE_, .02) for y in (-.46, .46)]; [box(m, [-3.4 + i * .5, .7 - .3 * (i % 2), 1.20], [.34, .16, .06], ORANGE_ if i % 2 else TYRE, .02) for i in range(4)]
        amber = [(2.55, y, 2.93) for y in (-.78, -.26, .26, .78)]; box(m, [2.55, 0, 2.91], [.30, 1.96, .05], TRIM, .012)
    for p in amber: lathe_z(m, np.array(p), [(.10, 0), (.10, .03), (.085, .04), (.080, .13), (.045, .175), (.001, .18)], AMBER, 16)
    finish(kind, m, s)


class Moved:
    """a mesh whose earlier parts are moved along; what comes later is added in place"""
    def __init__(s, one, d): s.a, s.d, s.b = one, d, Mesh()
    def add(s, *q): s.b.add(*q)
    def done(s):
        a, b = s.a.done(), s.b.done(); n = len(a['p']); return dict(p=np.concatenate([a['p'] + s.d, b['p']]).astype(np.float32), n=np.concatenate([a['n'], b['n']]), uv=np.concatenate([a['uv'], b['uv']]), part=np.concatenate([a['part'], b['part']]), t=np.concatenate([a['t'], b['t'] + n]))


if __name__ == '__main__':
    todo = sys.argv[1:] or ['engine', 'truck', 'tow']
    if 'engine' in todo: engine()
    for q in ('truck', 'tow'):
        if q in todo: lorry(q)
