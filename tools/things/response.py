"""What the calls of the night need: a drone, a bag left under a bench.

python tools/things/response.py  ->  work/things/{drone,bag,tape}.npz (packed by pack.py)
Plain materials only; no real maker, badge or emblem.
"""
import numpy as np
from vehicle import Mesh, Sheet, box, rod, lathe, lathe_z, solid, finish, TYRE, TRIM, CHROME, DARK, LAMP, WHITE, RED, BLUE_A, BLUE_B
GLASS, ORANGE_, SHUT = 11, 12, 23
sheet = lambda: Sheet(4.9, 1.85, 2.1, 218)


def drone():
    """a police quadcopter, 0.9 m from rotor to rotor, camera underneath"""
    m = Mesh(); box(m, [0, 0, 0], [.34, .22, .10], TRIM, .035); box(m, [-.02, 0, .062], [.24, .16, .04], DARK, .015); box(m, [.10, 0, -.10], [.11, .12, .10], WHITE, .035); rod(m, [.15, 0, -.11], [.185, 0, -.12], .034, .034, GLASS, 12)
    for i, (sx, sy) in enumerate(((1, 1), (1, -1), (-1, 1), (-1, -1))):
        e = np.array([sx * .32, sy * .32, .03]); rod(m, [sx * .12, sy * .07, .01], e, .018, .014, TRIM, 8); lathe_z(m, e, [(.032, -.03), (.034, .03), (.001, .04)], DARK, 12); a = .5 + i * .8; d = np.array([np.cos(a), np.sin(a), 0]) * .205; rod(m, e + [0, 0, .05] - d, e + [0, 0, .05] + d, .010, .010, CHROME, 5); box(m, e + [sx * .03, sy * .03, -.035], [.045, .045, .026], 13 if sx > 0 else 15, .008)
    for sy in (-1, 1): rod(m, [.02, sy * .10, -.04], [.02, sy * .17, -.21], .010, .010, TRIM, 6); rod(m, [-.13, sy * .17, -.21], [.17, sy * .17, -.21], .011, .011, TRIM, 6)
    finish('drone', m, sheet())


def bag():
    """a black sports bag"""
    m = Mesh(); a = np.linspace(0, 2 * np.pi, 17)[:-1]; X = np.linspace(-.29, .29, 9); r = np.random.default_rng(7); V = []
    for x_ in X:
        k = (1 - abs(x_ / .305) ** 6) ** .5
        for t in a: c, s = np.cos(t), np.sin(t); q = (abs(c) ** 3 + abs(s) ** 3) ** (-1 / 3); V.append([x_, .155 * k * q * c * (1 + r.uniform(-.03, .03)), .15 + .145 * k * q * s * (1 + r.uniform(-.03, .03))])
    n = len(a); solid(m, np.array(V), np.array([[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(8) for j in range(n)]), DARK if False else TRIM); [solid(m, np.array([V[k * n + j] for j in range(n)] + [[X[k], 0, .15]]), np.array([[j, (j + 1) % n, n, n] if k else [(j + 1) % n, j, n, n] for j in range(n)]), TRIM) for k in (0, 8)]
    for sy in (-1, 1):
        q = [[-.12, sy * .13, .23], [-.09, sy * .10, .37], [0, sy * .09, .41], [.09, sy * .10, .37], [.12, sy * .13, .23]]; [rod(m, u, v, .011, .011, DARK, 6) for u, v in zip(q[:-1], q[1:])]
    rod(m, [-.26, 0, .302], [.26, 0, .302], .006, .006, CHROME, 5); box(m, [0, .158, .15], [.26, .02, .13], DARK, .008); finish('bag', m, sheet())


def tape():
    """one length of police tape: a post with a rubber foot, and 2.6 m of red and white band to the next one"""
    m = Mesh(); lathe_z(m, np.zeros(3), [(.15, 0), (.15, .03), (.07, .055), (.024, .07)], DARK, 12); rod(m, [0, 0, .05], [0, 0, 1.02], .016, .016, WHITE, 8); lathe_z(m, np.array([0, 0, 1.0]), [(.024, 0), (.024, .05), (.0, .06)], RED, 8)
    L, N = 2.6, 26; sag = lambda x_: .955 - .13 * (1 - (2 * x_ / L - 1) ** 2); slant = .035
    for k in range(N):
        a, b = k * L / N, (k + 1) * L / N; P = [[min(L, a + slant), 0, sag(a) + .037], [min(L, b + slant), 0, sag(b) + .037], [b, 0, sag(b) - .037], [a, 0, sag(a) - .037]]
        for sy, q in ((-1, [0, 3, 2, 1]), (1, [0, 1, 2, 3])): solid(m, np.array(P) + [0, sy * .0012, 0], np.array([q]), RED if k % 2 else WHITE)
    finish('tape', m, sheet())


if __name__ == '__main__':
    import sys
    for f in (drone, bag, tape):
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]: f()
