"""What stands on the pavements: tree pits, benches, cabinets, scooters, bicycles, bins on wheels, a coffee kiosk.

python tools/things/street.py  ->  work/things/<name>.npz (packed by pack.py)
Parts of their own: 29 varnished wood, 30 concrete, 31 paint in the colour given to the copy, 32 soil, 33 a lit inside
"""
import numpy as np
from vehicle import Mesh, Sheet, box, rod, lathe, lathe_z, solid, finish, TYRE, TRIM, CHROME, DARK, LAMP, WHITE, RED
WOOD, STONE, PAINT, SOIL, LIT = 29, 30, 31, 32, 33
sheet = lambda: Sheet(4.9, 1.85, 2.1, 218)
tip = lambda a: np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
roll = lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])


def pit():
    """the square of earth a street tree grows from, 1.3 m, with a concrete rim"""
    m = Mesh(); g = np.linspace(-.6, .6, 9); X, Y = np.meshgrid(g, g, indexing='ij'); r = np.random.default_rng(3); Z = .012 + .035 * np.exp(-(X ** 2 + Y ** 2) / .06) + r.uniform(0, .010, X.shape); Z[[0, -1]] = .006; Z[:, [0, -1]] = .006
    solid(m, np.stack([X, Y, Z], -1).reshape(-1, 3), np.array([[i * 9 + j, (i + 1) * 9 + j, (i + 1) * 9 + j + 1, i * 9 + j + 1] for i in range(8) for j in range(8)]), SOIL)
    for s in (-1, 1): box(m, [s * .635, 0, .008], [.07, 1.34, .034], STONE, .006); box(m, [0, s * .635, .008], [1.20, .07, .034], STONE, .006)
    finish('pit', m, sheet())


def bench():
    """slats on two iron legs; whoever sits looks along +x"""
    m = Mesh()
    for x_ in (-.20, -.07, .06, .19): box(m, [x_, 0, .452], [.105, 1.84, .036], WOOD, .010)
    for z_, x_ in ((.60, -.285), (.725, -.325), (.85, -.362)): box(m, [x_, 0, z_], [.034, 1.84, .100], WOOD, .010, tilt=tip(-.28))
    for y_ in (-.68, .68):
        for a, b, w in (([.22, y_, .43], [.25, y_, 0], .022), ([-.20, y_, .43], [-.27, y_, 0], .022), ([-.24, y_, .43], [-.40, y_, .90], .019), ([-.24, y_, .43], [.25, y_, .43], .019)): rod(m, a, b, w, w, TRIM, 7)
        rod(m, [.24, y_, .43], [.23, y_, .64], .017, .017, TRIM, 7); rod(m, [.25, y_, .64], [-.30, y_, .655], .018, .018, TRIM, 7); [box(m, [x_, y_, .008], [.11, .10, .016], TRIM, .004) for x_ in (.25, -.27)]
    finish('bench', m, sheet())


def cabinet():
    """a grey box of the electric or phone company on its footing; doors look along +x"""
    m = Mesh(); box(m, [0, 0, .06], [.46, 1.02, .16], STONE, .01); box(m, [0, 0, .72], [.38, .94, 1.18], PAINT, .012); box(m, [0, 0, 1.335], [.44, 1.00, .05], PAINT, .012)
    for s in (-1, 1):
        box(m, [.192, s * .232, .72], [.012, .444, 1.10], PAINT, .004); [box(m, [.200, s * .232, .28 + i * .035], [.006, .28, .012], DARK, .002) for i in range(5)]; box(m, [.205, s * .045, .78], [.016, .026, .13], TRIM, .005)
    box(m, [.2005, -.27, 1.05], [.003, .13, .11], 24, .001); box(m, [.2005, .20, .98], [.003, .10, .15], WHITE, .001); box(m, [.2005, .33, .80], [.003, .09, .07], RED, .001); finish('cabinet', m, sheet())


