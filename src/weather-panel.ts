import { clockNames, deviceHour, weather, quick, preset, selectWeather, skies, compatible } from './forecast'
export function weatherPanel(hub: HTMLElement, map: number) {
  const panel = document.createElement('details')
  panel.className = 'weather-panel'
  let draft = { ...weather }
  const fields = [
    'hour',
    'rain',
    'wet',
    'wind',
    'fog',
    'cloud',
    'thunder',
    'speed',
    'reflection',
    'volume',
  ] as const
  panel.innerHTML =
    '<summary></summary><div class="skySample"></div><section></section><section></section><details><summary>Advanced</summary><div class="tuning"></div></details><div class="decision"><button>Reset</button><button>Cancel</button><button>Save</button></div>'
  const summary = panel.querySelector('summary')!
  const sample = panel.querySelector<HTMLElement>('.skySample')!
  const row = panel.querySelectorAll('section')
  const tuning = panel.querySelector('.tuning')!
  const clock=document.createElement('select')
  clockNames.forEach((name,i)=>clock.add(new Option(name,String(i))))
  clock.name='clock'
  const clockLabel=document.createElement('label')
  clockLabel.className='cityClock'
  clockLabel.append('Free drive clock',clock)
  row[0].before(clockLabel)
  clock.onchange=()=>{draft.clock=+clock.value;refresh()}
  const refresh = () => {
    clock.value=String(draft.clock)
    const hour=draft.clock===1?deviceHour():draft.hour
    const minutes=Math.floor(hour*60)
    const time=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
    summary.textContent =
      'Weather · ' + (draft.id === 7 && draft.hour === 0 ? 'NEON MIDNIGHT' : skies[draft.id])
    sample.style.backgroundColor =
      hour < 6 || hour > 20 ? '#142638' : hour > 16 ? '#af5c36' : '#56829c'
    sample.style.setProperty('--rain', String(compatible(map) ? draft.rain : 0))
    sample.textContent = compatible(map)
      ? time+' · '+(draft.id===12?'Changing weather':Math.round(draft.rain*100)+'% precipitation')
      : 'Local atmosphere · no rain'
    if (!map && draft.id === 8)
      sample.textContent = 'Tornado + flash flood · ' + ['Visual only','Balanced','Realistic'][draft.physics]
    row[0]
      .querySelectorAll('button')
      .forEach((b, i) => b.setAttribute('aria-pressed', String(i === draft.id)))
    tuning
      .querySelectorAll<HTMLInputElement | HTMLSelectElement>('[name]')
      .forEach((b) => (b.value = String(+draft[b.name as keyof typeof draft])))
  }
  const choose = (id: number, h: number, timed=false) => {
    draft = {
      ...preset(id, h),
      clock: timed && draft.clock===1?0:draft.clock,
      physics: draft.physics,
      volume: draft.volume,
      glass: draft.glass,
      flash: draft.flash,
      wiper: draft.wiper,
    }
    refresh()
  }
  for (const [j, names] of [skies, quick].entries())
    names.forEach((name, i) => {
      const b = document.createElement('button')
      b.textContent = name
      b.onclick = () =>
        j ? choose([6, 7, 5, 4, 9, 11, 8, 7, 0, 11][i], [0, 22, 18.5, 7, 6, 16, 21, 0, 18.3, 18.5][i],true) : choose(i, draft.hour)
      row[j].append(b)
    })
  fields.forEach((key, i) => {
    const label = document.createElement('label')
    label.textContent = [
      'Time',
      'Intensity',
      'Wetness',
      'Wind',
      'Fog',
      'Cloud',
      'Thunder',
      'Transition',
      'Reflections',
      'Weather audio',
    ][i]
    const r = document.createElement('input')
    r.type = 'range'
    r.name = key
    r.min = key === 'speed' ? '.1' : '0'
    r.max = key === 'speed' ? '3' : key === 'hour' ? '23.5' : '1'
    r.step = key === 'hour' ? '.5' : '.01'
    r.oninput = () => {
      if(key==="hour" && draft.clock===1)draft.clock=0
      draft[key] = +r.value
      if (draft.id === 12 && ['rain', 'wind', 'fog', 'cloud', 'thunder'].includes(key)) draft.id = 5
      refresh()
    }
    label.append(r)
    tuning.append(label)
  })
  for (const [k, title, options] of [
    ['physics', 'Handling', ['Visual only', 'Balanced', 'Realistic']],
    ['wiper', 'Wipers', ['Off', 'Intermittent', 'Low', 'Medium', 'High', 'Auto']],
    ['glass', 'Windshield', ['Off', 'On']],
    ['flash', 'Lightning', ['Off', 'Reduced', 'Full']],
  ] as const) {
    const l = document.createElement('label')
    l.textContent = title
    const s = document.createElement('select')
    s.name = k
    options.forEach((n, i) => s.add(new Option(n, String(i))))
    s.onchange = () => {
      if (k === 'glass') draft.glass = !!+s.value
      else draft[k] = +s.value
      refresh()
    }
    l.append(s)
    tuning.append(l)
  }
  const [reset, cancel, save] = panel.querySelectorAll<HTMLButtonElement>('.decision button')
  reset.onclick = () => {
    draft = preset(12)
    refresh()
  }
  cancel.onclick = () => {
    draft = { ...weather }
    refresh()
    panel.open = false
  }
  save.onclick = () => {
    selectWeather(draft)
    window.dispatchEvent(new Event('weatherChange'))
    panel.open = false
  }
  panel.ontoggle = () => {
    if (panel.open) {
      refresh()
      panel.scrollIntoView({ block: 'nearest' })
    }
    else {
      draft = { ...weather }
      refresh()
    }
  }
  hub.querySelector('#travelWorld')!.closest('section')!.before(panel)
  refresh()
}
