"""Give every lamp head a colour and power: work/lamps_raw.txt -> work/lamps.txt, and the street height grid."""
import json, re
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parents[2]
p = np.loadtxt(ROOT / 'work/lamps_raw.txt')
src = (ROOT / 'src/data/ground.js').read_text('utf8')
table = json.loads(src[src.index('gradeData=') + 10:src.index(';')])
def grade(x, y):
    h = 0
    for a, b, pts in table:
        q = np.array(pts); h = h + np.interp(a * x + b * y, q[:, 0], q[:, 1])
    return h
warm, neutral, sodium = np.array([1, .78, .52]), np.array([1, .88, .70]), np.array([1, .60, .24])
rng = np.random.default_rng(11); rows = []
for x, y, z in p:
    h = max(3., z - grade(x, y))
    # Kaplan carries newer white LED heads, Begin the warmer ones, side paths still have sodium
    tone = neutral if abs(y + 8) < 22 and x < -30 else sodium if h < 6.2 or (y > 45 and x < 0) else warm
    c = tone * (1 + .10 * rng.standard_normal(3) * [.3, .5, 1]) * (.92 + .16 * rng.random())
    rows.append([x, y, z - .12, *(c * 1.15 * h ** 2), min(60, 5.2 * h + 10)])
rows.append([-56, 5, 4.05, *(np.array([.86, .95, 1]) * 9), 22])          # work light under the command canopy
rows.append([-46.8, 1.9, 3.0, *(np.array([.86, .95, 1]) * 2.2), 14])
np.savetxt(ROOT / 'work/lamps.txt', rows, fmt='%.4f'); T = np.radians(38)
with open(ROOT / 'work/lamps.txt', 'a') as f:                                            # light towers around the crowd: tilted floods, so three more numbers say where they look
    for x, y, a in json.loads((ROOT / 'work/things/towers.json').read_text()):
        for d in (-.44, .44): f.write('%.3f %.3f %.3f %.1f %.1f %.1f -60 %.4f %.4f %.4f\n' % (x + .86 * np.cos(a) - d * np.sin(a), y + .86 * np.sin(a) + d * np.cos(a), float(grade(x, y)) + 8.36, 108, 107, 101, np.cos(T) * np.cos(a), np.cos(T) * np.sin(a), -np.sin(T)))
Q = 512; g = -116 + (np.arange(Q) + .5) * 160 / Q; k = -88 + (np.arange(Q) + .5) * 160 / Q
grade(*np.meshgrid(g, k)).astype('<f4').tofile(ROOT / 'work/grade.f32')
print(len(rows))
