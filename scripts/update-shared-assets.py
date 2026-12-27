"""Refresh GoStudy asset URLs and verify every catalog page uses the shared dictionary."""
import hashlib
import re
from pathlib import Path
from functools import lru_cache

ROOT = Path(__file__).resolve().parent.parent
ASSET = re.compile(r'(assets/(?:gostudy-(?:[a-z-]+|v1-[a-z-]+)|business-ai-workbook)\.(?:js|css))(?:\?v=[\w-]+)?(?=["\'])')
HOMEWORK_CHROME = re.compile(r'(assets/fluenvia-homework\.(?:js|css))(?:\?v=[\w-]+)?(?=["\'])')
@lru_cache
def digest(url):
    return hashlib.sha256((ROOT / url).read_bytes()).hexdigest()[:12]

LOADING_CHROME = ('<span class="lesson-loading-title" lang="en">Getting ready…</span>'
                  '<span class="lesson-loading-track" aria-hidden="true"></span>')


def shared_loading_style(html):
    if 'assets/gostudy-entry-loading.css' not in html:
        html = re.sub(r'</head>', lambda m: '<link rel="stylesheet" href="assets/gostudy-entry-loading.css">\n' + m[0],
                      html, count=1, flags=re.I)
    return html


def lesson_entry_loading(path, html):
    if any(key in path.stem for key in ('-homework', 'homework-')) or path.stem.startswith('student-'):
        return html
    if 'assets/gostudy-v1-lesson.css' not in html or not any(asset in html for asset in (
        'gostudy-v1-lesson.js', 'gostudy-placement.js', 'gostudy-ielts-reading.js',
        'gostudy-vietnam-a2.js', 'fluenvia-michael-light-loader.js',
    )):
        return html
    if 'assets/gostudy-lesson-loading.js' not in html:
        font = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&amp;display=swap">\n'
                if 'family=Manrope:' not in html else '')
        html = html.replace('</head>', font + '<script src="assets/gostudy-lesson-loading.js"></script>\n</head>', 1)
    html = shared_loading_style(html)
    html = re.sub(r'(<p id="(?:gostudyLessonLoad|vietnam-loading|lightLessonLoading)" role="status")>Getting ready…</p>',
                  lambda m: m[1] + ' class="lesson-loading-initial">' + LOADING_CHROME + '</p>', html)
    html = html.replace(' data-lesson-loading-preview', '')
    if path.name == 'business-ai-finance-b2-02-new.html' and 'data-lesson-script=' not in html:
        html = html.replace('<body ', '<body data-lesson-script="assets/gostudy-v1-lesson.js" ', 1)
    # These two pilot assets use the Fluenvia prefix, not the generic GoStudy hash filter.
    if path.name in {'business-ai-finance-b2-02.html', 'business-ai-finance-b2-02-new.html', 'business-ai-finance-b2-04.html'}:
        pilot = re.compile(r"(assets/fluenvia-(?:classroom|michael-light-loader)\.(?:css|js))(?:\?v=[\w-]+)?(?=[\"'])")
        html = pilot.sub(lambda match: f'{match[1]}?v={digest(match[1])}', html)
    # All compact-call pages need cache busting on presentation changes.
    elif 'data-fluenvia-classroom="shared"' in html:
        shared_ui = re.compile(r'(assets/fluenvia-classroom\.(?:css|js))(?:\?v=[\w-]+)?(?=")')
        html = shared_ui.sub(lambda match: f'{match[1]}?v={digest(match[1])}', html)
    return html

