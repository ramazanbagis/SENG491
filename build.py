from pathlib import Path
root=Path(__file__).resolve().parent
src=root/'src'
html=(src/'index.html').read_text()
for key,name in [('STYLE','style.css'),('ENGINE','engine.js'),('ARCHIVE','archive.js'),('UI','ui.js')]:
    html=html.replace('/*'+key+'*/',(src/name).read_text())
(root/'Vibra08_MVP.html').write_text(html)
