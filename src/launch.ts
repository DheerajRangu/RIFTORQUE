import { garage, cars } from './garage'
import './launch.css'

const groups = [
  ['Racing', 'roofRun', 'tunnelMenu', 'mode', 'empireMenu', 'driveMenu', 'mirage', 'last90'],
  ['Pursuits', 'alienMenu','wantedMode', 'bossMenu', 'manhunt', 'chaosMode', 'titanMode'],
  ['Survival', 'huntMenu','outbreakMode', 'mayhemMode', 'trainMode', 'blackoutMode', 'skyjackMode'],
  ['Disasters', 'meteorMenu','deathMenu','rescueMenu', 'volcanoMode', 'tsunamiMode', 'disaster90', 'cascadeMode'],
  ['Underworld', 'raidMenu', 'companyMenu', 'takeMenu', 'heistMenu', 'paradiseMode', 'apocalypseMode'],
]
const shots = import.meta.glob<string>('./cards/*.jpg', {
  eager: true,
  query: '?inline',
  import: 'default',
})
const iconPaths = {
  Home: 'M3 10L12 3L21 10V21H15V14H9V21H3Z',
  Modes: 'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
  Garage: 'M2 19V11L5 5H19L22 11V19H2ZM2 11H22M5 15H8M16 15H19M5 19V22M19 19V22',
  Worlds: 'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M2 12H22M12 2Q3 12 12 22Q21 12 12 2',
  Workshop: 'M14 5A6 6 0 0 0 9 13L3 19L5 21L12 15A6 6 0 0 0 20 8L16 11L13 8L16 4Z',
  Settings:
    'M3 6H8M12 6H21M3 18H12M16 18H21M12 6A2 2 0 1 1 8 6A2 2 0 1 1 12 6M16 18A2 2 0 1 1 12 18A2 2 0 1 1 16 18',
}
function icon(key: keyof typeof iconPaths) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + iconPaths[key] + '"/></svg>'
}
const get = (id: string) => document.getElementById(id)!
export function launchDeck(
  menu: HTMLDialogElement,
  preview: (host: HTMLElement, paint: string) => void,
  paint: () => string,
) {
  const notes = Array.from(menu.querySelectorAll<HTMLElement>(':scope>p'))
  const buttons = Array.from(menu.querySelectorAll<HTMLButtonElement>(':scope>button'))
  const existing = new Map(
    [...buttons, ...notes, get('sponsor'), get('workshop'), get('frameRate'), get('records')].map((b) => [
      b.id,
      b,
    ]),
  )
  menu.classList.add('launch')
  menu.setAttribute('aria-label', 'Riftorque')
  menu.innerHTML = `
 <div class="headrail"><strong><i></i>RIF<em>TORQUE</em></strong><span id="pilotRank"></span><div id="balance"></div><button aria-label="Settings" id="deckPrefs">${icon('Settings')}</button></div>
 <div id="deckHome" class="deckPage">
  <div id="motorBay"><div id="displayRig"></div><span>DRAG TO ROTATE</span><button id="instantOpen" hidden>↶ Instant replay</button></div>
  <div class="driveInfo"><small id="driveKind"></small><h1 id="driverCar"></h1><div id="fleetStat"></div>
  <div id="startHere"></div><button id="browseRides">Choose mode <b>›</b></button></div>
 </div>
 <div class="deckPage" id="deckModes" hidden><div id="genres"></div><div id="linecards"></div></div>
 <div class="deckPage deckScroll" id="deckSettings" hidden><h2>Drive settings</h2><div id="switches"><button id="instantSetting"></button></div><details><summary>Controls &amp; driving tips</summary></details></div>
 <div class="deckPage deckScroll" id="deckWorkshop" hidden><h2>Workshop</h2><div id="partsDesk"></div></div>
 <div class="deckPage deckScroll" id="deckWorlds" hidden><h2>Destinations</h2><div id="routes"></div></div>
 <div class="dock"></div>`
  const mount = (host: string, ...ids: string[]) =>
    ids.forEach((id) => get(host).append(existing.get(id)!))
  mount('startHere', 'resume')
  mount(
    'switches',
    'camera',
    'quality',
    'carBody',
    'actionCam',
    'bloodEffects',
    'assist',
    'climate',
    'time',
    'openStudio',
    'photo',
    'reset',
    'noticeButton',
    'privacy',
  )
  get('deckSettings').append(
    existing.get('frameRate')!,
    existing.get('records')!,
    existing.get('chaosStats')!,
  )
  menu.querySelector('details')!.append(...notes.filter((p) => !p.id))
  mount('partsDesk', 'workshop', 'mods', 'paint', 'sponsor')
  mount('routes', 'worldMenu', 'travel', 'coast')
  const pages = ['Home', 'Modes', 'Garage', 'Worlds', 'Workshop'] as const
  let current = 'Home',
    genre = 0
  const nav = new Map<string, HTMLButtonElement>()
  function show(group: number) {
    genre = group
    const list = get('linecards')
    storage.append(...Array.from(list.children))
    for (const id of groups[group].slice(1)) list.append(existing.get(id)!)
    Array.from(get('genres').children).forEach((b, i) =>
      b.setAttribute('aria-pressed', String(i === group)),
    )
    list.scrollLeft = 0
    list.scrollTop = 0
  }
  for (const [i, [title, ...ids]] of groups.entries()) {
    const b = document.createElement('button')
    b.textContent = title
    b.onclick = () => show(i)
    get('genres').append(b)
    ids.forEach((id, index) => {
      const item = existing.get(id)!
      item.classList.add('modePoster')
      item.dataset.number = String(groups.slice(0,i).reduce((n,g)=>n+g.length-1,0)+index+1).padStart(2, '0')
      item.style.setProperty('--shot', 'url("' + shots['./cards/' + id + '.jpg'] + '")')
    })
  }
  // Keep every original control attached for game state, label and ad updates.
  const storage = document.createElement('div')
  storage.hidden = true
  menu.append(storage)
  for (const b of buttons) if (!menu.contains(b)) storage.append(b)
  function refresh() {
    const car = cars[garage.selected]
    get('balance').textContent = garage.credits.toLocaleString('en-US') + ' CR'
    get('pilotRank').textContent = get('records').textContent?.split('/')[0] || 'Driver'
    get('driverCar').textContent = car.name
    get('driveKind').textContent = car.type
    get('fleetStat').textContent =
      car.power + '   /   ' + garage.owned.length + ' of ' + cars.length + ' cars'
    if (current === 'Home' && menu.open) preview(get('displayRig'), paint())
  }
  function open(name: string) {
    if (name === 'Garage') {
      get('showCars').click()
      return
    }
    current = name
    for (const page of menu.querySelectorAll<HTMLElement>('.deckPage'))
      page.hidden = page.id !== 'deck' + name
    nav.forEach((b, key) => b.setAttribute('aria-pressed', String(name === key)))
    get('deckPrefs').setAttribute('aria-pressed', String(name === 'Settings'))
    if (name === 'Modes') show(genre)
    get('deck' + name).scrollTop = 0
    refresh()
  }
  for (const name of pages) {
    const b = document.createElement('button')
    b.innerHTML = icon(name) + name
    b.onclick = () => open(name)
    menu.querySelector('.dock')!.append(b)
    nav.set(name, b)
  }
  get('deckPrefs').onclick = () => open(current === 'Settings' ? 'Home' : 'Settings')
  get('browseRides').onclick = () => open('Modes')
  const resume = get('resume')
  let initial = true
  resume.addEventListener('click', () => {
    initial = false
  })
  const visible = new MutationObserver(() => {
    if (menu.open) {
      resume.textContent = initial ? 'Play  ›' : 'Resume  ›'
      open(current)
    } else initial = false
  })
  visible.observe(menu, { attributes: true, attributeFilter: ['open'] })
  return {
    refresh,
    home() {
      open('Home')
    },
    back() {
      if (current === 'Home') return false
      open('Home')
      return true
    },
  }
}
