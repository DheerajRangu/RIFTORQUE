import * as T from 'three'
import { build, profile } from './figure'

// A sewn eight-panel canopy. Radius, crown and scalloping come from the
// same equations for the cloth, ribs and ferrule so they move as one.
export function canopy() {
  const { add, finish } = build()
  const pos: number[] = [],
    index: number[] = []
  const rows = 5,
    columns = 32
  for (let j = 0; j <= rows; j++) {
    const r = j / rows
    for (let i = 0; i < columns; i++) {
      const a = (i * Math.PI * 2) / columns
      const fold = Math.sin((i * Math.PI) / 4) ** 2
      const radius = 0.613 * r * (1 - 0.068 * fold)
      pos.push(Math.cos(a) * radius, 0.22 * (1 - r * r) + 0.044 * fold * r ** 3, Math.sin(a) * radius)
      if (j) {
        const b = j * columns + i,
          c = j * columns + ((i + 1) % columns)
        index.push(b - columns, c, b, c - columns, c, b - columns)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  add(g, 0xffffff)
  // Alternating sewn panels and narrow double piping, in the same batch.
  const tone = new T.Color()
  const colors = g.attributes.color
  for (let i=0;i<colors.count;i++){
    const seam = i%4===0
    const panel = Math.floor((i%columns)/4)
    tone.setScalar(seam ? .53 : panel%2 ? .76 : 1)
    colors.setXYZ(i,tone.r,tone.g,tone.b)
  }
  for (const inset of [.016,.034]) {
    const edge = new T.BufferGeometry()
    const points:number[] = [], triangles:number[] = []
    for(let i=0;i<columns;i++){
      const a=i*Math.PI*2/columns
      const fold=Math.sin(i*Math.PI/4)**2
      for(const w of [0,.009]){
        const u=1-inset-w
        const r=.613*u*(1-.068*fold)
        points.push(r*Math.cos(a),.22*(1-u*u)+.044*fold*u**3+.002,r*Math.sin(a))
      }
      const j=i*2,k=(j+2)%(columns*2)
      triangles.push(j,j+1,k,k,j+1,k+1)
    }
    edge.setAttribute('position',new T.Float32BufferAttribute(points,3))
    edge.setIndex(triangles)
    edge.computeVertexNormals()
    add(edge,0x393747)
  }
  for (let n = 0; n < 8; n++) {
    const a = (n * Math.PI) / 4
    const curve = new T.CatmullRomCurve3(
      Array.from({ length: 6 }, (_, j) => {
        const r = j / 5
        return new T.Vector3(Math.cos(a) * 0.616 * r, 0.22 * (1 - r * r), Math.sin(a) * 0.616 * r)
      }),
    )
    add(new T.TubeGeometry(curve, 5, 0.006, 4), 0x7c7976)
    add(new T.SphereGeometry(0.012, 5, 4), 0xe4d9b9, 0.613 * Math.cos(a), 0, 0.613 * Math.sin(a))
  }
  add(new T.CylinderGeometry(0.011, 0.026, 0.069, 8), 0x292f38, 0, 0.239, 0)
  return finish()
}

// Endpoints sit at the wrist/ankle (-.5) and elbow/knee (+.5).
export function tailoring() {
  const { add, finish } = build()
  add(
    profile(
      [
        [-0.5, 0.295, 0.29],
        [-0.45, 0.39, 0.38],
        [-0.412, 0.369, 0.37],
        [-0.378, 0.432, 0.41],
        [-0.34, 0.412, 0.4],
        [-0.22, 0.38, 0.394],
        [-0.178, 0.393, 0.422],
        [-0.149, 0.38, 0.392],
        [0.08, 0.46, 0.44],
        [0.225, 0.504, 0.473],
        [0.316, 0.482, 0.482],
        [0.42, 0.471, 0.467],
        [0.5, 0.35, 0.373],
      ],
      9,
    ),
    0xf7f6f4,
  )
  add(new T.CylinderGeometry(0.393, 0.366, 0.058, 9, 1, true), 0xb5afaa, 0, -0.448, 0)
  return finish()
}
