"""Check the exact public repository and GitHub Pages build inventories."""
import argparse
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PUBLIC_FILES = {
    "CNAME",
    "index.html",
    "ai/index.html",
    "ai/studio-beta-2.bin",
    "assets/images/alperen-ikinci.png",
    "assets/images/furkan-batin-yangin.png",
    "assets/images/mechbeat-logo.webp",
    "assets/images/mechbeat-poster.jpg",
    "assets/images/phoenix-logo.jpeg",
    "assets/video/mechbeat-trailer.mp4",
    "css/mechbeat-beta.css",
    "css/style.css",
    "js/main.js",
    "js/mechbeat-beta.js",
    *(f"ai/runtime/0.27.7/{name}" for name in (
        "LICENSE", "LICENSE-CPython", "NOTICE.md", "SHA256SUMS",
        "pyodide-lock.json", "pyodide.asm.js", "pyodide.asm.wasm", "pyodide.js",
        "python_stdlib.zip",
    )),
}
# GitHub Pages renders the notice as HTML and supplies the default theme stylesheet.
GENERATED_FILES = {"ai/runtime/0.27.7/NOTICE.html", "assets/css/style.css"}
REPO_ONLY_FILES = {
    ".github/workflows/verify-public-files.yml",
    "_config.yml",
    "_tools/README.md",
    "_tools/pack_beta.py",
    "_tools/verify_public_files.py",
}


def check_paths(actual, expected, label):
    unexpected = actual - expected
    missing = expected - actual
    if not unexpected and not missing:
        print(f"{label}: {len(actual)} approved paths.")
        return True
    if unexpected:
        print(f"{label}: unexpected paths:")
        for path in sorted(unexpected):
            print(f"  {path!r}")
    if missing:
        print(f"{label}: missing paths:")
        for path in sorted(missing):
            print(f"  {path!r}")
    return False


def check_repository():
    entries = subprocess.check_output(["git", "ls-files", "--stage", "-z"], cwd=ROOT)
    files = set()
    regular = True
    for entry in entries.split(b"\0"):
        if not entry:
            continue
        metadata, name = entry.split(b"\t", 1)
        mode, _, stage = metadata.split()
        path = name.decode("utf-8", errors="surrogateescape")
        files.add(path)
        if mode not in (b"100644", b"100755") or stage != b"0":
            print(f"Public repository: unsafe file type or index state for {path!r}.")
            regular = False
    return check_paths(files, PUBLIC_FILES | REPO_ONLY_FILES, "Public repository") and regular


def check_build(directory):
    if not directory.is_dir() or directory.is_symlink():
        print("Pages build: expected a build directory.")
        return False
    files = set()
    regular = True
    for path in directory.rglob("*"):
        relative = path.relative_to(directory).as_posix()
        if path.is_symlink() or not (path.is_dir() or path.is_file()):
            print(f"Pages build: unsafe file type for {relative!r}.")
            regular = False
        elif path.is_file():
            files.add(relative)
    return check_paths(files, PUBLIC_FILES | GENERATED_FILES, "Pages build") and regular


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--built-site", type=Path, help="Jekyll output directory")
    args = parser.parse_args()
    repository_ok = check_repository()
    build_ok = args.built_site is None or check_build(args.built_site)
    return 0 if repository_ok and build_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