def startup_screen(path, html):
    protected = 'id="gostudyAccessGate"' in html and 'assets/gostudy-private-access.js' in html
    shared_entry = (path.name in {'login.html', 'gostudy-account.html'} or
                    (path.name.startswith('student-') and 'id="cabinet-status"' in html and 'assets/gostudy-sync.js' in html))
    legacy_homework = 'id="homework-status"' in html and 'assets/gostudy-homework.js' in html
    if not (protected or shared_entry or legacy_homework) or 'data-fluenvia-entry-pending' in html or 'id="fluenviaEntryLoading"' in html:
        return html
    homework_loader = protected and ('data-homework-only' in html or 'data-vietnam-homework' in html)
    font = ('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&amp;display=swap">\n'
            if 'family=Manrope:' not in html else '')
    html = shared_loading_style(html)
    html = re.sub(r'</head>', lambda m: font
                  + '<noscript><style>#fluenviaEntryLoading{display:none!important}body[data-fluenvia-starting]>*{visibility:visible}</style></noscript>\n' + m[0],
                  html, count=1, flags=re.I)
    screen = '<div id="fluenviaEntryLoading" role="status">' + LOADING_CHROME + '<span class="fluenvia-entry-retry"></span></div>'
    watchdog = ('<script>setTimeout(()=>{const screen=document.getElementById("fluenviaEntryLoading");'
                'if(!screen||screen.hidden)return;const retry=screen.querySelector(".fluenvia-entry-retry");'
                'const link=document.createElement("a");link.href=location.href;link.textContent="Попробовать снова";'
                'screen.querySelector(".lesson-loading-title").textContent="Не удалось завершить загрузку.";' 
                'screen.querySelector(".lesson-loading-track").hidden=true;retry.replaceChildren(link)},45000)</script>')
    stage = ('homework' if homework_loader or legacy_homework else 'cabinet' if path.name.startswith('student-') else
             'lesson' if protected else 'startup')
    watchdog = watchdog.replace('retry.replaceChildren(link)',
                                f'retry.replaceChildren(link);window.FluenviaDiagnostics?.report("{stage}","timeout",45000)')
    pending = ' data-fluenvia-starting' + (' data-fluenvia-starting-workbook' if homework_loader else '')
    return re.sub(r'<body(?=\s|>)[^>]*>', lambda m: m[0][:-1]+pending+'>'+screen+watchdog, html, count=1, flags=re.I)


def cabinet_assignment_loading(path, html):
    if not path.name.startswith('student-') or 'id="fluenviaCabinetReadiness"' in html:
        return html
    # Michael already has an assignment-aware Getting ready gate.
    if path.name == 'student-business-ai-finance.html':
        return shared_loading_style(html)
    if 'data-central-assignment-course=' not in html and path.name not in {
        'student-travel-a2.html', 'student-sweden.html', 'student-art-b1.html', 'student-english-placement.html'
    }:
        return html
    html = shared_loading_style(html)
    screen = ('<div id="fluenviaCabinetReadiness" role="status">' + LOADING_CHROME +
              '<a href="login.html" hidden>Войти</a></div>'
              '<script src="assets/gostudy-cabinet-readiness.js"></script>')
    return re.sub(r'<body(?=\s|>)[^>]*>',
                  lambda m: m[0][:-1]+' data-fluenvia-cabinet-wait>'+screen,
                  html, count=1, flags=re.I)


def classroom_controls(html):
    dictionary = any(name in html for name in (
        'gostudy-v1-lesson.js', 'gostudy-v1-workbook.js', 'gostudy-v1-vocabulary.js',
        'gostudy-glass-vocabulary.js', 'data-unified-b1-cabinet', 'data-unified-course-cabinet',
    ))
    attributes = []
    if dictionary:
        attributes.append('data-word-actions')
        if 'assets/gostudy-word-actions.js' not in html:
            shared = (
                '<link rel="stylesheet" href="assets/gostudy-word-actions.css">\n'
                '<script src="assets/gostudy-word-actions.js" '
                'data-finance-live-src="assets/gostudy-finance-live.js"></script>\n'
            )
            html = html.replace('</head>', shared + '</head>', 1)
    if 'gostudy-v1-workbook.js' in html:
        attributes.append('data-stable-writing')
    if 'data-jaas-video-pilot' in html and 'data-homework-only' not in html:
        attributes.append('data-jaas-mobile-panel')
    # Dynamic video loaders must use the same content-versioned adapter as
    # direct script tags; a static ?v= alias can outlive a release.
    dynamic_video = any(asset in html for asset in (
        'assets/gostudy-finance-private-lesson.js',
        'assets/fluenvia-michael-light-loader.js',
        'assets/gostudy-b1-stories-video.js',
    ))
    if dynamic_video and 'data-homework-only' not in html:
        html = re.sub(r' data-jaas-video-script="[^"]*"', '', html, count=1)
        video = 'assets/gostudy-jaas-video.js'
        attributes.append(f'data-jaas-video-script="{video}?v={digest(video)}"')
    return re.sub(r'<body(?=\s|>)[^>]*>', lambda match:
                  match[0][:-1] + ''.join(' ' + attribute for attribute in attributes
                                         if attribute not in match[0]) + '>', html, count=1)


