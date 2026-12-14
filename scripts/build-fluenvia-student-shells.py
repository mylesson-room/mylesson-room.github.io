"""Generate canonical student shells and an allowlist of local document templates."""
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
routes = ('cabinet', 'cabinet/lesson', 'cabinet/homework')
manifest = {'cabinet': [], 'lesson': [], 'homework': []}
for file in sorted(ROOT.glob('*.html')):
    if not re.fullmatch(r'[a-z0-9-]+\.html', file.name):
        continue
    html = file.read_text()
    if ('id="cabinet-settings"' in html and ('data-fluenvia-cabinet-wait' in html or file.name == 'student-business-ai-finance.html')
            and file.name.startswith('student-')):
        manifest['cabinet'].append('/' + file.name)
    elif ('data-fluenvia-homework' in html or
          ('homework' in file.stem and any(script in html for script in (
              'gostudy-v1-workbook', 'gostudy-v1-lesson', 'gostudy-vietnam-a2',
          )))):
        manifest['homework'].append('/' + file.name)
    elif ('data-fluenvia-clean-lesson' in html or (file.name.startswith('business-ai-finance-b2-')
          and 'gostudy-clean-lesson-entry.js' in html)):
        manifest['lesson'].append('/' + file.name)
if len(manifest['cabinet']) != 19 or '/student-general-english-a1.html' not in manifest['cabinet'] or '/general-english-a1-01.html' not in manifest['lesson']:
    raise SystemExit(f'Expected 19 canonical student destinations including General English A1: {manifest["cabinet"]}')
manifest_asset = 'assets/gostudy-student-route-manifest.json'
manifest_bytes = json.dumps(manifest, ensure_ascii=False, separators=(',', ':')).encode()
(ROOT / manifest_asset).write_bytes(manifest_bytes)
script = 'assets/gostudy-student-routes.js'
def version(contents): return hashlib.sha256(contents).hexdigest()[:12]
head = (
    '<base href="/"><meta name="fluenvia-document-source" content="/login.html">'
    '<meta name="fluenvia-student-route-phase" content="bootstrap">'
    f'<meta name="fluenvia-student-route-manifest" content="/{manifest_asset}?v={version(manifest_bytes)}">'
    f'<script src="/{script}?v={version((ROOT / script).read_bytes())}"></script>'
)
login = (ROOT / 'login.html').read_text()
for route in routes:
    target = ROOT / route / 'index.html'
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(login.replace('<head>', '<head>' + head, 1))
