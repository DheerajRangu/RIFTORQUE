// Run after test-realms.cjs --offline to embed the same captures used in testing.
import { readFileSync, writeFileSync } from 'node:fs'
import { realms, regions } from '../src/realms.ts'

import { discoveries, bounty } from '../src/discoveries.ts'
const destinations = [
  {
    name: 'Neon City',
    cost: 0,
    ink: '#9ce8d1',
    weather: 'Harbour',
    note: 'Tap the minimap for eight city districts. Park in the alley garage, deliver freight, climb the ridge and land on Skyport 03 for 400 CR in total.',
    titles: ['First light', 'Power cut'],
  },
  {
    name: 'Ember Basin',
    cost: 450,
    ink: '#ffac62',
    weather: 'Red desert',
    note: 'Choose Free drive for one 3.49 km loop through Sandstorm, Canyon Valley and Rockfall Pass. Tap the minimap to track your three landmarks or hide the route.',
    titles: ['Redline', 'Chain reactor'],
  },
  {
    name: 'Aurora Pass',
    cost: 850,
    ink: '#91cfff',
    weather: 'Snow',
    note: 'Leave the switchbacks and head for the ring of lights on the frozen lake.',
    titles: ['Polar drift', 'Last signal'],
  },
  ...realms,
]
const views=['Starting grid','Canyon Valley','Sandstorm','Rockfall Pass','Loop map'].map((name,i)=>{
 const data=i?'data:image/jpeg;base64,'+readFileSync(i===4?'Ember-Basin-Loop.jpg':'Ember-'+name.replace(' ','-')+'.jpg').toString('base64'):''
 return '<button class="view" aria-pressed="'+(i===0)+'" data-photo="'+data+'">'+name+'</button>'
}).join('')
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Neon City • World guide</title>
<style>
*{box-sizing:border-box}body{color:#f9f6ec;background:#08151b;font:16px/1.4 system-ui,sans-serif;margin:auto;max-width:1220px;padding:4vw 3vw}h1,h2,p{margin:0}header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}h1{font-size:clamp(36px,5vw,68px);font-style:italic;letter-spacing:-.055em;line-height:1.15}
a,button{border:0;padding:10px 17px;border-radius:6px;font:600 14px system-ui;cursor:pointer;color:inherit;background:#243a43;text-decoration:none}a,button[aria-pressed=true]{background:#a2f6da;color:#122629}nav{display:flex;gap:6px;flex-wrap:wrap;margin:24px 0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(335px,100%),1fr));gap:18px}article{border:1px solid #34525d;background:#10252d;border-radius:12px;overflow:hidden}article div{padding:13px 17px 20px}h2{font-size:23px;display:flex;align-items:center;justify-content:space-between;gap:8px;letter-spacing:-.03em}h2 b{font-size:14px;letter-spacing:0;color:var(--tone)}img{width:100%;aspect-ratio:854 / 393;display:block}small{color:#ffd27e;letter-spacing:.11em;text-transform:uppercase;font-weight:700}p{color:#c1d1d6;font-size:14px;margin-top:8px}footer{color:#aac5c9;margin-top:24px;font-size:13px}
.view{font-size:12px;padding:8px 7px;margin:6px 4px 0 0}.view[aria-pressed=true]{background:#ffbf82}</style></head><body><header><div><small>Neon City &nbsp; / &nbsp; 1.9.0</small><h1>15 worlds</h1></div><a href="./NEON-VELOCITY.html">Play Neon City ↗</a></header>
<p><a href="./City-Update/compare.html">Before and after ↗</a> <a href="./City-Update/worlds.html">Drive all 14 in Neon City ↗</a> <a href="./City-Update/index.html">Explore eight Neon City districts ↗</a> <a href="./City-Update/index.html#inside">Walkable venues ↗</a></p>
<p>Open World Tour, choose a region and tap a destination. Each destination has two races and a Free Drive challenge. Follow pink markers to earn ${bounty} CR on your first clear.</p>
<p><strong>Vault Run</strong> begins in any unlocked world outside Neon City. Pulse within 37 m of the courier or freight train. Drive through blue, then bank your cargo on the road or fly through the pink ring at 42 m for a five-star pursuit and a shot at double credits.</p>
<nav aria-label="Filter destinations">${['All', 'Free', ...regions].map((r, i) => '<button aria-pressed="' + (i === 0) + '">' + r + '</button>').join('')}</nav>
<main>${destinations
  .map((m, i) => {
    const region = regions[Math.floor(i / 3)]
    const jpg = readFileSync('/tmp/realm-' + i + '.jpg').toString('base64')
    return `<article data-region="${region}" data-cost="${m.cost}" style="--tone:${m.ink}"><img alt="In-game view of ${m.name}" src="data:image/jpeg;base64,${jpg}"><div><small>${region} / ${m.weather}</small><h2>${m.name}<b>${m.cost ? m.cost + ' CR' : 'Free'}</b></h2><p>${m.note}</p>${i===1?views:''}<p><strong style="color:var(--tone)">${discoveries[i][0]}</strong> · ${discoveries[i][1]}</p><p>${m.titles.join(' &nbsp; / &nbsp; ')}</p></div></article>`
  })
  .join('')}</main>
<footer>Captured in the game with a test save. The three extra Ember Basin views and loop map are from an earlier build. The credit balance shown is for testing. The twelve worlds outside Origins also have three gold sky rings each.</footer>
<script>
const views=document.querySelectorAll('.view')
const photo=views[0].closest('article').querySelector('img')
views[0].dataset.photo=photo.src
for(const b of views)b.onclick=()=>{
 photo.src=b.dataset.photo
 photo.alt='Ember Basin · '+b.textContent
 for(const other of views)other.setAttribute('aria-pressed',String(other===b))
}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>{
 const label=b.textContent
 for(const item of document.querySelectorAll('article'))item.hidden=!(label==='All'||label===item.dataset.region||label==='Free'&&item.dataset.cost==='0')
 for(const other of document.querySelectorAll('nav button'))other.setAttribute('aria-pressed',String(other===b))
}
</script></body></html>`
writeFileSync('WORLD-GUIDE.html', html)
