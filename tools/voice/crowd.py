"""The sound of a street full of people, made from many layered voices: work/voice/bed_*.wav
Every voice is one of the free eSpeak NG voices, bent and placed somewhere in the street; with sixty of them no single one is heard.
If work/voice/people/*.wav exist (recorded or better synthetic voices), those are used for the crowd instead."""
import subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt
ROOT = Path(__file__).resolve().parents[2]; W = ROOT / 'work/voice'; W.mkdir(parents=True, exist_ok=True); FS = 24000; rng = np.random.default_rng(12)
TALK = ["ma koR'e ajf'o at'a", "'ani lo jod'ea ?'im ze niS?'aR kaX", "b'o niSaR po 'od k'tsat", "RaG'a ha'omed l'ejad haRamz'oR", "'ejze b'alagan", "h'iG?'u meX'ol ha'aRets", "'ima 'ani ts'ame", "'efo haRak'evet", "ken ken b'esedeR gam'uR", "t'iR'e kama anaS'im", "'ani 'omeR lX'a", "lo n'aXon biXl'al", "toR'id 'et hadeG'el", "titsalts'el 'elaj aXaR kaX", "Xak'e Xak'e S'nija", "z'e haj'a tov meX'od"]
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=FS, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=FS, output='sos'), x)
def tts(ph, voice, pitch, speed):
    r = subprocess.run(['espeak-ng', '-v', f'he+{voice}', '-p', str(pitch), '-s', str(speed), '-a', '160', '--stdout', f'[[{ph}]]'], capture_output=True).stdout; x = np.frombuffer(r[44:], '<i2').astype(np.float32) / 32768; x = resample_poly(x, FS, 22050); k = np.abs(x) > .01; return x[np.argmax(k):len(x) - np.argmax(k[::-1])] if k.any() else x
def bend(x, f): return np.interp(np.arange(0, len(x), f), np.arange(len(x)), x).astype(np.float32)
VO = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'f1', 'f2', 'f3', 'f4', 'f5']
def human(ph, shout=0.):
    v = VO[rng.integers(len(VO))]; x = tts(ph, v, int(rng.uniform(25, 60) + 25 * shout), int(rng.uniform(150, 195))); x = bend(x, rng.uniform(.86, 1.16)); t = np.arange(len(x)) / FS; x = np.interp(np.arange(len(x)) + 14 * np.sin(2 * np.pi * rng.uniform(4.5, 6.5) * t + rng.uniform(0, 6)), np.arange(len(x)), x)
    x = x + shout * .7 * bp(rng.standard_normal(len(x)).astype(np.float32), 900, 3600) * np.interp(np.arange(len(x)), np.arange(0, len(x), 240), np.sqrt(np.convolve(np.abs(x), np.ones(480) / 480, 'same'))[::240]) * .5; x = np.tanh(x * (2 + 5 * shout)); return x / (np.abs(x).max() + 1e-6)
def street(n):
    """a street between towers"""
    m = int(1.7 * FS); t = np.arange(m) / FS; ir = np.stack([rng.standard_normal(m) * np.exp(-t * 3.6) * .055 for _ in (0, 1)], 1); ir[0] = 1
    for d, g in ((.029, .4), (.061, .32), (.11, .28), (.19, .2), (.31, .13)): ir[int(d * FS), 0] += g; ir[int((d + .006) * FS), 1] += g
    return ir
IR = street(0)
def wet(y): return np.stack([fftconvolve(y[:, c], IR[:, c])[:len(y)] for c in (0, 1)], 1)
def add(y, x, at, pan, far, gain, wrap=True):
    x = lp(x, max(900, 7500 / (1 + .06 * far))) * gain / (1 + .05 * far); L, R = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4); i = (int(at * FS) + np.arange(len(x)));  i = i % len(y) if wrap else i[i < len(y)]; np.add.at(y[:, 0], i, x[:len(i)] * L); np.add.at(y[:, 1], i, x[:len(i)] * R)
def save(name, y, peak=.82):
    y = y - y.mean(0); y = np.tanh(y / (np.percentile(np.abs(y), 99.7) + 1e-9) * peak); (W / f'bed_{name}.f32').write_bytes(y.astype('<f4').tobytes()); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(FS), '-ac', '2', '-i', str(W / f'bed_{name}.f32'), str(W / f'bed_{name}.wav')], check=True); (W / f'bed_{name}.f32').unlink(); print(name, round(len(y) / FS, 1), 's')
