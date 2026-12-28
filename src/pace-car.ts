import * as T from 'three'
import { districtGhost } from './district-ghost'
import { car } from './car'
import { batch } from './vehicle'
import { garage } from './garage'
import { pivot } from './stunts'
import { rush } from './overdrive'

// The ghost has no rigid body. Merge its opaque parts into a single draw.
export function paceCar(scene: T.Scene, player: T.Group) {
  const model = car('#ffffff').root
  const shell = new T.Group(),
    racer = new T.Group()
  const tint = new T.MeshBasicMaterial({ color: '#57fff4', depthWrite: false })
  model.updateMatrixWorld()
  model.traverse((part) => {
    if (!(part instanceof T.Mesh) || part.material.transparent) return
    const mesh = new T.Mesh(part.geometry, tint)
    mesh.applyMatrix4(part.matrixWorld)
    shell.add(mesh)
  })
  batch(shell)
  tint.transparent = true
  tint.blending = T.AdditiveBlending
  shell.position.y = -0.68
  racer.add(shell)
  const fins = new T.Mesh(new T.BoxGeometry(7.1, 0.12, 0.9), tint)
  fins.position.z = 0.7
  racer.add(fins)
  racer.visible = false
  scene.add(racer)

  // Share the merged geometry with District Rush, but keep visibility and
  // opacity independent of Overdrive's per-frame hide calls.
  const echo = racer.clone()
  const cyan = tint.clone()
  echo.traverse(part => { if (part instanceof T.Mesh) part.material = cyan })
  echo.name = 'District Rush ghost'
  scene.add(echo)
  const district = districtGhost(player, pivot, {
    show([x, y, z], rotation, flying) {
      const p = player.position
      const gap = Math.hypot(x - p.x, y - p.y, z - p.z)
      echo.visible = gap > 3 && gap < 200
      if (!echo.visible) return
      echo.children[1].visible = flying
      cyan.opacity = .25 * Math.min(1, (gap - 3) / 4, (200 - gap) / 35)
      echo.position.set(x, y + .68, z)
      echo.quaternion.copy(rotation)
    },
    hide() { echo.visible = false },
  })

  // Quantize positions to centimetres and quaternions to four decimal places.
  // A separate record avoids rewriting the trace on every skill credit.
  const key = () => 'neon.city.overdrive.trace.1.' + rush.route
  const stride = 8
  const trace: number[] = []
  let best: number[] = [],
    cursor = 0,
    next = 0
  const q = new T.Quaternion()
  function reset() {
    racer.visible = false
    fins.visible = rush.route === 2
    trace.length = cursor = next = 0
    best = []
    try {
      const data = JSON.parse(localStorage.getItem(key()) || 'null')
      if (
        data?.score === garage.highs[rush.route] &&
        Array.isArray(data.trace) &&
        data.trace.length <= 500 * stride &&
        data.trace.length % stride === 0 &&
        data.trace.every(Number.isFinite)
      )
        best = data.trace
    } catch {}
  }
  function sample() {
    if (rush.elapsed < next) return
    next += 0.125
    const p = player.position
    q.multiplyQuaternions(player.quaternion, pivot.quaternion)
    trace.push(
      Math.round(rush.elapsed * 1000),
      Math.round(p.x * 100),
      Math.round(p.y * 100),
      Math.round(p.z * 100),
      Math.round(q.x * 10000),
      Math.round(q.y * 10000),
      Math.round(q.z * 10000),
      Math.round(q.w * 10000),
    )
  }
  function draw() {
    racer.visible = false
    const ms = rush.elapsed * 1000
    while (cursor + stride < best.length && best[cursor + stride] < ms) cursor += stride
    if (cursor + stride >= best.length || ms < best[cursor]) return ''
    const j = cursor + stride
    const f = (ms - best[cursor]) / (best[j] - best[cursor])
    const lerp = (k: number) => T.MathUtils.lerp(best[cursor + k], best[j + k], f) * 0.01
    racer.position.set(lerp(1), lerp(2) + 0.68, lerp(3))
    const gap = player.position.z - racer.position.z
    if (gap > 3 && gap < 200) {
      racer.visible = true
      tint.opacity = 0.24 * Math.min(1, (gap - 3) / 4, (200 - gap) / 35)
      racer.quaternion
        .fromArray(best, cursor + 4)
        .normalize()
        .slerp(q.fromArray(best, j + 4).normalize(), f)
    }
    return Math.abs(gap) < 2
      ? 'GHOST  ·  EVEN'
      : 'GHOST  ·  ' + Math.round(Math.abs(gap)) + ' M ' + (gap > 0 ? 'BEHIND' : 'AHEAD')
  }
  function save() {
    try {
      localStorage.setItem(key(), JSON.stringify({ score: rush.score, trace }))
    } catch {}
  }
  return {
    district,
    reset,
    sample,
    draw,
    save,
    hide() {
      racer.visible = false
    },
  }
}
