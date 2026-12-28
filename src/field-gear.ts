import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// One painted mesh and one luminous mesh per prop. Share the two prototypes
// across every bend, letting the park own and dispose them with the track.
export function fieldGear(kit: boolean, finish: string) {
  const casing: T.BufferGeometry[] = [], lights: T.BufferGeometry[] = []
  const steel = '#8a9396', rubber = '#12191e', latch = '#ed9a3d'
  function part(g: T.BufferGeometry, color: string, x: number, y: number, z: number, lit = false) {
    const c = new T.Color(color)
    const rgb = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, c.r, c.g, c.b)
    g.setAttribute('color', rgb)
    g.translate(x,y,z)
    if (lit) lights.push(g)
    else casing.push(g)
  }
  function box(color: string,x: number,y: number,z: number,w: number,h: number,d: number,lit=false){
    part(new T.BoxGeometry(w,h,d),color,x,y,z,lit)
  }
  if (kit) {
    box(finish,0,.61,0,1.58,1.05,1.17)
    box(rubber,0,.99,0,1.63,.07,1.2)
    box(steel,0,1.12,0,1.63,.16,1.22)
    box(rubber,0,1.3,0,.56,.07,.1)
    for(const i of [-1,1]){
      box(steel,.23*i,1.24,0,.06,.13,.1)
      box(rubber,0,.55,.592*i,1.15,.76,.025)
      box('#5effdd',0,.55,.62*i,.68,.16,.042,true)
      box('#5effdd',0,.55,.62*i,.16,.66,.042,true)
      for(const j of [-1,1]){
        box(steel,.728*j,.58,.54*i,.14,1.08,.14)
        box(latch,.48*j,1,.618*i,.135,.29,.065)
        for(const y of [.13,1.14]) box(rubber,.717*j,y,.52*i,.27,.2,.25)
      }
      for(let n=0;n<5;n++)box(rubber,.79*i,.48+n*.085,0,.035,.045,.76)
    }
  } else {
    function ring(r:number,h:number,y:number,color:string,lit=false){
      part(new T.CylinderGeometry(r,r,h,24),color,0,y,0,lit)
    }
    ring(.727,1.51,.825,finish)
    for (const y of [.11,.56,1.37,1.56]) ring(.778,.085,y,steel)
    for (const y of [.2,1.47]) ring(.747,.09,y,'#ff651c',true)
    ring(.74,.2,1.06,latch)
    ring(.741,.055,1.06,'#fff4bf',true)
    ring(.65,.074,1.61,rubber)
    ring(.26,.19,1.72,steel)
    ring(.185,.12,1.87,rubber)
    ring(.26,.065,1.94,latch)
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5
      part(new T.BoxGeometry(.057,.65,.07).rotateY(a),rubber,.73*Math.sin(a),.94,.73*Math.cos(a))
    }
  }
  const root = new T.Group()
  const body = new T.Mesh(mergeGeometries(casing),new T.MeshStandardMaterial({
    vertexColors:true, metalness:.39, roughness:.46,
  }))
  body.layers.enable(2)
  root.add(body,new T.Mesh(mergeGeometries(lights),new T.MeshBasicMaterial({vertexColors:true})))
  return root
}