def scooter():
    """a rented electric scooter on its stand, front along +x"""
    m = Mesh()
    for x_ in (.42, -.44): lathe(m, np.array([x_, 0, .115]), [(.05, -.026), (.098, -.028), (.115, -.014), (.115, .014), (.098, .028), (.05, .026)], TYRE, 18); lathe(m, np.array([x_, 0, .115]), [(.062, -.022), (.062, .022)], TRIM, 12); rod(m, [x_, -.045, .115], [x_, .045, .115], .014, .014, CHROME, 7)
    box(m, [-.05, 0, .165], [.62, .165, .062], PAINT, .02); box(m, [-.05, 0, .199], [.56, .140, .008], DARK, .002); box(m, [-.42, 0, .245], [.24, .085, .014], TRIM, .005, tilt=tip(.22))
    rod(m, [.24, 0, .17], [.36, 0, .34], .032, .032, PAINT, 9); rod(m, [.415, 0, .16], [.355, 0, .36], .030, .030, TRIM, 9); rod(m, [.36, 0, .33], [.215, 0, 1.13], .026, .022, PAINT, 10); rod(m, [.212, -.26, 1.14], [.212, .26, 1.14], .013, .013, TRIM, 8)
    for s in (-1, 1): rod(m, [.212, s * .15, 1.14], [.212, s * .265, 1.14], .018, .018, DARK, 8); rod(m, [.235, s * .13, 1.135], [.255, s * .22, 1.12], .006, .006, CHROME, 5)
    box(m, [.235, 0, 1.16], [.07, .085, .05], TRIM, .012, tilt=tip(-.3)); box(m, [.262, 0, 1.08], [.03, .04, .04], WHITE, .008); box(m, [.33, 0, .62], [.012, .052, .16], WHITE, .004, tilt=tip(-.18)); rod(m, [-.12, .06, .15], [-.17, .17, .005], .008, .008, CHROME, 6); finish('scooter', m, sheet())


def bike():
    """a town bicycle locked to a hoop"""
    m = Mesh(); R = .335
    for x_ in (.54, -.52):
        lathe(m, np.array([x_, 0, R]), [(R - .035, -.012), (R - .008, -.018), (R, 0), (R - .008, .018), (R - .035, .012)], TYRE, 26); lathe(m, np.array([x_, 0, R]), [(R - .048, -.011), (R - .034, -.012), (R - .034, .012), (R - .048, .011), (R - .048, -.011)], CHROME, 24); rod(m, [x_, -.05, R], [x_, .05, R], .02, .02, CHROME, 7)
        for k in range(12): a = k * np.pi / 6; rod(m, [x_, .018 * (-1) ** k, R], [x_ + (R - .04) * np.cos(a), 0, R + (R - .04) * np.sin(a)], .0022, .0022, CHROME, 3)
        a = np.linspace(.35, 2.5, 9) if x_ < 0 else np.linspace(.9, 2.7, 8); q = np.array([[x_ + (R + .025) * np.cos(t), 0, R + (R + .025) * np.sin(t)] for t in a]); [box(m, (u + v) / 2, [np.linalg.norm(v - u) + .01, .046, .006], PAINT, .002, tilt=tip(-np.arctan2(v[2] - u[2], v[0] - u[0]))) for u, v in zip(q[:-1], q[1:])]
    P = dict(bb=[-.08, 0, .30], seat=[-.24, 0, .74], head=[.36, 0, .80], neck=[.39, 0, .66], rear=[-.52, 0, R], front=[.54, 0, R])
    for a, b, w in (('bb', 'seat', .017), ('bb', 'neck', .020), ('seat', 'head', .017), ('head', 'neck', .019)): rod(m, P[a], P[b], w, w, PAINT, 9)
    for s in (-1, 1): rod(m, [-.08, s * .03, .30], [-.52, s * .06, R], .010, .010, PAINT, 6); rod(m, [-.24, s * .02, .72], [-.52, s * .06, R], .009, .009, PAINT, 6); rod(m, [.40, s * .04, .62], [.54, s * .055, R], .011, .011, PAINT, 7); rod(m, [.30, s * .05, .99], [.20, s * .29, 1.00], .011, .011, CHROME, 7); rod(m, [.20, s * .20, 1.00], [.12, s * .30, .99], .016, .016, DARK, 7)
    rod(m, [.36, 0, .80], [.31, 0, 1.0], .013, .013, CHROME, 7); rod(m, [.31, -.06, .99], [.31, .06, .99], .012, .012, CHROME, 6); rod(m, [-.24, 0, .73], [-.265, 0, .88], .013, .013, CHROME, 7); box(m, [-.28, 0, .905], [.25, .15, .05], DARK, .022); lathe(m, np.array([-.08, .045, .30]), [(.085, -.003), (.092, 0), (.085, .003)], TRIM, 18)
    for s, a in ((1, -.8), (-1, 2.34)): rod(m, [-.08, s * .05, .30], [-.08 + .165 * np.cos(a), s * .065, .30 + .165 * np.sin(a)], .008, .008, CHROME, 5); box(m, [-.08 + .165 * np.cos(a), s * .115, .30 + .165 * np.sin(a)], [.09, .09, .022], DARK, .006)
    [rod(m, u, v, .0055, .0055, CHROME, 4) for w in (.14,) for u, v in (([.44, -w, .78], [.44, w, .78]), ([.44, w, .78], [.72, w, .80]), ([.72, w, .80], [.72, -w, .80]), ([.72, -w, .80], [.44, -w, .78]))]; box(m, [.58, 0, .66], [.26, .25, .22], DARK, .012)
    for x_ in (-.33, .33): rod(m, [x_, .16, 0], [x_, .16, .74], .024, .024, CHROME, 8)          # the hoop
    a = np.linspace(0, np.pi, 9); q = np.array([[-.33 * np.cos(t), .16, .74 + .10 * np.sin(t)] for t in a]); [rod(m, u, v, .024, .024, CHROME, 8) for u, v in zip(q[:-1], q[1:])]; finish('bike', m, sheet())


