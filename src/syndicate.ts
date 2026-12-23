import {
  drivers,
  businesses,
  buildCost,
  available,
  revenue,
  buyAsset,
  dispatch,
  canFight,
  warPay,
} from './syndicate-rules'
import { garage, earn } from './garage'
import { crews } from './empire-rules'
import { sites } from './takeover-rules'
import { districts } from './metro-map'
import './syndicate.css'
export function syndicate(
  hub: HTMLDialogElement,
  close: () => void,
  race: (i: number) => void,
  visit: (i: number) => void,
  report = '',
) {
  const s = garage.company,
    land = garage.territory
  let tab = report ? 2 : 0,
    selected = s.base
  const afterRace = !!report
  function render() {
    const free = available(s)
    const secured = land.raid < 0 ? land.owned : land.owned & ~(1 << land.raid)
    const depot = sites.map((_, i) => i).filter((i) => secured & (1 << i))
    const base = depot.includes(selected) ? selected : depot[0]
    const move = s.level && s.base !== base
    const cost = move ? 0 : buildCost[s.level]

    function card(
      i: number,
      name: string,
      tag: string,
      desc: string,
      button: string,
      disabled: boolean,
      ink = '#83f5cf',
    ) {
      return `<button data-asset="${i}" style="--ink:${ink}" ${disabled ? 'disabled' : ''}><small>${tag}</small><b>${name}</b><span>${desc}</span><em>${button}</em></button>`
    }
    const cards =
      tab === 0
        ? drivers.map((d, i) => {
            const hired = !!(s.staff & (1 << i))
            return card(
              i,
              d.name,
              hired ? (s.jobs[i] ? 'On assignment' : 'Wingman ready') : 'Recruit',
              d.skill + ' · ' + d.job + ' pays ' + d.pay + ' CR',
              !hired
                ? d.cost
                  ? 'Hire · ' + d.cost + ' CR'
                  : 'Hire free'
                : s.jobs[i]
                  ? Math.ceil(s.jobs[i]) + 's left'
                  : 'Dispatch · ' + d.time + 's',
              !!s.jobs[i] || (!hired && garage.credits < d.cost),
            )
          })
        : tab === 1
          ? businesses.map((b, i) => {
              const owned = !!(s.shops & (1 << i))
              return card(
                i,
                b.name,
                'HQ level ' + (i + 1),
                '+' + b.rate + ' CR every 30s',
                owned ? 'Operating' : s.level <= i ? 'Upgrade HQ' : 'Buy · ' + b.cost + ' CR',
                owned || s.level <= i || garage.credits < b.cost,
                '#ffcb75',
              )
            })
          : crews.map((c, i) =>
              card(
                i,
                c.name,
                (s.wins & (1 << i) ? 'Won · ' : '') + c.drivers.at(-1),
                '6 rivals · ' + (32 + i * 6) + ' m/s',
                !free.length
                  ? 'Need driver'
                  : !canFight(s, i)
                    ? 'Locked'
                    : 'Race · ' + warPay(s, i) + ' CR',
                !canFight(s, i),
                c.color,
              ),
            )
    const district =
      base === undefined ? 'Capture a garage in City Takeover' : districts[sites[base].district].name
    hub.innerHTML = `<header><div><small>${garage.credits} CR · HQ ${s.level}/3 · +${revenue(s)} CR / 30s</small><h2>Criminal Empire</h2></div><button id="exitCompany">${afterRace ? 'Free drive' : 'Back'}</button></header>
 <div class="companyTabs">${['Drivers', 'HQ & businesses', 'Street wars'].map((t, i) => `<button aria-pressed="${i === tab}">${t}</button>`).join('')}</div>
 <p role="status">${report || ['Idle drivers join street wars. Dispatch them for credits during active play.', district, 'Beat all six red-marked rivals through eight gates. Pulse within 39 m.'][tab]}</p>
 ${tab === 1 && base !== undefined ? `<div class="companyTabs">${depot.length > 1 ? '<button id="nextBase">Next site ›</button>' : ''}<button id="buildBase" ${cost === undefined || garage.credits < cost ? 'disabled' : ''}>${move ? 'Relocate HQ free' : cost === undefined ? 'HQ complete' : (s.level ? 'Upgrade' : 'Build') + ' HQ · ' + cost + ' CR'}</button>${base === s.base ? '<button id="visitBase">Visit HQ</button>' : ''}</div>` : ''}
 <div class="contracts ${tab === 2 ? 'wars' : ''}">${cards.join('')}</div>`
    hub.querySelector<HTMLButtonElement>('#exitCompany')!.onclick = close
    hub.querySelectorAll<HTMLButtonElement>('[aria-pressed]').forEach(
      (b, i) =>
        (b.onclick = () => {
          report = ''
          tab = i
          render()
        }),
    )
    function buy(type: 'staff' | 'base' | 'shops', i: number) {
      const paid = buyAsset(s, type, i, garage.credits, secured)
      if (paid >= 0) earn(-paid)
      render()
    }
    const next = hub.querySelector<HTMLButtonElement>('#nextBase')
    if (next)
      next.onclick = () => {
        selected = depot[(depot.indexOf(base) + 1) % depot.length]
        render()
      }
    const baseButton = hub.querySelector<HTMLButtonElement>('#buildBase'),
      visitButton = hub.querySelector<HTMLButtonElement>('#visitBase')
    if (baseButton) baseButton.onclick = () => buy('base', base)
    if (visitButton) visitButton.onclick = () => visit(base)
    hub.querySelectorAll<HTMLButtonElement>('[data-asset]').forEach(
      (b, i) =>
        (b.onclick = () => {
          if (tab === 2) {
            if (canFight(s, i)) race(i)
            return
          }
          if (!tab && s.staff & (1 << i)) {
            if (dispatch(s, i)) earn(0)
            render()
          } else buy(tab ? 'shops' : 'staff', i)
        }),
    )
  }
  render()
  hub.scrollTop = 0
}
