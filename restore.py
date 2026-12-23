"""Restore the four split Kaplan files. Run once before building or playing."""
from hashlib import sha256
from pathlib import Path
import sys

root = Path(__file__).resolve().parent
targets = (
    "android/Kaplan-V9.apk",
    "art/Kaplan-V10-Scene.blend",
    "dist/Kaplan-Mobile-V10.html",
    "dist/Kaplan-V10-Test.apk",
)
hashes = {path: digest for digest, path in (line.split("  ", 1) for line in
          (root / "SHA256SUMS").read_text(encoding="utf-8").splitlines())}

def restore(name):
    path = root / name
    if path.exists():
        if sha256(path.read_bytes()).hexdigest() != hashes[name]:
            raise ValueError(f"{name} has local changes. Back it up and move it before restoring.")
        print("Verified", name)
        return
    data = b"".join((root / (name + suffix)).read_bytes() for suffix in (".part1", ".part2"))
    if sha256(data).hexdigest() != hashes[name]:
        raise ValueError(f"Checksum mismatch for {name}. Download both parts again.")
    with path.open("xb") as out:
        out.write(data)
    if sha256(path.read_bytes()).hexdigest() != hashes[name]:
        raise ValueError(f"Write check failed for {name}.")
    print("Restored and verified", name)

if __name__ == "__main__":
    try:
        for name in targets:
            restore(name)
    except (OSError, ValueError) as error:
        sys.exit(str(error))
    print("Ready. Open dist/Kaplan-Mobile-V10.html or read README.md for build instructions.")
