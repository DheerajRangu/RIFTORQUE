import { weather, quick, preset, selectWeather, skies, compatible } from './forecast'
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
  const refresh = () => {
    summary.textContent =
      'Weather · ' + (draft.id === 7 && draft.hour === 0 ? 'NEON MIDNIGHT' : skies[draft.id])
    sample.style.backgroundColor =
      draft.hour < 6 || draft.hour > 20 ? '#142638' : draft.hour > 16 ? '#af5c36' : '#56829c'
    sample.style.setProperty('--rain', String(compatible(map) ? draft.rain : 0))
    sample.textContent = compatible(map)
      ? String(Math.floor(draft.hour)).padStart(2, '0') +
        ' h   /   ' +
        Math.round(draft.rain * 100) +
        '% precipitation'
      : 'Local atmosphere · no rain'
    row[0]
      .querySelectorAll('button')
      .forEach((b, i) => b.setAttribute('aria-pressed', String(i === draft.id)))
    tuning
      .querySelectorAll<HTMLInputElement | HTMLSelectElement>('[name]')
      .forEach((b) => (b.value = String(+draft[b.name as keyof typeof draft])))
  }
  const choose = (id: number, h: number) => {
    draft = {
      ...preset(id, h),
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
        j ? choose([6, 7, 5, 4, 9, 11, 8, 7][i], [0, 22, 18.5, 7, 6, 16, 21, 0][i]) : choose(i, draft.hour)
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
    if (panel.open) panel.scrollIntoView({ block: 'nearest' })
    else {
      draft = { ...weather }
      refresh()
    }
  }
  hub.querySelector('#travelWorld')!.closest('section')!.before(panel)
  refresh()
}