def skip():
    """the big green bin on wheels that stands at every kerb"""
    m = Mesh(); V = np.array([[sx * w, sy * d, z] for z, w, d in ((.22, .46, .30), (.24, .50, .34), (1.12, .64, .50), (1.16, .68, .54), (1.20, .68, .54)) for sx, sy in ((1, 1), (-1, 1), (-1, -1), (1, -1))]); solid(m, V, np.array([[k * 4 + j, k * 4 + (j + 1) % 4, k * 4 + 4 + (j + 1) % 4, k * 4 + 4 + j] for k in range(4) for j in range(4)]), PAINT, flat=True)
    for sy in (-1, 1):
        T = roll(sy * -.16); box(m, [0, sy * .27, 1.262], [1.38, .60, .05], PAINT, .02, tilt=T); [box(m, [x_, sy * .27, 1.292], [.05, .56, .03], PAINT, .01, tilt=T) for x_ in (-.45, -.15, .15, .45)]; [box(m, [x_, sy * .445, .70], [.045, .05, .72], PAINT, .012, tilt=roll(sy * -.18)) for x_ in (-.40, 0, .40)]
        for sx in (-1, 1): lathe(m, np.array([sx * .38, sy * .26, .095]), [(.03, -.022), (.092, -.024), (.095, 0), (.092, .024), (.03, .022)], TYRE, 14); box(m, [sx * .38, sy * .26, .175], [.07, .075, .09], CHROME, .01)
    for sx in (-1, 1): rod(m, [sx * .72, -.32, 1.02], [sx * .72, .32, 1.02], .018, .018, CHROME, 7); [box(m, [sx * .685, y_, 1.02], [.08, .03, .05], TRIM, .006) for y_ in (-.30, .30)]
    box(m, [.0, .505, .78], [.34, .006, .20], WHITE, .002, tilt=roll(-.18)); finish('skip', m, sheet())


