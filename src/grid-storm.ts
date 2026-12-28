import * as T from 'three'
import {batch} from './vehicle'
import {blackout,entrance,strikes} from './blackout-rules'

// One fixture batch per material, with intersections left open.
export function gridStorm(street:T.Group){
  const posts=new T.Group(), bolt=new T.Group()
  const steel=new T.MeshStandardMaterial({color:0x222c37,metalness:.6})
  const amber=new T.MeshBasicMaterial({color:0xff9b24})
  const core=new T.MeshBasicMaterial({color:0xe6f7ff})
  const cube=new T.BoxGeometry()
  for(let z=entrance+10;z<860;z+=20){
    if(Math.abs(z-Math.round(z/160)*160)<16)continue
    for(const side of [-1,1]){
      const base=new T.Mesh(cube,steel)
      base.position.set(side*10.7,.48,z)
      base.scale.set(.28,.96,.36)
      const light=new T.Mesh(cube,amber)
      light.position.set(base.position.x,1.09,z)
      light.scale.set(.29,.26,.37)
      posts.add(base,light)
    }
  }
  const axis=new T.Vector3(0,1,0)
  function branch(start:T.Vector3,n:number,drift:number,width:number){
    let a=start
    for(let i=0;i<n;i++){
      const b=a.clone().add(new T.Vector3(drift+Math.sin(i*8.8)*2,3.7,Math.cos(i*2)*2))
      const piece=new T.Mesh(cube,core)
      piece.position.lerpVectors(a,b,.5)
      piece.scale.set(width,a.distanceTo(b)+.1,width)
      piece.quaternion.setFromUnitVectors(axis,b.clone().sub(a).normalize())
      bolt.add(piece)
      if(width>.1 && i%6===3)branch(b,5,i%12===3?2:-2,.075)
      a=b
    }
  }
  branch(new T.Vector3(),29,.38,.19)
  batch(posts)
  batch(bolt)
  street.add(posts,bolt)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  return ()=>{
    const site=strikes[blackout.count-1]
    bolt.visible=!!site && blackout.flash>0 && !reduced.matches
    if(bolt.visible){
      bolt.position.set(site.x,1,site.z)
      bolt.scale.x=Math.sign(site.x)
      core.color.setRGB(.72,.87,1).multiplyScalar(blackout.flash)
    }
  }
}
