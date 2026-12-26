"""Pack the sounds: work/voice/bed_*.wav and (when they exist) work/voice/lines/*.wav + lines.json  ->  assets/voice/voice.{json,gz}
A loop is stored a little longer than it is, so that the padding of the codec never falls inside it: beds[name] = [offset, bytes, loop seconds or 0]."""
import gzip, json, subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]; W = ROOT / 'work/voice'; OUT = ROOT / 'assets/voice'; OUT.mkdir(parents=True, exist_ok=True)
LOOPS = ('talk', 'speech', 'heli', 'chant'); blob, index = b'', dict(lines={}, beds={})
def seconds(f): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(f)], capture_output=True, text=True).stdout)
def mp3(f, ch, rate, extra=0): return subprocess.run(['ffmpeg', '-v', 'error', *(['-stream_loop', '1'] if extra else []), '-i', str(f), *(['-t', str(extra)] if extra else []), '-ac', str(ch), '-ar', '24000', '-b:a', rate, '-f', 'mp3', '-write_xing', '0', '-id3v2_version', '0', '-'], capture_output=True, check=True).stdout
for f in sorted(W.glob('bed_*.wav')):
    name = f.stem[4:]; loop = round(seconds(f), 5) if name.startswith(LOOPS) else 0; b = mp3(f, 2, '56k', loop + .5 if loop else 0); index['beds'][name] = [len(blob), len(b), loop]; blob += b
lines = W / 'lines/lines.json'
for text, f in (json.loads(lines.read_text()) if lines.exists() else {}).items():
    b = mp3(W / 'lines' / f, 1, '32k'); index['lines'][text] = [len(blob), len(b)]; blob += b
(OUT / 'voice.gz').write_bytes(gzip.compress(blob, 6, mtime=0)); (OUT / 'voice.json').write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')))
print(len(index['beds']), 'beds,', len(index['lines']), 'lines,', round(len(blob) / 1e3), 'KB')
