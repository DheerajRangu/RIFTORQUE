import { garage, earn, cars } from './garage'
import { gear, legends, legendPay, unlocked, purchase } from './arsenal-rules'
import { crews } from './empire-rules'
import { levels } from './boss-rules'
import './arsenal.css'
export function arsenal(hub: HTMLDialogElement, back: () => void, race: (crew: number) => void, tab = 0) {
  const s = garage.arsenal
  function draw() {
    const cards =
      tab === 0
        ? gear.map((g, i) => {
            const cost = g.cost[s.ranks[i]]
            return `<button data-buy="${i}" style="--ink:#7de7d3" ${(!cost ? i !== 1 : garage.credits < cost) ? 'disabled' : ''}><small>${i ? 'Prototype' : 'Armour'} · ${s.ranks[i]}/${g.cost.length}</small><b>${g.name}</b><span>${g.text}</span><em>${!cost ? (i === 1 ? (s.rail ? 'Unequip' : 'Equip') : 'Installed') : garage.credits < cost ? 'Need ' + (cost - garage.credits) + ' more CR' : 'Buy · ' + cost + ' CR'}</em></button>`
          })
        : legends.map((j, i) => {
            const c = crews[i],
              ok = unlocked(s, i)
            return `<button data-legend="${i}" style="--ink:${c.color}" ${ok ? '' : 'disabled'}><small>${c.drivers.at(-1)} · ${levels[j.level].limit}s</small><b>${c.name}</b><span>${j.trait}</span><span>${s.times[i] ? 'Best ' + s.times[i].toFixed(1) + 's' : 'Unlock ' + j.kit}</span><em>${ok ? 'Race · ' + legendPay(i, !s.times[i], 0) + ' CR' : 'Beat ' + crews[i - 1].name}</em></button>`
          })
    hub.innerHTML = `<header><div><small>UNDERGROUND / ${garage.credits} CR</small><h2>Black Market</h2></div><button id="backBoss">Back</button></header>
 <nav class="gearTabs"><button aria-pressed="${!tab}">Equipment</button><button aria-pressed="${!!tab}">Legendary crews</button></nav>
 <div class="contracts gearCards">${cards.join('')}</div>
 <footer>${tab ? 'Win in order to unlock body kits. Free entry.' : 'Permanent upgrades for all Boss Pursuits. Earn credits by winning races.'}</footer>
 <div class="styles"><span>${cars[garage.selected].name} kit</span>${['Stock', ...legends.map((l) => l.kit)].map((name, i) => `<button data-style="${i - 1}" aria-pressed="${s.style === i - 1}" ${i && !s.times[i - 1] ? 'disabled' : ''}>${name}</button>`).join('')}</div>`
    hub.querySelector<HTMLButtonElement>('#backBoss')!.onclick = back
    hub.querySelectorAll<HTMLButtonElement>('.gearTabs button').forEach(
      (b, i) =>
        (b.onclick = () => {
          tab = i
          draw()
        }),
    )
    hub.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach(
      (b, i) =>
        (b.onclick = () => {
          if (i === 1 && s.ranks[1]) {
            s.rail = !s.rail
            earn(0)
            draw()
            return
          }
          const price = purchase(s, i, garage.credits)
          if (price) earn(-price)
          draw()
        }),
    )
    hub.querySelectorAll<HTMLButtonElement>('[data-legend]').forEach(
      (b, i) =>
        (b.onclick = () => {
          if (unlocked(s, i)) race(i)
        }),
    )
    hub.querySelectorAll<HTMLButtonElement>('[data-style]').forEach(
      (b, i) =>
        (b.onclick = () => {
          if (i && !s.times[i - 1]) return
          s.style = i - 1
          earn(0)
          draw()
        }),
    )
  }
  draw()
  hub.scrollTop = 0
}