def kiosk():
    """a coffee kiosk with its shutter up; the counter looks along +x"""
    m = Mesh(); L, W, H = 3.4, 2.3, 2.62; r = np.random.default_rng(11)          # L along y, W along x
    box(m, [0, 0, .05], [W + .16, L + .16, .14], STONE, .01); box(m, [-W / 2 + .03, 0, 1.36], [.06, L, H - .10], PAINT, .01); [box(m, [0, s * (L / 2 - .03), 1.36], [W, .06, H - .10], PAINT, .01) for s in (-1, 1)]; box(m, [W / 2 - .03, 0, .60], [.06, L, 1.00], PAINT, .01); box(m, [W / 2 - .03, 0, 2.45], [.06, L, .42], PAINT, .01)
    box(m, [.05, 0, H + .08], [W + .42, L + .36, .12], TRIM, .02); box(m, [W / 2 + .10, 0, 1.13], [.42, L + .06, .05], WOOD, .012); [box(m, [W / 2 + .012, y_, .60], [.02, .13, .90], WOOD, .004) for y_ in np.arange(-L / 2 + .10, L / 2, .145)]
    box(m, [-W / 2 + .10, 0, 1.70], [.02, L - .16, 1.20], LIT, .002); box(m, [0, 0, H - .06], [W - .2, L - .2, .03], LIT, .002); [box(m, [0, s * (L / 2 - .075), 1.7], [W - .2, .02, 1.2], STONE, .002) for s in (-1, 1)]; box(m, [.2, 0, .20], [W - .3, L - .2, .02], DARK, .002)
    for z_ in (1.42, 1.80):
        box(m, [-W / 2 + .24, 0, z_], [.24, L - .3, .025], WOOD, .004)
        for y_ in np.arange(-L / 2 + .3, L / 2 - .25, .125):
            if r.random() < .82: h = r.uniform(.12, .26); lathe_z(m, np.array([-W / 2 + .24 + r.uniform(-.04, .04), y_, z_ + .012]), [(.034, 0), (.036, h * .62), (.014, h * .82), (.014, h), (.001, h)], int(r.choice([WHITE, 24, RED, 31, 12, 3])), 8)
    box(m, [.62, .85, 1.33], [.42, .62, .36], CHROME, .03); box(m, [.62, .85, 1.54], [.40, .60, .05], TRIM, .01); [rod(m, [.84, .85 + d, 1.34], [.95, .85 + d, 1.32], .02, .016, TRIM, 7) for d in (-.15, .15)]          # the espresso machine
    box(m, [.80, -.85, 1.31], [.50, .85, .30], 11, .01); box(m, [.80, -.85, 1.22], [.44, .80, .02], WHITE, .003); [box(m, [.80 + r.uniform(-.14, .14), -1.18 + i * .11, 1.26], [.10, .08, .055], 12, .02) for i in range(7)]          # pastry behind glass
    for k in range(12): y_ = -L / 2 - .10 + (k + .5) * (L + .2) / 12; box(m, [W / 2 + .50, y_, 2.27], [1.06, (L + .2) / 12 - .002, .02], PAINT if k % 2 else WHITE, .002, tilt=tip(.24)); box(m, [W / 2 + 1.015, y_, 2.07], [.012, (L + .2) / 12 - .002, .17], PAINT if k % 2 else WHITE, .002)
    [rod(m, [W / 2 + .02, s * (L / 2 + .02), 2.05], [W / 2 + .98, s * (L / 2 + .02), 2.15], .012, .012, CHROME, 6) for s in (-1, 1)]; [lathe_z(m, np.array([W / 2 + .30, y_, 2.10]), [(.001, .10), (.05, .09), (.055, .02), (.001, -.03)], LIT, 10) for y_ in (-1.2, -.4, .4, 1.2)]
    for y_ in (-1.05, 0, 1.05): lathe_z(m, np.array([W / 2 + .75, y_, 0]), [(.17, 0), (.17, .02), (.025, .03), (.025, .72), (.16, .74), (.165, .78), (.001, .79)], TRIM, 14)
    solid(m, np.array([[W / 2 + .012, y_, z_] for y_, z_ in ((-1.3, 2.30), (1.3, 2.30), (1.3, 2.62), (-1.3, 2.62))]), np.array([[0, 1, 2, 3]]), 34, uv=np.array([[1., 1], [0, 1], [0, 0], [1, 0]])); finish('kiosk', m, sheet())


if __name__ == '__main__':
    for f in (pit, bench, cabinet, scooter, bike, skip, kiosk): f()
