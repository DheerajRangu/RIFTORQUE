import { Quaternion, type Group } from 'three'

const key = 'neon.city.district.trace.1'
const stride = 9
const targets = [19, 47, 72, 87, 119]
type Run = { trace: number[]; splits: number[] }
const increasing = (values: number[], step: number) =>
  Array.isArray(values) && values.every((n, i) =>
    Number.isFinite(n) && (i % step !== 0 || (n >= 0 && (!i || n > values[i - step]))))

export function readRun(best: number): Run | undefined {
  if (!best) return
  try {
    const run: Run = JSON.parse(localStorage.getItem(key) || 'null')
    if (run.splits.length === targets.length && increasing(run.splits, 1) &&
        run.splits[targets.length - 1] === best && run.trace.length >= stride * 2 &&
        run.trace.length <= stride * 1540 && run.trace.length % stride === 0 &&
        increasing(run.trace, stride) && run.trace[0] === 0 &&
        run.trace[run.trace.length - stride] === Math.round(best * 1000)) return run
  } catch {}
}

export function districtGhost(player: Group, pivot: Group, display: {
  show: (position: number[], rotation: Quaternion, flying: boolean) => void
  hide: () => void
}) {
  const q = new Quaternion(), end = new Quaternion()
  const position = [0, 0, 0]
  let previous: Run | undefined, cursor = 0
  const trace: number[] = [], splits: number[] = []
  function sample(time: number, flying: boolean, finish = false) {
    const ms = Math.round(time * 1000)
    const last = trace[trace.length - stride]
    if (ms === last || (!finish && ms - last < 125)) return
    const p = player.position
    q.multiplyQuaternions(player.quaternion, pivot.quaternion)
    trace.push(ms, Math.round(p.x * 100), Math.round(p.y * 100), Math.round(p.z * 100),
      Math.round(q.x * 10000), Math.round(q.y * 10000), Math.round(q.z * 10000),
      Math.round(q.w * 10000), flying ? 1 : 0)
  }
  return {
    begin(best: number) {
      display.hide()
      previous = readRun(best)
      cursor = trace.length = splits.length = 0
      sample(0, false)
    },
    tick(time: number, flying: boolean) {
      sample(time, flying)
      const a = previous?.trace
      if (!a) return
      const ms = time * 1000
      while (cursor + stride < a.length && a[cursor + stride] < ms) cursor += stride
      const j = cursor + stride
      if (j >= a.length) return display.hide()
      const f = (ms - a[cursor]) / (a[j] - a[cursor])
      for (let i = 0; i < 3; i++)
        position[i] = (a[cursor + i + 1] * (1 - f) + a[j + i + 1] * f) / 100
      q.fromArray(a, cursor + 4).normalize().slerp(end.fromArray(a, j + 4).normalize(), f)
      display.show(position, q, !!a[cursor + 8])
    },
    split(time: number) {
      const target = (previous?.splits ?? targets)[splits.length]
      splits.push(time)
      const delta = target - time
      const label = previous ? 'vs ghost' : 'vs pace'
      return (Math.abs(delta) < .05 ? 'Even' :
        Math.abs(delta).toFixed(1) + 's ' + (delta > 0 ? 'ahead' : 'behind')) + ' ' + label
    },
    save(time: number) {
      sample(time, true, true)
      try { localStorage.setItem(key, JSON.stringify({ trace, splits })) } catch {}
    },
    hide: display.hide,
  }
}
