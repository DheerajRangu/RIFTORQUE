import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// One texture for the active driver's display. Keep the glass out of mirror,
// probe and shadow cameras, including when a second cabin is used for previews.
const feed = new T.WebGLRenderTarget(320, 80)
const rear = new T.PerspectiveCamera(24, 4, .35, 510)
const previous = new T.Vector3()
const reverse = new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0), Math.PI)
let elapsed = Infinity, lastMap = -1

export function fitMirror(cockpit: T.Group) {
  const assembly = new T.Group()
  assembly.name = 'rearDisplay'
  const housing = new T.MeshStandardMaterial({ color: 0x191f26, roughness: .43 })
  const surround = new T.Mesh(new RoundedBoxGeometry(.251,.073,.024,2,.011),housing)
  const stem = new T.Mesh(new T.BoxGeometry(.025,.22,.023),housing)
  stem.position.set(0,.132,-.012)
  const panel = new T.PlaneGeometry(.232,.058)
  const uv = panel.attributes.uv
  for (let i=0;i<uv.count;i++) uv.setX(i,1-uv.getX(i))
  const glass = new T.Mesh(panel,new T.MeshBasicMaterial({ map: feed.texture, color:0xd5e8ee, fog:false }))
  glass.position.z=.0125
  assembly.add(stem,surround,glass)
  assembly.traverse(o=>o.layers.set(1))
  assembly.visible=false
  cockpit.add(assembly)
}

export function rearView(renderer:T.WebGLRenderer,scene:T.Scene,cam:T.PerspectiveCamera,
                         active:boolean,level:number,dt:number,map:number) {
  if (!active) {
    elapsed=Infinity
    return
  }
  const halfHeight=.5*Math.tan(T.MathUtils.degToRad(cam.fov*.5))
  let show=false
  for(const child of cam.children) {
    if(!child.visible) continue
    const unit=child.getObjectByName('rearDisplay')
    if(!unit) continue
    unit.visible=level>0 && cam.aspect>=1.3
    if(!unit.visible) continue
    show=true
    const scale=Math.min(1,cam.aspect*.54)*halfHeight/.277
    unit.scale.setScalar(scale)
    unit.position.set(0,halfHeight*.807,-.5)
    unit.updateMatrixWorld(true)
  }
  if(!show) { elapsed=Infinity; return }
  elapsed+=dt
  if(map===lastMap && previous.distanceToSquared(cam.position)<256 &&
     elapsed < 1/[1,8,15,24][level]-.0001) return
  elapsed=0
  previous.copy(cam.position)
  lastMap=map
  const w=[0,256,448,640][level]
  feed.setSize(w,w/4)
  rear.position.copy(cam.position)
  rear.quaternion.copy(cam.quaternion).multiply(reverse)
  rear.rotateX(-.072)
  rear.updateMatrixWorld()
  const saved=renderer.getRenderTarget(), visible=cam.visible
  cam.visible=false
  try {
    renderer.setRenderTarget(feed)
    renderer.render(scene,rear)
  } finally {
    renderer.setRenderTarget(saved)
    cam.visible=visible
  }
}
