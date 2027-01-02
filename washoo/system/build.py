# Joins the parts into one page that opens anywhere: python3 build.py
import base64,pathlib,re
h=pathlib.Path(__file__).parent; r=lambda f:(h/f).read_text()
logo=re.search(r'fill="currentColor" d="(M35\.2 [^"]+)"',(h/'../two-hours/index.html').read_text()).group(1)
p=r('ui.html').replace('@LOGO@',logo).replace('@FONT@',base64.b64encode((h/'readex.woff2').read_bytes()).decode())
for k,f in dict(CORE='core.js',CATALOG='catalog.js',MAP='map.js',SIM='sim.js',APP='ui.js').items(): p=p.replace(f'@{k}@',r(f))
(h/'index.html').write_text(p); print(len(p))
