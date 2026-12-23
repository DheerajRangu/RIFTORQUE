import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { canvas, texture } from './car'

export function cabin() {
  const cockpit = new T.Group(),
    wheel = new T.Group()
  cockpit.add(wheel)
  wheel.position.set(0, -0.226, -0.49)
  wheel.rotation.x = -0.17
  const leather = new T.MeshStandardMaterial({ color: 0x292832, roughness: 0.69 })
  const alloy = new T.MeshStandardMaterial({ color: 0xaab6c2, metalness: 0.76, roughness: 0.31 })
  const recess = new T.MeshBasicMaterial({ color: 0x05070c })
  const accent = new T.MeshBasicMaterial({ color: 0xff8036 })
  const strip = new T.MeshBasicMaterial({ color: 0x86d6ee })
  // Batch the stationary trim and rotating wheel separately.
  for (const group of [cockpit, wheel]) {
    const batches = new Map<T.Material, T.BufferGeometry[]>()
    function add(m: T.Material, g: T.BufferGeometry, x = 0, y = 0, z = 0, a = 0) {
      if (!batches.has(m)) batches.set(m, [])
      batches.get(m)!.push((g.index ? g.toNonIndexed() : g).rotateZ(a).translate(x, y, z))
    }
    function box(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, a = 0) {
      add(m, new RoundedBoxGeometry(w, h, d, 1, Math.min(0.017, h * 0.23, w * 0.23, d * 0.3)), x, y, z, a)
    }
    if (group === cockpit) {
      box(leather, 0, -0.39, -0.81, 2.2, 0.36, 0.29)
      box(recess, 0, -0.237, -0.697, 0.42, 0.266, 0.089)
      box(alloy, 0, -0.187, -0.653, 0.363, 0.15, 0.026)
      box(recess, 0, -0.184, -0.645, 0.357, 0.145, 0.025)
      for (const s of [-1, 1]) {
        box(alloy, s * 0.107, -0.192, -0.525, 0.032, 0.106, 0.012, -s * 0.21)
        box(leather, s * 0.896, 0.1, -0.94, 0.079, 1.55, 0.12, s * 0.39)
        box(alloy, s * 0.851, 0.1, -0.938, 0.006, 1.55, 0.038, s * 0.39)
        box(leather, s * 0.57, -0.326, -0.68, 0.8, 0.172, 0.09, s * 0.07)
        box(alloy, s * 0.569, -0.271, -0.629, 0.786, 0.01, 0.018, s * 0.07)
        box(strip, s * 0.569, -0.28, -0.626, 0.786, 0.003, 0.008, s * 0.07)
        box(recess, s * 0.431, -0.346, -0.612, 0.342, 0.105, 0.051, s * 0.07)
        for (let j = -2; j <= 2; j++)
          box(alloy, s * 0.431, -0.346 + j * 0.015, -0.586, 0.309, 0.003, 0.012, s * 0.07)
        for (let j = 0; j < 36; j++)
          box(
            accent,
            s * (0.202 + j * 0.012),
            -0.258 + j * 0.00084,
            -0.633,
            0.006,
            0.0016,
            0.003,
            s * 0.07,
          )
      }
    } else {
      add(leather, new T.TorusGeometry(0.15, 0.018, 12, 64))
      add(accent, new T.TorusGeometry(0.15, 0.0186, 12, 4, 0.094), 0, 0, 0, Math.PI / 2 - 0.047)
      add(alloy, new T.TorusGeometry(0.134, 0.002, 6, 60), 0, 0, 0.01)
      for (const s of [-1, 1]) {
        box(alloy, s * 0.091, -0.009, 0, 0.126, 0.047, 0.019, -s * 0.12)
        box(leather, s * 0.091, -0.006, 0.011, 0.104, 0.04, 0.019, -s * 0.12)
        for (let j = 0; j < 3; j++)
          box(
            j === 2 ? accent : alloy,
            s * (0.07 + j * 0.018),
            -0.003 - j * 0.002,
            0.022,
            0.011,
            0.008,
            0.004,
          )
        box(accent, s * 0.008, 0, 0.043, 0.005, 0.027, 0.003, -s * 0.55)
      }
      box(alloy, 0, -0.004, 0.014, 0.122, 0.088, 0.03)
      box(leather, 0, -0.004, 0.025, 0.115, 0.081, 0.032)
    }
    for (const [material, parts] of batches) group.add(new T.Mesh(mergeGeometries(parts), material))
  }
  const d = canvas(512, 180),
    map = texture(d)
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  const screen = new T.Mesh(new T.PlaneGeometry(0.328, 0.119), new T.MeshBasicMaterial({ map }))
  screen.position.set(0, -0.181, -0.631)
  cockpit.add(screen)
  let last = ''
  function instruments(speed: number, fuel: number, damage: number, boost: boolean) {
    const km = Math.round(Math.abs(speed) * 3.6),
      gear = speed < -0.1 ? 'R' : speed > 0.1 ? 'D' : 'N'
    const key = [km, gear, Math.round(fuel), Math.round(damage), boost].join('/')
    if (key === last) return
    last = key
    const gradient = d.createLinearGradient(0, 0, 0, 180)
    gradient.addColorStop(0, '#19354a')
    gradient.addColorStop(1, '#020409')
    d.fillStyle = gradient
    d.fillRect(0, 0, 512, 180)
    d.textAlign = 'center'
    d.font = 'italic 900 96px sans-serif'
    d.fillStyle = boost ? '#77ffff' : 'white'
    d.fillText(String(km), 256, 109)
    d.font = 'bold 21px sans-serif'
    d.fillText('KM/H', 256, 138)
    d.font = 'bold 36px sans-serif'
    d.fillText(gear, 151, 102)
    for (let i = 0; i < 36; i++) {
      d.fillStyle = i < km / 9 + 1 ? (i > 28 ? '#ff7444' : '#83efff') : '#425366'
      d.fillRect(58 + i * 11, 9, 8, 10)
    }
    for (const [x, value, color] of [
      [91, fuel, '#68edff'],
      [421, 100 - damage, '#ff9951'],
    ] as const) {
      for (let i = 0; i < 10; i++) {
        d.fillStyle = i < value / 10 ? color : '#263648'
        d.fillRect(x - 16, 148 - 9 * i, 32, 6)
      }
    }
    map.needsUpdate = true
  }
  return { cockpit, wheel, instruments }
}
