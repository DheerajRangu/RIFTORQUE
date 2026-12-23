import * as T from 'three'
import { point, arc, yaw } from './coast'

// One sample every 5 metres. Each stores elapsed milliseconds and lateral centimetres.
const stride = 5
const key = 'stormline.coast.ghost.1'
type RecordRun = { score: number; points: number[] }
function load(): RecordRun | null {
  try {
    const r = JSON.parse(localStorage.getItem(key) || 'null')
    return r?.points?.length === 1202 && Number.isFinite(r.score) ? r : null
  } catch {
    return null
  }
}
export function ghost(source: T.Group, scene: T.Scene) {
  let previous = load(),
    samples: number[] = [0, 0],
    cursor = 0,
    lastS = 0,
    lastX = 0,
    lastTime = 0
  const racer = source.clone()
  const tint = new T.MeshBasicMaterial({
    color: '#67fbff',
    transparent: true,
    opacity: 0.17,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const wings: T.Object3D[] = []
  racer.traverse((o) => {
    if (o.name === 'wing') wings.push(o)
    if (o instanceof T.Mesh) o.material = tint
    if (o instanceof T.Sprite) o.visible = false
  })
  racer.visible = false
  scene.add(racer)
  return {
    best: () => previous?.score ?? Infinity,
    reset() {
      samples = [0, 0]
      cursor = lastS = lastX = lastTime = 0
      racer.visible = false
    },
    sample(s: number, x: number, time: number) {
      const next = (samples.length / 2) * stride
      if (s >= next && next <= 3000) {
        const fraction = (next - lastS) / (s - lastS)
        samples.push(
          Math.round((lastTime + (time - lastTime) * fraction) * 1000),
          Math.round((lastX + (x - lastX) * fraction) * 100),
        )
      }
      lastTime = time
      lastS = s
      lastX = x
    },
    save(score: number) {
      if (previous && score >= previous.score) return
      previous = { score, points: samples }
      try {
        localStorage.setItem(key, JSON.stringify(previous))
      } catch {}
    },
    draw(t: number, s: number, x: number) {
      racer.visible = false
      if (!previous || !t) return
      const p = previous.points,
        ms = t * 1000
      while (cursor + 2 < p.length && p[cursor + 2] < ms) cursor += 2
      if (cursor + 2 >= p.length) return
      const a = (ms - p[cursor]) / (p[cursor + 2] - p[cursor])
      const d = (cursor / 2 + a) * stride,
        lane = (p[cursor + 1] * (1 - a) + p[cursor + 3] * a) / 100
      if (d < s - 1 || d > s + 155 || Math.hypot(s - d, x - lane) < 2.8) return
      racer.visible = true
      wings.forEach((w) => {
        w.visible = arc(d) > 0
        w.scale.x = Math.min(1, arc(d) * 0.59)
      })
      racer.position.copy(point(d, lane, arc(d)))
      racer.rotation.set((arc(d + 1) - arc(d - 1)) * 0.29, yaw(d), 0, 'YXZ')
    },
  }
}
