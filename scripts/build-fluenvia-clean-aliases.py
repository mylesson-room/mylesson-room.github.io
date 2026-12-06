"""Build canonical static entry aliases from the existing checked templates."""
from pathlib import Path
from re import subn

root = Path(__file__).resolve().parents[1]
aliases = {
    'login/index.html': 'login.html',
    'teacher/students/index.html': 'gostudy-teacher.html',
}

for target, source in aliases.items():
    original = (root / source).read_text()
    if original.lower().count('<base ') != 0:
        raise SystemExit(f'{source}: unexpected base element')
    def insert_base(match):
        return f'{match[0]}\n<base href="/">\n<meta name="fluenvia-document-source" content="/{source}">'
    html, count = subn(r'<head(?=\s|>)[^>]*>', insert_base, original, count=1)
    if count != 1:
        raise SystemExit(f'{source}: head missing')
    path = root / target
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(html)
