from pathlib import Path
import base64
root=Path('City-Update/Phase26')
html="""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>RIFTORQUE • Kasumi Central</title>
<style>
body{margin:3vw;background:#0d1017;color:#edf0f4;font:16px system-ui}
main{max-width:1900px;margin:auto}b,figcaption{color:#ffc365;font-weight:650}h1{font-size:clamp(24px,4vw,74px);margin:.2em 0}section{padding:1.5em 0;border-top:1px solid #424452}article{display:grid;grid-template-columns:1fr 1fr;gap:14px}figure{margin:0}img{display:block;width:100%;margin-top:.65em}h2{margin:0 0 .7em}p{color:#b8c5d3;max-width:78ch;line-height:1.5}nav{padding-bottom:2em;display:flex;gap:1em;flex-wrap:wrap}a{color:#a0dfeb}button{background:#ffc365;color:#18171d;border:none;border-radius:6px;font:inherit;padding:.5em 1em;cursor:pointer}.large article{grid-template-columns:1fr}@media(max-width:820px){article{grid-template-columns:1fr}}
</style><main><b>R-REX SOLUTIONS &nbsp; / &nbsp; RIFTORQUE</b><h1>Kasumi Central</h1>
<p>Chrome gameplay captures · 1280 × 720 · 23:00 · heavy rain<br>Each pair shares a camera position and lens. Traffic, pedestrians and rain move independently.</p>
<nav><button onclick="document.body.classList.toggle('large')">Toggle full width</button>"""
pairs=[
('car','RT-017','The replacement has a lower roofline, separate brake components and narrower rear lamps. Paint highlights remain grainy and the rear fascia needs more definition.'),
('walker','Commuters','The closest man now uses a skinned mesh. The same face repeats in the crowd and the umbrella grip can drift.'),
('tree','Cherry trees','The pruned branch silhouette clears the restaurant. Blossom clusters still reveal flat cards.'),
('tower','Station towers','The lower towers have deeper setbacks, and the bookshop has recessed window units. The upper skyline still repeats.'),
('dining','Lantern Hall','The second view reveals the table settings. The restaurant still has simplified furniture and flat back lighting.'),
('crossing','Grand Crossing','The car and some pedestrians have changed. The background still lacks the reference’s interior depth and crowd density.'),
('street','Station approach','The street retains its existing layout. It needs more variety in distant windows, signage and vegetation.'),
('road','Wet asphalt','Reduced distortion keeps reflections more legible. Bright road markings and distant reflections can still shimmer.')]
def shot(file,title):
 data=base64.b64encode((root/(file+'.jpg')).read_bytes()).decode()
 return f'<figure><figcaption>{title}</figcaption><img alt="{title}" src="data:image/jpeg;base64,{data}"></figure>'
for k,title,note in pairs:html+=f'<a href="#{k}">{title}</a>'
html+='</nav>'
for k,title,note in pairs:
 html+=f'<section id="{k}"><h2>{title}</h2><article>'+shot('before-'+k,'Phase 2.5 · Before')+shot('after-'+k,'Phase 2.6 · After')+'</article><p>'+note+'</p></section>'
html+=shot('after-inside','Additional Phase 2.6 view · Inside Lantern Hall')+'</main></html>'
(root/'Compare.html').write_text(html)

