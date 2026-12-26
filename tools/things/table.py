"""The table of the command post: a folding table with a laminated map, and what people put down while they talk.

python tools/things/table.py  ->  work/things/maptable.npz (packed by pack.py)
The long side is along y; whoever leads stands at -x and reads the map upright. Parts 35 and 36: the two halves of the map.
"""
import numpy as np
from vehicle import Mesh, Sheet, box, rod, lathe_z, solid, finish, TRIM, CHROME, DARK, WHITE, RED
STONE, LIT = 30, 33


def maptable():
    m = Mesh(); H, W, L = .765, .92, 1.80; Z = lambda a: np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]]); r = np.random.default_rng(5)
    box(m, [0, 0, H - .016], [W, L, .032], WHITE, .010); [box(m, [s * (W / 2 - .035), 0, H - .048], [.028, L - .22, .034], CHROME, .004) for s in (-1, 1)]
    for sy in (-1, 1):                              # two folding trestles
        y0, y1 = sy * .62, sy * .70
        for sx in (-1, 1): rod(m, [sx * .33, y0, H - .05], [sx * .37, y1, .012], .0135, .0135, CHROME, 9); lathe_z(m, np.array([sx * .37, y1, 0]), [(.019, 0), (.019, .022), (.014, .030)], DARK, 9)
        rod(m, [-.352, (y0 + y1) / 2, .36], [.352, (y0 + y1) / 2, .36], .010, .010, CHROME, 7); rod(m, [-.33, y0, H - .06], [.33, y0, H - .06], .0125, .0125, CHROME, 7); rod(m, [0, y0, H - .06], [0, sy * .24, H - .045], .008, .008, CHROME, 6)
    # the map lies on it, a little crooked, taped at the corners
    A, B = .385, .735; T = Z(.018); P = lambda x_, y_, z_=H + .0022: T @ np.array([x_, y_, z_])
    for part, a, b in ((35, B, 0.), (36, 0., -B)): solid(m, np.array([P(-A, a), P(-A, b), P(A, b), P(A, a)]), np.array([[0, 1, 2, 3]]), part, uv=np.array([[.002, .998], [.998, .998], [.998, .002], [.002, .002]]))
    for sx in (-1, 1):
        for sy in (-1, 1): box(m, P(sx * (A - .012), sy * (B - .012), H + .003), [.055, .018, .0012], 24, .0004, tilt=Z(.8 * sx * sy + .1))
    # cups, markers, a radio standing up, a folder, a hand lamp
    for x_, y_, h in ((.40, .52, .092), (.33, -.80, .092), (-.36, .84, .078)): lathe_z(m, np.array([x_, y_, H]), [(.027, 0), (.036, h), (.0385, h + .002), (.0355, h + .002), (.0335, h - .012), (.0, h - .012)], WHITE, 16); lathe_z(m, np.array([x_, y_, H + h - .014]), [(.0335, 0), (.0, .001)], DARK, 12)
    for (x_, y_, a, part) in ((-.12, .33, .5, RED), (.05, .26, 1.2, 24), (-.28, -.42, 2.5, DARK)): d = np.array([np.cos(a), np.sin(a), 0]) * .066; c = np.array([x_, y_, H + .0105]); rod(m, c - d, c + d * .55, .0078, .0078, WHITE, 9); rod(m, c + d * .55, c + d, .0086, .0080, part, 9)
    box(m, [.36, .16, H + .066], [.032, .056, .118], TRIM, .007, tilt=Z(.5)); rod(m, [.352, .144, H + .12], [.350, .140, H + .205], .0055, .0040, DARK, 7); box(m, [.3462, .1525, H + .092], [.003, .036, .020], 15, .001, tilt=Z(.5))
    box(m, [.40, -.34, H + .007], [.215, .30, .010], 24, .002, tilt=Z(-.12)); box(m, [.40, -.34, H + .0135], [.205, .29, .004], WHITE, .001, tilt=Z(-.10)); [box(m, [.40 + .001 * k, -.42 + .034 * k, H + .0157], [.004, r.uniform(.11, .22), .0004], TRIM, .0001, tilt=Z(np.pi / 2 - .10)) for k in range(0)]
    lathe_z(m, np.array([.38, .80, H]), [(.052, 0), (.054, .010), (.054, .030), (.046, .036)], DARK, 18); lathe_z(m, np.array([.38, .80, H + .034]), [(.043, 0), (.043, .088)], LIT, 18); lathe_z(m, np.array([.38, .80, H + .122]), [(.050, 0), (.050, .012), (.030, .026), (.0, .027)], DARK, 18)
    finish('maptable', m, Sheet(2.2, 1.2, 1.2, 218))


if __name__ == '__main__': maptable()
