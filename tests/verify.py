"""Check the built game: syntax, required parts, and that every asset is embedded."""
from pathlib import Path
import hashlib, re, subprocess, tempfile
html = (Path(__file__).resolve().parents[1] / 'dist/Kaplan-Mobile-V11.html').read_text('utf8')
assert '@@' not in re.sub(r'[A-Za-z0-9+/=]{200,}', '', html), 'an include was left unresolved'
for name in ('function createNight', 'function createPeople', 'function startProof', 'function heatStep(', 'function airView(', 'const nightPlan=', "'kaplan10.'"): assert name in html, name
js = html[html.index('<script>') + 8:html.rindex('</script>')]
with tempfile.NamedTemporaryFile('w', suffix='.js') as f:
    f.write(js); f.flush(); subprocess.run(['node', '--check', f.name], check=True)
print('ok', len(html.encode()) // 1000, 'KB', hashlib.sha256(html.encode()).hexdigest())
