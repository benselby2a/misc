"""Puts the box cover on top of the map page: one file, click the lid to open it.
Run after render.py (-> index.html, the map) and render_cover.py (-> cover.html)."""
import re
H=__file__.rsplit('/',1)[0]
cover=open(H+'/cover.html').read()
svg=re.search(r'<svg.*?</svg>',cover,re.S).group(0)
for i in set(re.findall(r'id="([^"]+)"',svg)):
    svg=svg.replace(f'id="{i}"',f'id="lid-{i}"').replace(f'url(#{i})',f'url(#lid-{i})')
svg=svg.replace('<svg ','<svg role="img" aria-label="Box lid: Beaconsfield Speedway, a 4.7K from Wattleton Road. Click to open." ',1)
page=open(H+'/index.html').read()
css='''<style>
#lid{position:fixed;inset:0;z-index:10;background:#2b2118;display:grid;place-items:center;cursor:pointer;transition:transform .8s cubic-bezier(.7,0,.3,1),opacity .6s;border:0;padding:0;width:100%}
#lid svg{width:min(96vw,calc(92vh*1.5));height:auto;box-shadow:0 20px 60px #000a;display:block}
#lid .hint{position:absolute;bottom:2.2vh;left:0;right:0;text-align:center;color:#ffd400;font:900 clamp(12px,1.6vh,16px) "Arial Black",Arial,sans-serif;letter-spacing:.2em;animation:p 1.6s infinite}
@keyframes p{50%{opacity:.35}}
body.open #lid{transform:translateY(-105%);opacity:0;pointer-events:none}
#box{position:fixed;left:12px;bottom:12px;z-index:5;background:#ffd400;color:#111;border:3px solid #111;border-radius:6px;font:900 12px "Arial Black",Arial,sans-serif;padding:8px 12px;cursor:pointer;letter-spacing:.08em;box-shadow:0 3px 8px #0008}
</style>'''
html=('<button id="lid" type="button" aria-label="Open the map">'+svg+'<div class="hint">CLICK THE LID TO OPEN</div></button>'
 '<button id="box" type="button">▲ BOX LID</button>')
js='''<script>
(function(){var b=document.body;function open(o){b.classList.toggle("open",o);try{history.replaceState(null,"",o?"#map":location.pathname)}catch(e){}}
document.getElementById("lid").onclick=function(){open(true)};
document.getElementById("box").onclick=function(){open(false)};
addEventListener("keydown",function(e){if(e.key==="Escape")open(false);else if(e.key==="Enter"&&!b.classList.contains("open"))open(true)});
if(location.hash==="#map")b.classList.add("open");})();
</script>'''
page=page.replace('</style></head>',css.replace('<style>','').replace('</style>','')+'</style></head>',1)
page=page.replace('<body>','<body>'+html,1).replace('</body>',js+'</body>',1)
page=page.replace('Styled like a retro rally-set box lid.','Opens with a retro rally-set box lid you click to lift off.')
open(H+'/index.html','w').write(page)
