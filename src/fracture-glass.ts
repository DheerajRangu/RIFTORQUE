import * as T from 'three'

// All triangles share edges at rest. Each window has its own eccentric
// fracture centre and the fragments separate only after its frame tears.
export function glazingMesh(capacity: number, compact: boolean) {
  const vertices: number[] = [],
    uv: number[] = [],
    pivots: number[] = []
  const random = (n: number) => T.MathUtils.euclideanModulo(Math.sin(n * 69.183) * 9753.131, 1)
  for (let i = 0; i < 6; i++) {
    const col = i % 3,
      row = Math.floor(i / 3)
    const cx = 0.22 + 0.56 * random(i + 7),
      cy = 0.2 + 0.6 * random(i + 11)
    const ring = compact
      ? [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]
      : [
          [0, 0],
          [0.37, 0],
          [1, 0],
          [1, 0.63],
          [1, 1],
          [0.37, 1],
          [0, 1],
          [0, 0.63],
        ]
    for (let j = 0; j < ring.length; j++) {
      const a = ring[j],
        b = ring[(j + 1) % ring.length]
      const midX = (col + (a[0] + b[0] + cx) / 3) / 3 - 0.5
      const midY = (row + (a[1] + b[1] + cy) / 3) / 2 - 0.5
      for (const [x, y] of [a, b, [cx, cy]]) {
        const u = (col + x) / 3,
          v = (row + y) / 2
        vertices.push(u - 0.5, v - 0.5, 0)
        uv.push(u, v)
        pivots.push(midX, midY, random(23 + i * 33 + j))
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('shardPivot', new T.Float32BufferAttribute(pivots, 3))
  g.setAttribute('release', new T.InstancedBufferAttribute(new Float32Array(capacity * 2), 2))
  g.setAttribute('crop', new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4))
  return g
}

// Rotation is in metres, so a tall pane does not stretch when it tumbles.
// Account for the descent already applied to the falling slab on the CPU.
export const separateGlass = `
#include <begin_vertex>
float seed=fract(shardPivot.z+release.y);
float freeTime=max(0.,release.x-.035-seed*.37);
glint=0.;
if(freeTime>0.){
 vec3 scaleM=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),1.);
 vec3 local=(transformed-vec3(shardPivot.xy,0.))*scaleM;
 float spin=(seed-.48)*freeTime*13.;
 vec2 turn=vec2(cos(spin),sin(spin));
 local.xz=mat2(turn.x,turn.y,-turn.y,turn.x)*local.xz;
 local.xy=mat2(turn.x,-turn.y,turn.y,turn.x)*local.xy;
 local+=freeTime*vec3((seed-.5)*3.7,1.-seed*2.,1.1+seed*2.1);
 transformed=local/scaleM+vec3(shardPivot.xy,0.);
 vec3 gravity=vec3(instanceMatrix[0].y,instanceMatrix[1].y,instanceMatrix[2].y)/(scaleM*scaleM);
 transformed-=gravity*(2.8*freeTime*freeTime);
 glint=smoothstep(.0,.18,freeTime)*(.05+.53*pow(abs(turn.y),12.));
}`
