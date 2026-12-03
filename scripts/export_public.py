"""Copy public project files without old Git history or local/student data.
Usage: python scripts/export_public.py /home/user/DRL-Buddy-publish
An existing destination Git repository is preserved for subsequent updates.
"""
import fnmatch
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED_DIRS = {'.git', '.arena', '.cache', '__pycache__', 'node_modules', 'dist',
                 '.pytest_cache', '.venv', '.local', 'coverage', 'test-results', 'playwright-report'}
PATTERNS = ['.env', '.env.*', '*.pem', '*.key', '*.db', '*.db-*', '*.sqlite*',
            '*service-account*.json', '*serviceAccount*.json', 'secrets.toml']


def allowed(path):
    parts = path.parts
    if any(x in EXCLUDED_DIRS for x in parts):
        return False
    if parts[0] == 'data' and str(path) != 'data/README.md':
        return False
    # Historical captures and before-screenshots can contain real personal data.
    if parts[0] == 'devtests' and (len(parts) > 2 or path.name.startswith('fixtures_')):
        return False
    return not any(fnmatch.fnmatch(path.name, p) for p in PATTERNS)


def main():
    dest = Path(sys.argv[1]).resolve()
    if dest == ROOT or ROOT in dest.parents or dest in ROOT.parents:
        raise SystemExit('Destination must be outside the working project.')
    dest.mkdir(parents=True, exist_ok=True)
    count = 0
    for src in ROOT.rglob('*'):
        relative = src.relative_to(ROOT)
        if src.is_file() and not src.is_symlink() and allowed(relative):
            target = dest / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, target)
            count += 1
    print(f'Exported {count} public project files. Review git diff before publishing.')
    print('Deleted source files are not auto-deleted from destination. Review git status.')


if __name__ == '__main__':
    main()