def input_styles(html):
    if not ('assets/gostudy-' in html or 'assets/fluenvia-' in html):
        return html
    css, js = ('assets/fluenvia-input-modality.css', 'assets/fluenvia-input-modality.js')
    if css not in html and js not in html:
        includes = (f'<link rel="stylesheet" href="{css}?v={digest(css)}">\n'
                    f'<script src="{js}?v={digest(js)}"></script>\n')
        html = re.sub(r'</head>', lambda m: includes + m[0], html, count=1, flags=re.I)
    return html


CLEAN_ROUTE_CABINETS = {
    'student-art-b1.html',
    'student-business-ai.html',
    'student-country-house.html',
    'student-engineering-c1.html',
    'student-english-placement.html',
    'student-feed-b2.html',
    'student-finance-b1.html',
    'student-first-sales.html',
    'student-general-english-a1.html',
    'student-general-english-b1-stories.html',
    'student-general-english-b1.html',
    'student-general-english-b2.html',
    'student-ielts-reading.html',
    'student-pharma.html',
    'student-sports-b2.html',
    'student-sweden.html',
    'student-tiktok-a2.html',
    'student-travel-a2.html',
}
CLEAN_ROUTE_LESSONS = {
    'art-b1-08.html',
    'general-english-b1-stories-03.html',
    'irina-hotel-a2-07.html',
    'pharma-c1-ai-accountability.html',
    'regina-travel-b1-02.html',

    'alla-apartment-a2-02.html',
    'art-b1-03.html',
    'art-b1-04.html',
    'art-b1-05.html',
    'art-b1-06.html',
    'art-b1-07.html',
    'barcelona-appeal-b2-04.html',
    'business-ai-b2c1-03.html',
    'engineering-c1-01.html',
    'feed-b2-beyond-tourist-trail.html',
    'finance-b1-exchange-rate.html',
    'finance-b1-business-models.html',
    'finance-b1-when-a-big-company-fails.html',
    'first-sales-c1-03.html',
    'general-english-a1-01.html',
    'general-english-b1-01.html',
    'general-english-b1-stories-01.html',
    'general-english-b1-stories-02.html',
    'general-english-b2-02.html',
    'ielts-reading-04.html',
    'irina-hotel-a2-06.html',
    'my-trip-to-vietnam-a2.html',
    'pharma-ai-evidence-c1-20261118.html',
    'positive-thinking-a2.html',
    'sweden-a2-02-michael.html',
    'sweden-a2-02.html',
    'sweden-a2-03.html',
    'tiktok-a2.html',
    'travel-a2-change-of-plan.html',
    'travel-a2-culture-shock.html',
    'travel-a2-the-bus-that-never-came.html',
    'tiktok-a2-a-feed-that-fits-you.html',
    'travel-a2-the-photo-in-the-book.html',
    'travel-a2-everyday-customs.html',
}

def enable_student_ai(path, html):
    if path.name not in CLEAN_ROUTE_CABINETS | {'student-business-ai-finance.html'}:
        return html
    css = 'assets/fluenvia-ai-pilot.css'
    js = 'assets/fluenvia-ai-pilot.js'
    # Olga already had explicit includes. Replace rather than attaching twice.
    html = re.sub(r'<link\s+rel="stylesheet"\s+href="assets/fluenvia-ai-pilot\.css(?:\?v=[\w-]+)?"\s*>\s*', '', html)
    html = re.sub(r'<script\s+(?:defer\s+)?src="assets/fluenvia-ai-pilot\.js(?:\?v=[\w-]+)?"\s*>\s*</script>\s*', '', html)
    assets = (f'<link rel="stylesheet" href="{css}?v={digest(css)}">\n'
              f'<script defer src="{js}?v={digest(js)}"></script>\n')
    html = re.sub(r'</head>', lambda m: assets + m[0], html, count=1, flags=re.I)
    flag = 'data-fluenvia-ai-pilot'
    return re.sub(r'<body(?=\s|>)[^>]*>', lambda m: m[0] if flag in m[0] else m[0][:-1]+' '+flag+'>',
                  html, count=1, flags=re.I)

