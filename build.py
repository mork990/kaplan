"""Build V10 from editable sources. Optional APK uses the frozen V9 Java shell."""
import argparse, subprocess, sys
from pathlib import Path
root = Path(__file__).resolve().parent
src = root/'src'
dist = root/'dist'
def run(args, cwd=root):
    subprocess.run(args,cwd=cwd,check=True)
if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--apk',action='store_true',help='Also build a local APK with a fresh, ephemeral key')
    args=p.parse_args()
    dist.mkdir(exist_ok=True)
    for script in ['make.py','build.py']:
        run([sys.executable,'-X','utf8',script],src)
    out=dist/'Kaplan-Mobile-V10.html'
    run(['node','v10/integrate.cjs',src/'Kaplan-Mobile-V9.html',out])
    print(out)
    if args.apk:run(['node','tools/test-apk.cjs'])