def loop(y, n): z = y[:n].copy(); return z
def clap(): n = int(.05 * FS); t = np.arange(n) / FS; return bp(rng.standard_normal(n).astype(np.float32), rng.uniform(700, 1100), rng.uniform(2200, 4200)) * np.exp(-t * rng.uniform(70, 130))
if __name__ == '__main__':
    # talk all around: twelve seconds that close on themselves
    N = 12 * FS; y = np.zeros((2 * N, 2))
    for k in range(150): add(y[:N], human(TALK[rng.integers(len(TALK))]), rng.uniform(0, 12), rng.uniform(-1, 1), rng.uniform(4, 60), rng.uniform(.4, 1))
    y[N:] = y[:N]; save('talk', wet(y)[N:])
    # chants: a man with a megaphone gives it, the street gives it back
    B = 60 / 104
    CH = dict(decided=(("ha?'am", 0.), ("heXl'it", 1.6)), justice=(("ts'edek", 0.), ("lekul'am", 1.5)), majority=(("haR'ov", 0.), ("kov'ea", 1.55)))
    for name, words in CH.items():
        n = int(16 * B * FS); y = np.zeros((2 * n, 2)); mega = np.zeros((2 * n, 2)); say = {w: [human(w, 1.) for _ in range(26)] for w, _ in words}
        for bar in range(4):
            crowd = bar % 2 == 1
            for w, b in words:
                if crowd:
                    for k in range(95): add(y[:n], say[w][rng.integers(26)], (bar * 4 + b) * B + rng.normal(.02, .045), rng.uniform(-1, 1), rng.uniform(5, 55), rng.uniform(.5, 1))
                else: add(mega[:n], bp(np.tanh(human(w, .6) * 3), 520, 3300), (bar * 4 + b) * B, -.15, 9, 9.)
            for b in range(4):      # drum and hands
                t = np.arange(int(.34 * FS)) / FS; d = np.sin(2 * np.pi * (74 * t + 26 * (1 - np.exp(-t * 26)) / 26 * 4)) * np.exp(-t * (9 if b % 2 == 0 else 15)) + .22 * bp(rng.standard_normal(len(t)), 200, 1800) * np.exp(-t * 48); add(y[:n], d.astype(np.float32), (bar * 4 + b) * B, .35, 12, 8. if b % 2 == 0 else 5.)
                if crowd:
                    for k in range(26): add(y[:n], clap(), (bar * 4 + b + .5) * B + rng.normal(0, .022), rng.uniform(-1, 1), rng.uniform(4, 40), rng.uniform(.4, 1.1))
        y += mega; y[n:] = y[:n]; save('chant_' + name, wet(y)[n:])
    # applause and whistles, horns, anger
    n = 5 * FS; y = np.zeros((n, 2)); env = lambda t: np.clip(t / .5, 0, 1) * np.clip((4.9 - t) / 2.4, 0, 1)
    for k in range(75):
        r, a, f = rng.uniform(3.4, 5.2), rng.uniform(-1, 1), rng.uniform(4, 45)
        for t in np.arange(rng.uniform(0, .6), 4.8, 1 / r): add(y, clap(), t + rng.normal(0, .015), a, f, env(t) * rng.uniform(.5, 1.), False)
    for k in range(16):
        t = np.arange(int(rng.uniform(.35, .9) * FS)) / FS; T = t[-1]; f = rng.uniform(1700, 2400) + rng.uniform(400, 900) * np.sin(np.pi * t / T) ** 2; add(y, (np.sin(2 * np.pi * np.cumsum(f) / FS) * np.clip(np.sin(np.pi * t / T), 0, 1) ** .5 + .1 * bp(rng.standard_normal(len(t)), 1500, 4000)).astype(np.float32) * .55, rng.uniform(.2, 3.6), rng.uniform(-1, 1), rng.uniform(8, 50), 1., False)
    for k in range(30): add(y, human(["'ej", "h'ej", "ja", "u'a", "jal'a"][rng.integers(5)], 1.), rng.uniform(.1, 3.4), rng.uniform(-1, 1), rng.uniform(6, 50), .7, False)
    save('cheer', wet(y))
    n = 6 * FS; y = np.zeros((n, 2))
    for k in range(60): add(y, human(["l'o l'o", "buz'a", "'aj", "tafs'ik", "lama m'i ata", "zuz m'ipo", "taniX l'o"][rng.integers(7)], 1.), rng.uniform(0, 4.6), rng.uniform(-1, 1), rng.uniform(4, 40), rng.uniform(.5, 1.), False)
    for k in range(4):
        t = np.arange(int(rng.uniform(.8, 2.2) * FS)) / FS; f = rng.uniform(228, 238) * (1 + .004 * np.sin(2 * np.pi * 5 * t)); s = sum(np.sin(2 * np.pi * h * np.cumsum(f) / FS) / h ** .7 for h in range(1, 12)); add(y, (bp(s, 250, 2600) * np.clip(t / .06, 0, 1) * np.clip((t[-1] - t) / .1, 0, 1)).astype(np.float32) * .5, rng.uniform(0, 3.5), rng.uniform(-1, 1), rng.uniform(12, 50), 1., False)
    save('anger', wet(y) * np.interp(np.arange(n) / FS, [0, .3, 4.8, 6], [0, 1, 1, 0])[:, None])
    # somebody speaks on the stage, two streets of echo away: the melody of a speech, not its words
    n = 14 * FS; y = np.zeros((2 * n, 2)); at = .3
    for ph in ("Xaver'im jek'aRim", "b'anu l'ekan ha'eReb", "mik'ol ha'aRets", "k'olam meX'ad", "'anaXnu lo n'ivateR", "tod'a RaB'a laX'em"):
        x = bend(tts(ph, 'm3', 42, 128), .93); x = bp(np.tanh(x * 5), 330, 2600)
        for d, g in ((0, 1), (.18, .7), (.37, .5), (.61, .36), (.93, .2)): add(y[:n], x, at + d, rng.uniform(-.2, .2), 45, g)
        at += len(x) / FS + 1.05
    y[n:] = y[:n]; save('speech', wet(wet(y))[n:], .6)
    # a helicopter that circles: blades, turbine
    n = int(24 / 11.4 * FS) * 2; t = np.arange(n) / FS; ph = (t * 11.4) % 1; blade = np.exp(-((ph - .3) / .11) ** 2); nn = rng.standard_normal(n); y = bp(nn, 45, 190) * (.35 + 2.6 * blade) + .30 * bp(rng.standard_normal(n), 500, 1500) * (.5 + .8 * blade) + .035 * np.sin(2 * np.pi * 612 * t); save('heli', np.stack([y, np.roll(y, 40)], 1), .7)