def enable_clean_route(path, html):
    if path.name in CLEAN_ROUTE_CABINETS:
        marker = 'data-fluenvia-clean-cabinet'
    elif path.name in CLEAN_ROUTE_LESSONS:
        marker = 'data-fluenvia-clean-lesson'
    else:
        return html
    script = 'assets/gostudy-clean-lesson-entry.js'
    include = '' if script in html else f'<script src="{script}"></script>\n'
    return re.sub(r'<body(?=\s|>)[^>]*>', lambda m:
                  (m[0] if marker in m[0] else m[0][:-1] + ' ' + marker + '>') +
                  ('\n' + include if include else ''), html, count=1)


# Stamp the vocabulary loaded after cabinet authorization before hashing its
# parent script into the HTML. No hand-maintained version can lag a release.
sync_script = ROOT / 'assets/gostudy-sync.js'
sync_source = sync_script.read_text()
vocab_loader = re.compile(r'(assets/gostudy-v1-vocabulary\.js)(?:\?v=[\w-]+)?(?=[\"\'])')
sync_updated, vocab_count = vocab_loader.subn(lambda match: f'{match[1]}?v={digest(match[1])}', sync_source)
if vocab_count != 1:
    raise SystemExit('Expected exactly one dynamic cabinet vocabulary loader')
if sync_updated != sync_source:
    sync_script.write_text(sync_updated)

# Version shared templates and transport even when another JS file mounts
# them after authorization. The parent scripts are hashed into HTML below.
for name, asset in (
    ('gostudy-sync.js', 'gostudy-v1-cabinet.js'),
    ('gostudy-placement.js', 'gostudy-finance-live.js'),
    ('fluenvia-michael-light-loader.js', 'gostudy-homework.js'),
    ('gostudy-sweden-assignment-student.js', 'gostudy-finance-live.js'),
    ('gostudy-v1-classroom.js', 'gostudy-finance-live.js'),
):
    source = ROOT / 'assets' / name
    target = 'assets/' + asset
    matcher = re.compile(re.escape(target) + r'(?:\?v=[\w-]+)?(?=["\x27])')
    src = source.read_text()
    stamped, count = matcher.subn(lambda _: f'{target}?v={digest(target)}', src)
    if count != 1:
        raise SystemExit(f'{name}: expected one dynamic loader for {asset}')
    if stamped != src:
        source.write_text(stamped)

