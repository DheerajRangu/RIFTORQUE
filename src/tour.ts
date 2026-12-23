import { challenges, medal, progress, rating, recordLabel, tour } from './career'
import { el, event, modes, records, report } from './events'
import { track, state } from './drive'
import { garage } from './garage'

export const board = el('tour') as HTMLDialogElement
export const result = el('finish') as HTMLDialogElement
let choice = 7
export const selected = () => choice
export function next() {
  const start = tour.indexOf(event.mode)
  const order = tour.slice(start + 1).concat(tour.slice(0, start + 1))
  return order.find((i) => !records[i]) ?? order[0]
}
const buttons = tour.map((id, n) => {
  const b = document.createElement('button')
  b.onclick = () => select(id)
  b.dataset.event = String(id)
  b.innerHTML =
    '<small>0' +
    (n + 1) +
    ' &nbsp; / &nbsp; ' +
    challenges[id].type +
    '</small><b>' +
    modes[id] +
    '</b><span></span>'
  el('tourGrid').append(b)
  return b
})
function select(id: number) {
  choice = id
  const info = challenges[id]
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.event === String(id))))
  el('briefName').textContent = info.name + '   /   Gold ' + recordLabel(id, info.gold)
  el('briefText').textContent = info.description
  el('launch').textContent = event.active ? 'Restart here' : 'Start run'
}
export function showBoard() {
  const { wins, stars, rank } = progress(records)
  el('rank').textContent = rank + '   /   ' + wins + ' of 9 cleared   /   ' + stars + ' of 27 stars'
  el('tourPrize').textContent =
    wins === 9
      ? 'Champion gold unlocked   /   Select Paint in the pit stop'
      : 'Win all nine events to unlock Champion gold and 1,500 CR.'
  buttons.forEach((b, i) => {
    const id = tour[i],
      score = records[id],
      level = rating(id, score)
    b.querySelector('span')!.textContent = level
      ? '★'.repeat(level) + '  ' + recordLabel(id, score)
      : 'Unplayed'
    b.classList.toggle('done', !!level)
  })
  select(event.mode)
  board.showModal()
  board.scrollTop = 0
}
export function showResult() {
  const id = event.mode
  const { wins, rank } = progress(records)
  const grade = rating(id, report.score)
  el('resultMode').textContent =
    modes[id] +
    '   /   ' +
    (report.won ? medal[grade] + (report.best ? '   •   Personal best' : '') : 'Run ended')
  el('resultTitle').textContent = report.headline
  el('resultInfo').textContent =
    (report.won ? '★'.repeat(grade) + '   +' + report.reward + ' CR     ' : '') +
    (100 - Math.round(state.damage)) +
    '% hull    /    ' +
    garage.credits +
    ' CR'
  el('resultText').textContent = report.unlock
    ? 'Tour complete! Champion gold is now available in Paint.'
    : report.won
      ? rank + '   •   ' + wins + '/9 cleared   •   Next up, ' + modes[next()]
      : challenges[id].description
  el('watch').hidden = id !== 7 || !track.hit
  el('nextRun').hidden = !report.won
  result.classList.toggle('won', report.won)
  result.showModal()
}
