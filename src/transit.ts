import * as T from 'three'
import { basic, canvas, texture } from './car'
import { batch } from './vehicle'

const tyre = basic('#141821'),
  dark = basic('#1d303e'),
  head = basic('#fff4cb'),
  tail = basic('#ff403b')
const shell = new T.MeshStandardMaterial({ color: '#d8d8ce', roughness: 0.38, metalness: 0.28 })
const glass = new T.MeshStandardMaterial({ color: '#30424c', metalness: 0.47, roughness: 0.16 })
const cube = new T.BoxGeometry(),
  wheel = new T.CylinderGeometry(0.405, 0.405, 0.28, 16).rotateZ(Math.PI / 2)
// Fleet variants share the ordinary traffic controller and crash response.
export function serviceVehicle(kind: 'bus' | 'delivery' | 'rescue') {
  const root = new T.Group(),
    body = new T.Group()
  root.add(body)
  const bus = kind === 'bus',
    rescue = kind === 'rescue',
    z = bus ? 4.27 : 2.61
  root.userData.length = z
  root.name = kind
  const stripe = basic(bus ? '#289593' : rescue ? '#c64b3d' : '#c69342')
  function piece(
    m: T.Material,
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    l: number,
    g: T.BufferGeometry = cube,
  ) {
    const part = new T.Mesh(g, m)
    part.position.set(x, y, d)
    part.scale.set(w, h, l)
    body.add(part)
  }
  piece(shell, 0, 0.86, 0, 2.24, 1.07, z * 2)
  piece(dark, 0, 0.38, 0, 2.15, 0.14, z * 2 + 0.07)
  piece(stripe, 0, 1.19, 0, 2.28, 0.18, 2 * z + 0.064)
  piece(glass, 0, 1.94, 0, 2.18, 1.07, z * 2)
  piece(shell, 0, 2.59, 0, 2.23, 0.26, 2 * z)
  piece(dark, 0, 2.75, 0.5, 1.65, 0.17, z * 0.89)
  if (!bus) {
    piece(shell, 0, 1.89, 0.89, 2.23, 1.71, z * 2 - 1.75)
    piece(stripe, 0, 1.46, 0.9, 2.25, 0.25, z * 2 - 1.78)
    piece(dark, 0, 1.71, z + 0.037, 0.058, 1.9, 0.02)
    if (rescue) {
      piece(tail, 0, 2.82, -1.82, 1.68, 0.22, 0.36)
      piece(glass, 0, 2.02, z + 0.046, 1.72, 0.67, 0.027)
    }
  }
  for (const s of [-1, 1]) {
    piece(head, s * 0.84, 0.67, -z - 0.046, 0.45, 0.18, 0.08)
    piece(tail, s * 0.94, 0.81, z + 0.05, 0.16, 0.53, 0.11)
    piece(dark, s * 1.24, 1.88, -z + 0.41, 0.19, 0.44, 0.22)
    for (const j of [-1, 1]) {
      piece(tyre, s * 1.026, 0.414, j * (z - 1.06), 1, 1, 1, wheel)
      piece(shell, s * 1.036, 0.414, j * (z - 1.06), 1, 0.55, 0.55, wheel)
    }
    if (bus)
      for (let j = -4; j <= 4; j++) {
        piece(dark, s * 1.103, 1.93, j, 0.079, 1.1, 0.086)
        if (j === -3 || j === 1) piece(glass, s * 1.13, 1.36, j, 0.052, 2.1, 0.94)
      }
  }
  batch(body)
  if (bus) {
    const c = canvas(512, 96)
    c.fillStyle = '#151d24'
    c.fillRect(0, 0, 512, 96)
    c.fillStyle = '#ffb959'
    c.font = 'bold 54px sans-serif'
    c.fillText('08  KASUMI  中央', 18, 67, 474)
    const m = new T.MeshBasicMaterial({ map: texture(c) })
    for (const s of [-1, 1]) {
      const board = new T.Mesh(new T.PlaneGeometry(1.96, 0.37), m)
      board.position.set(0, 2.42, (z + 0.03) * s)
      board.rotation.y = s === 1 ? 0 : Math.PI
      root.add(board)
    }
  }
  return root
}
