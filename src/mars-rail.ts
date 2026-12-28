import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Elevated surface freight crossing the south approach. Both ends turn beyond the map.
export const railZ = 310
export function buildMarsRail(park: T.Group) {
  const train = new T.Group(),
    track = new T.Group()
  track.position.z = train.position.z = railZ
  train.position.y = 24
  train.name = 'Ares ore express'
  park.add(train, track)
  const steel = new T.MeshStandardMaterial({ color: 0x34404a, metalness: 0.38, roughness: 0.55 })
  const ceramic = new T.MeshStandardMaterial({ color: 0xe3ddd0, roughness: 0.43 })
  const oxide = new T.MeshStandardMaterial({ color: 0xcd491b, roughness: 0.52 })
  const glass = new T.MeshStandardMaterial({ color: 0x11273e, metalness: 0.33, roughness: 0.18 })
  const ice = new T.MeshBasicMaterial({ color: 0x95f6ff }),
    amber = new T.MeshBasicMaterial({ color: 0xffb332 })
  function make(parent: T.Group) {
    const parts = new Map<T.Material, T.BufferGeometry[]>()
    function box(
      mat: T.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      r = 0,
      tilt = 0,
    ) {
      const g = r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d)
      g.rotateZ(tilt)
      g.translate(x, y, z)
      if (!parts.has(mat)) parts.set(mat, [])
      parts.get(mat)!.push(g.index ? g.toNonIndexed() : g)
    }
    function finish() {
      for (const [mat, gs] of parts) {
        parent.add(new T.Mesh(mergeGeometries(gs), mat))
        for (const g of gs) g.dispose()
      }
    }
    return { box, finish }
  }
  const rail = make(track)
  rail.box(steel, 0, 22.6, 0, 1800, 1.45, 5.4)
  for (const side of [-1, 1]) {
    rail.box(ceramic, 0, 23.6, side * 1.64, 1800, 0.62, 0.4)
    rail.box(amber, 0, 22.8, side * 2.72, 1800, 0.09, 0.05)
  }
  for (let x = -875; x <= 875; x += 70) {
    rail.box(steel, x, 9, 0, 2.2, 26, 2.8)
    rail.box(ceramic, x, 20.8, 0, 5, 2, 4.7)
    for (const side of [-1, 1]) {
      rail.box(steel, x + side * 3.9, 18, 0, 1, 11, 1.6, 0, -side * 0.8)
      rail.box(amber, x, 21, side * 2.37, 4.8, 0.27, 0.06)
    }
  }
  rail.finish()
  const { box, finish } = make(train)
  for (let i = 0; i < 10; i++) {
    const x = -i * 14
    box(steel, x, 0.56, 0, 14, 0.78, 3.5, 0.16)
    for (const end of [-1, 1]) box(glass, x + end * 4.5, 0.33, 0, 3, 0.66, 4, 0.13)
    if (!i) {
      box(ceramic, x, 2, 0, 13.7, 2.7, 4.35, 0.6)
      box(oxide, x - 1, 3.62, 0, 11, 2.05, 4.25, 0.54)
      box(glass, x + 3.48, 3.63, 0, 4.6, 1.56, 4.31, 0.44)
      box(ceramic, x + 5.86, 2.75, 0, 1.37, 3.1, 4, 0.36, 0.4)
      box(steel, x - 3, 4.72, 0, 5, 0.44, 3, 0.16)
      for (const side of [-1, 1]) {
        box(ice, x + 6.84, 2.1, side * 1.25, 0.14, 0.35, 1)
        box(ice, x, 1.35, side * 2.19, 12, 0.16, 0.07)
        for (let j = 0; j < 9; j++)
          box(steel, x - 5.6 + j * 0.53, 3.45, side * 2.14, 0.28, 1.45, 0.14, 0, -0.2)
      }
    } else {
      box(i % 3 ? oxide : ceramic, x, 2.58, 0, 12.7, 3.35, 4.1, 0.52)
      for (const j of [-5, -3, 3, 5]) box(steel, x + j, 2.53, 0, 0.31, 3.6, 4.24, 0.13)
      for (const side of [-1, 1]) {
        box(steel, x, 2.45, side * 2.08, 5, 1.24, 0.09)
        box(ice, x, 2.46, side * 2.14, 4.45, 0.12, 0.04)
        box(amber, x - 5.58, 1.5, side * 2.09, 0.54, 0.23, 0.08)
      }
    }
  }
  finish()
  train.position.x = -75
  return train
}
