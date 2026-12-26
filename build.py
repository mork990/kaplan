#!/usr/bin/env python3
"""Build the game: python3 build.py        ->  dist/Kaplan-Mobile-V11.html (one file)
                python3 build.py --web  ->  dist/web/ (a small page, with the heavy data beside it)
                python3 build.py --site ->  dist/site/ (the same, ready for any https host: installs on the home screen, works offline) and dist/Kaplan-site.zip

src/index.html is the page. Three tokens pull the rest in:
  @@part:path@@  a source file that occupies whole lines
  @@file:path@@  a file placed inside a line (shaders)
  @@b64:path@@   a binary asset, base64 encoded
  @@webps:path@@ a JSON list of path00.webp, path01.webp ... in base64
"""
import time, argparse, base64, gzip, hashlib, json, re, shutil, struct, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VERSION = re.search(r'versionName="([\d.]+)"', (ROOT / 'android/AndroidManifest.xml').read_text())[1]      # @@version@@ in a source file
TOKEN = re.compile(r'@@(part|file|b64|webps):([\w./-]+)@@')


def expand(text):
    def put(m):
        kind, path = m.groups()
        if kind == 'webps':
            files = sorted((ROOT / path).parent.glob(Path(path).name + '[0-9][0-9].webp'))
            assert files, path
            return '[' + ','.join('"' + base64.b64encode(f.read_bytes()).decode('ascii') + '"' for f in files) + ']'
        data = (ROOT / path).read_bytes()
        if kind == 'b64':
            return base64.b64encode(data).decode('ascii')
        body = expand(data.decode('utf8'))
        return body[:-1] if kind == 'part' and body.endswith('\n') else body
    return TOKEN.sub(put, text).replace('@@version@@', VERSION)


SEARCH = ('<meta name="claude:search" content="לילה בקפלן: משחק תלת־ממד בדפדפן, סימולציה של הפגנת לילה בצומת קפלן בתל אביב. '
          'מסתובבים ברחוב בין קהל עם דגלים, מפקדים על צוותים, ויש הדגמה עם מד ביצועים. תרחיש בדיוני. 3D night street game, WebGL.">')


def web(out):
    """Same game, but the mesh, the light volume and the people load as files."""
    files, packs = set(), {}
    def data(m): files.add(m[1]); return 'file:' + m[1]
    sources = {p: p.read_text('utf8') for p in (ROOT / 'src').rglob('*') if p.is_file()}
    changed = {p: re.sub(r'@@b64:(assets/[\w/.]+\.gz)@@', data, t) for p, t in sources.items()}
    def put(m):
        kind, path = m.groups()
        p = ROOT / path
        if kind == 'webps' and path.startswith('assets/people/'):      # pictures of people travel in one file per kind
            pics = [f.read_bytes() for f in sorted(p.parent.glob(p.name + '[0-9][0-9].webp'))]
            packs[path + '.gz'] = gzip.compress(struct.pack(f'<{len(pics) + 1}I', len(pics), *map(len, pics)) + b''.join(pics), 1, mtime=0)
            return f'"file:{path}.gz"'
        if kind in ('b64', 'webps') or p not in changed: return expand(m[0])
        body = TOKEN.sub(put, changed[p])
        return body[:-1] if kind == 'part' and body.endswith('\n') else body
    page = TOKEN.sub(put, changed[ROOT / 'src/index.html']).replace('@@version@@', VERSION).replace('</title>', '</title>' + SEARCH, 1)
    shutil.rmtree(out, ignore_errors=True); out.mkdir(parents=True)
    (out / 'index.html').write_text(page, 'utf8')
    for f in sorted(files): (out / f).parent.mkdir(parents=True, exist_ok=True); shutil.copy(ROOT / f, out / f)
    for f, b in packs.items(): (out / f).write_bytes(b)
    files |= set(packs)
    print(out, f'page {len(page.encode())/1e6:.1f} MB,', len(files), 'files', f'{sum((out / f).stat().st_size for f in files)/1e6:.1f} MB')