for path in sorted(ROOT.glob('*.html')):
    original = path.read_text()
    html = enable_student_ai(path, enable_clean_route(path, input_styles(startup_screen(path, lesson_entry_loading(path, classroom_controls(original))))))
    html = cabinet_assignment_loading(path, html)
    # Keep the readiness screen styled even if the stylesheet is unavailable
    # during a hard reload or while swapping the canonical student document.
    if 'assets/gostudy-entry-loading.css' in html and 'id="fluenvia-critical-readiness"' not in html:
        readiness_css = (ROOT / 'assets/gostudy-entry-loading.css').read_text()
        html = re.sub(r'<link\b[^>]*href="assets/gostudy-entry-loading\.css(?:\?v=[^"]*)?"[^>]*>',
                      lambda m: '<style id="fluenvia-critical-readiness">' + readiness_css +
                      '</style>\n' + m[0], html, count=1)
    diag = 'assets/gostudy-temporary-diagnostics.js'
    if diag not in html and any(asset in html for asset in (
        'gostudy-sync.js', 'gostudy-private-access.js', 'gostudy-jaas-video.js',
    )):
        html = re.sub(r'<head(?=\s|>)[^>]*>', lambda m: m[0] +
                      f'\n<script src="{diag}"></script>', html, count=1, flags=re.I)
    if path.name in {'student-business-ai-finance.html','business-ai-finance-b2-02.html',
                     'business-ai-finance-b2-02-new.html','business-ai-finance-b2-03.html','business-ai-finance-b2-04.html'}:
        clean_entry = 'assets/gostudy-clean-lesson-entry.js'
        if clean_entry not in html:
            html = html.replace('</head>', f'<script src="{clean_entry}"></script>\n</head>', 1)
    if path.name.startswith('student-') and 'assets/fluenvia-michael-cabinet.css' in html:
        cabinet_theme = re.compile(r'(assets/fluenvia-michael-cabinet\.css)(?:\?v=[\w-]+)?(?=")')
        html = cabinet_theme.sub(lambda match: f'{match[1]}?v={digest(match[1])}', html)
    # Use one exercise theme across current and legacy homework documents.
    if re.search(r'(?:^|-)homework(?:-|$)', path.stem):
        asset = 'assets/gostudy-homework-exercises.css'
        link = f'<link rel="stylesheet" id="fluenvia-homework-exercises" href="{asset}?v={digest(asset)}">'
        if 'id="fluenvia-homework-exercises"' in html:
            html = re.sub(r'<link[^>]+id="fluenvia-homework-exercises"[^>]*>', link, html, count=1)
        else:
            html = re.sub(r'</head>', lambda match: link + '\n' + match[0], html, count=1, flags=re.I)
    if 'data-fluenvia-homework' in html:
        html = HOMEWORK_CHROME.sub(lambda match: f'{match[1]}?v={digest(match[1])}', html)
    if 'id="cabinet-settings"' not in html and 'data-vocab-course=' not in html and 'data-finance-live' not in html and 'data-ielts-private-lesson' not in html and 'data-placement-' not in html and path.name not in {'login.html','gostudy-account.html','gostudy-teacher.html','gostudy-ui-kit.html'}:
        if html != original:
            path.write_text(ASSET.sub(lambda match: f'{match[1]}?v={digest(match[1])}', html))
        continue
    # Course-restricted cabinets mount Michael's shared vocabulary dynamically
    # only after the existing Supabase enrollment/role check succeeds.
    shared_cabinet = (
        path.name in {
            'student-general-english-b1-stories.html',
            'student-general-english-b1.html',
            'student-tiktok-a2.html',
        }
        and (
            'data-unified-b1-cabinet' in html
            or 'data-unified-course-cabinet' in html
        )
        and 'id="cabinet-settings"' in html
        and 'assets/gostudy-v1-cabinet.css' in html
        and 'assets/gostudy-sync.js' in html
    )
    if 'data-vocab-course=' in html and 'assets/gostudy-glass-vocabulary.js' not in html and not shared_cabinet:
        raise SystemExit(f'{path.name}: shared dictionary missing')
    if '<meta name="gostudy-current-lesson">' in html and 'assets/gostudy-lesson-room.css' not in html:
        styles = ('gostudy-lesson-room.css', 'business-ai-workbook.css?v=2', 'gostudy-color-workbook.css')
        links = ''.join(f'<link rel="stylesheet" href="assets/{style}">\n' for style in styles)
        html = html.replace('</head>', links + '</head>', 1)
    if '<meta name="gostudy-current-lesson">' in html or 'assets/gostudy-vimbox-workbook.js' in html:
        html = re.sub(r'(<script (?:defer )?src="assets/gostudy-sync\.js)', r'<script src="assets/gostudy-classroom-ui.js"></script>\1', html, count=1) if 'assets/gostudy-classroom-ui.js' not in html else html
    if 'id="student-home"' in html and 'assets/gostudy-lesson-header.css' not in html:
        html = html.replace('</head>', '<link rel="stylesheet" href="assets/gostudy-lesson-header.css"></head>', 1)
    def version(match):
        url = match[1]
        stamp = digest(url)
        return f'{url}?v={stamp}'
    updated = ASSET.sub(version, html)
    if updated != original:
        path.write_text(updated)

# The direct entry lives in a real nested Pages directory, not a 404 fallback.
clean_lesson_entry = ROOT / 'cabinet/lesson/index.html'
if clean_lesson_entry.exists():
    html = clean_lesson_entry.read_text()
    updated = ASSET.sub(lambda match: f'{match[1]}?v={digest(match[1])}', html)
    if updated != html:
        clean_lesson_entry.write_text(updated)

