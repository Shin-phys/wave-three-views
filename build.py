#!/usr/bin/env python3
"""src/ のファイルをまとめて、配布用のページを作ります（波の3つの見方）。

    python3 build.py

必要なもの: Python 3.6 以上だけ（追加インストールは不要）。
作るページ（WAVE-N-13）:
  index.html        探究版。src/app.html ＋ src/style.css ＋ src/js/ の全ファイル
  learn/index.html  学ぶ版。src/learn/app.html ＋ src/style.css ＋ src/learn/learn.css
                    ＋ 共通の部品（SHARED）＋ src/learn/js/ の全ファイル
やっていること:
  app.html の <link rel="stylesheet" href="style.css"> を CSS の中身に置き換え、
  <!-- build: … --> 〜 <!-- /build --> を、JS を連結した1つの <script> に置き換える。
  JS はファイル名の順（00-, 10-, …）に連結される。
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC  = ROOT / 'src'

# 学ぶ版でも使う共通の部品（探究版は src/js/ をすべて使う）
SHARED = ['00-core.js', '20-view.js', '30-yt.js', '45-study.js']

def targets():
    explore_js = sorted((SRC / 'js').glob('*.js'))
    learn_js = [SRC / 'js' / n for n in SHARED] + sorted((SRC / 'learn' / 'js').glob('*.js'))
    return [
        dict(name='探究版', out=ROOT / 'index.html', html=SRC / 'app.html',
             css=[SRC / 'style.css'], js=explore_js),
        dict(name='学ぶ版', out=ROOT / 'learn' / 'index.html', html=SRC / 'learn' / 'app.html',
             css=[SRC / 'style.css', SRC / 'learn' / 'learn.css'], js=learn_js),
    ]

def build(t):
    html = t['html'].read_text(encoding='utf-8')
    css = '\n'.join(f.read_text(encoding='utf-8') for f in t['css'])
    for f in t['js']:
        if not f.exists():
            sys.exit('%s がありません' % f)
    js = '\n'.join('/* ========== %s ========== */\n%s' % (f.name, f.read_text(encoding='utf-8')) for f in t['js'])

    link = '<link rel="stylesheet" href="style.css">'
    if link not in html:
        sys.exit('%s に %s が見つかりません' % (t['html'].name, link))
    html = html.replace(link, '<style>\n%s\n</style>' % css, 1)

    pat = re.compile(r'<!-- build:.*?-->.*?<!-- /build -->', re.S)
    if not pat.search(html):
        sys.exit('%s に build マーカーが見つかりません' % t['html'].name)
    html = pat.sub(lambda m: '<script>\n%s\n</script>' % js, html, count=1)

    # 外部ファイルへの参照が残っていないか確認（ページどうしのリンク「…/」は除く）
    leftover = re.findall(r'(?:src|href)="(?!#|data:|https?:|mailto:)([^"]+)"', html)
    leftover = [x for x in leftover if not x.endswith('/')]
    if leftover:
        sys.exit('外部ファイルへの参照が残っています: %s' % ', '.join(leftover))

    t['out'].parent.mkdir(parents=True, exist_ok=True)
    t['out'].write_text(html, encoding='utf-8')
    print('できました: %-17s %s  (%.1f KB, js %d ファイル)' % (
        t['out'].relative_to(ROOT), t['name'], len(html.encode('utf-8'))/1024, len(t['js'])))

def main():
    for t in targets():
        if t['html'].exists():
            build(t)

if __name__ == '__main__':
    main()