def site():
    """The web copy with what a browser needs to install it and to keep it for a visit without a network."""
    out = ROOT / 'dist/site'; web(out); extra = ROOT / 'assets/site'
    for f in extra.glob('*.png'): shutil.copy(f, out / f.name)
    page = (out / 'index.html').read_text('utf8'); head = ('<link rel=manifest href=manifest.webmanifest><link rel=icon href=icon-192.png><link rel=apple-touch-icon href=icon-192.png><meta name=theme-color content="#05070a">'
        '<meta name=mobile-web-app-capable content=yes><meta name=apple-mobile-web-app-capable content=yes><meta name=apple-mobile-web-app-status-bar-style content=black-translucent><meta name=apple-mobile-web-app-title content="קפלן">'
        "<script>if('serviceWorker'in navigator&&location.protocol!=='file:'){const s=navigator.serviceWorker;"
        # whoever has a copy asks which version is out, and before a shift starts takes the new one at once. The browser's own check can come a minute late
        "if(s.controller)fetch('sw.js',{cache:'no-store'}).then(r=>r.ok?r.text():'').then(async t=>{const n=(/kaplan-[\\w.-]+/.exec(t)||[])[0],l=await caches.keys(),h=document.getElementById('hud');"
        "const age=q=>+(/-(\\d{8,})-/.exec(q||'')||[])[1]||0;if(!n||l.includes(n)||l.some(q=>q.startsWith('kaplan-')&&age(q)>age(n))||h&&!h.hidden||sessionStorage.getItem('fresh')===n)return;sessionStorage.setItem('fresh',n);for(const k of l)if(k.startsWith('kaplan-'))await caches.delete(k);await(await s.getRegistration())?.unregister();location.reload()}).catch(()=>{});"
        "addEventListener('load',()=>s.register('sw.js',{updateViaCache:'none'}).catch(()=>{}))}</script>")
    (out / 'index.html').write_text(page.replace('</title>', '</title>' + head, 1), 'utf8')
    (out / 'manifest.webmanifest').write_text(json.dumps(dict(name='לילה בקפלן', short_name='קפלן', description='סימולציה של פיקוד על הפגנת לילה בצומת קפלן. תרחיש בדיוני.', lang='he', dir='rtl', id='kaplan', start_url='./', scope='./', display='fullscreen', display_override=['fullscreen', 'standalone'], orientation='landscape',
        background_color='#05070a', theme_color='#05070a', icons=[dict(src=f'icon-{n}.png', sizes=f'{n}x{n}', type='image/png', purpose=p) for n in (192, 512) for p in ('any', 'maskable')]), ensure_ascii=False, indent=1), 'utf8')
    names = sorted(str(f.relative_to(out)) for f in out.rglob('*') if f.is_file()); stamp = f'{VERSION}-{int(time.time()) // 60}-' + hashlib.sha256(b''.join((out / n).read_bytes() for n in names)).hexdigest()[:10]
    (out / 'sw.js').write_text((extra / 'sw.js').read_text('utf8').replace('@@stamp@@', stamp).replace('@@files@@', json.dumps(['./'] + [n for n in names if n != 'index.html'])), 'utf8'); shutil.copy(extra / 'README.txt', out / 'README.txt')
    z = ROOT / 'dist/Kaplan-site.zip'; z.unlink(missing_ok=True)
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as a:
        for f in sorted(out.rglob('*')):
            if f.is_file(): a.write(f, 'kaplan/' + str(f.relative_to(out)))
    print(z, f'{z.stat().st_size/1e6:.1f} MB', stamp)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--out', default=str(ROOT / 'dist/Kaplan-Mobile-V11.html'))
    p.add_argument('--web', action='store_true'); p.add_argument('--site', action='store_true')
    a = p.parse_args(); out = Path(a.out)
    if a.web: web(ROOT / 'dist/web'); raise SystemExit
    if a.site: site(); raise SystemExit
    out.parent.mkdir(parents=True, exist_ok=True)
    data = expand((ROOT / 'src/index.html').read_text('utf8')).encode('utf8')
    out.write_bytes(data)
    print(out, f'{len(data)/1e6:.1f} MB', hashlib.sha256(data).hexdigest()[:16])