# Human lesson chat only; keep the composer and line-break styles in one bundle.
for path in sorted(ROOT.glob('*.html')):
    html = path.read_text()
    before = html
    reviewed_style = 'assets/fluenvia-exercise-reviewed.css'
    reviewed_private = path.name in {
        'general-english-b1-stories-02.html', 'general-english-b1-stories-03.html',
        'travel-a2-culture-shock.html', 'general-english-a1-01.html',
        'engineering-c1-01.html', 'feed-b2-how-trends-take-off.html', 'feed-b2-new-year-new-me.html', 'english-placement.html',
        'general-english-b2-02.html', 'irina-hotel-a2-06.html', 'irina-hotel-a2-07.html',
        'pharma-c1-ai-accountability.html', 'regina-travel-b1-02.html',
        'barcelona-appeal-b2-04.html', 'business-ai-b2c1-03.html', 'general-english-b1-01.html',
        'art-b1-03.html', 'sweden-a2-03.html', 'sweden-a2-02-michael.html',
        'art-b1-04.html', 'art-b1-05.html', 'art-b1-06.html', 'art-b1-07.html', 'art-b1-08.html',
        'finance-b1-business-models.html', 'finance-b1-when-a-big-company-fails.html', 'business-ai-finance-b2-03.html', 'business-ai-finance-b2-04.html',
        'tiktok-a2.html', 'my-trip-to-vietnam-a2.html', 'first-sales-c1-03.html',
        'general-english-b1-notice-nobody-read.html',
    }
    if reviewed_private:
        if 'data-lesson-slug=' not in html and 'data-reviewed-lesson=' not in html:
            html = html.replace('<body ', f'<body data-reviewed-lesson="{path.stem}" ', 1)
        reviewed_manifest = 'assets/fluenvia-reviewed-private.js'
        script = f'<script id="fluenvia-reviewed-private" src="{reviewed_manifest}?v={digest(reviewed_manifest)}"></script>'
        if 'id="fluenvia-reviewed-private"' in html:
            html = re.sub(r'<script[^>]+id="fluenvia-reviewed-private"[^>]*></script>', script, html, count=1)
        else:
            html = html.replace('</head>', script + '\n</head>', 1)
    reviewed_special = path.name in {
        'business-ai-finance-b2-02.html', 'business-ai-finance-b2-02-new.html', 'ielts-reading-04.html',
    }
    if (reviewed_special or reviewed_private) and not any(marker in html for marker in (
        'data-homework-layout', 'data-homework-only', 'data-finance-homework',
        'data-vietnam-homework', 'data-fluenvia-homework', 'data-homework-single-page',
    )) and (reviewed_private or not any(marker in html for marker in (
        'data-localized-exercise-labels', 'data-page-scope="general-a1-1a"',
    ))) and 'homework' not in path.stem:
        for reviewed_asset in ('gostudy-v1-exercises', 'gostudy-ielts-reading', 'gostudy-placement',
                               'gostudy-homework', 'fluenvia-michael-light-loader',
                               'gostudy-sweden02-michael-listening', 'gostudy-sweden03-listening'):
            html = re.sub(r'(assets/'+reviewed_asset+r'\.js)(?:\?v=[\w-]+)?(?=["\'])',
                          lambda m: f'{m[1]}?v={digest(m[1])}', html)
        reviewed_link = f'<link rel="stylesheet" id="fluenvia-exercise-reviewed" href="{reviewed_style}?v={digest(reviewed_style)}">'
        if 'id="fluenvia-exercise-reviewed"' in html:
            html = re.sub(r'<link[^>]+id="fluenvia-exercise-reviewed"[^>]*>', reviewed_link, html, count=1)
        else:
            html = html.replace('</head>', reviewed_link + '\n</head>', 1)
    composer = 'assets/gostudy-classroom-composer.js'
    human_chat = (any(asset in html for asset in (
        'assets/gostudy-v1-lesson.js', 'assets/gostudy-v1-classroom.js',
        'assets/gostudy-b1-stories-chat.js', 'assets/fluenvia-michael-light-loader.js',
        'assets/gostudy-ielts-reading.js', 'assets/gostudy-placement.js',
        'assets/gostudy-vietnam-a2.js',
    )) and not any(marker in html for marker in (
        'data-homework-layout', 'data-homework-only', 'data-vietnam-homework', 'data-placement-cabinet',
    )))
    if human_chat and 'homework' not in path.stem:
        css = 'assets/gostudy-classroom-composer.css'
        if composer not in html:
            html = html.replace('</head>', f'<script src="{composer}?v={digest(composer)}"></script>\n</head>', 1)
        if css not in html:
            html = html.replace('</head>', f'<link rel="stylesheet" href="{css}?v={digest(css)}">\n</head>', 1)
    if html != before:
        path.write_text(html)

# Build all clean entry points from the exact final templates after asset hashes.
import runpy
runpy.run_path(str(ROOT / 'scripts/build-fluenvia-clean-aliases.py'))
runpy.run_path(str(ROOT / 'scripts/build-fluenvia-student-shells.py'))
