import * as T from 'three'

// Chassis-mounted components exposed only after a bumper tears away.
// Both ends share a single instance buffer and follow the sprung body.
export function crushFrame(body:T.Group) {
  const parts=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({
    roughness:.47,metalness:.55,
  }),160)
  parts.name='Exposed crash structure'
  parts.count=0
  parts.layers.enable(2)
  parts.frustumCulled=false
  parts.visible=false
  body.add(parts)
  const bend=[0,0,0,0]
  const piece=new T.Object3D(), tint=new T.Color()
  function put(color:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,roll=0){
    piece.position.set(x,y,z)
    piece.rotation.set(0,yaw,roll,'YXZ')
    piece.scale.set(w,h,d)
    piece.updateMatrix()
    parts.setMatrixAt(parts.count,piece.matrix)
    parts.setColorAt(parts.count++,tint.setHex(color))
  }
  function refresh(){
    parts.count=0
    for(const end of [-1,1]){
      const i=end<0?0:2
      if(!bend[i]&&!bend[i+1])continue
      // Bridge the unequal rail depths with a twisted centre splice.
      const left=bend[i], right=bend[i+1]
      const centre=end<0?2.475:2.34
      const gap=(right-left)*.742
      const zMid=end*(centre+.114-.371*(left+right))
      put(0x51565c,0,.218+.023*(left+right),zMid,Math.hypot(.23,gap)+.02,.071,.075,
        end*Math.atan2(gap,.23))
      put(0x202329,0,.25,zMid-end*.14,.22,.23,.14+Math.abs(gap))
      for(const side of [-1,1]){
        const depth=bend[i+(side>0?1:0)]
        const z=end*(centre-depth)
        const angle=side*end*depth*.6
        put(0x101319,side*.342,.248,z,.695,.266,.096,angle)
        // Louvered radiator halves and vertical crimped seams.
        for(let j=0;j<8;j++)
          put(j%3?0x606265:0x989891,side*.336,.139+j*.03,z+end*.053,.658,.009,.012,angle)
        put(0x434950,side*.658,.25,z+end*(.05-depth*.19),.046,.305,.092)
        put(0x2e3137,side*.775,.246,end*(2.11-depth*.5),.113,.141,.54-depth)
        // Fold the reinforcement around its mounting point on the struck
        // rail. Share endpoints so the exposed metal stays connected.
        const fold = Math.min(1, depth / .36)
        let px = side*.115, py = .218+.023*(left+right), pz = zMid - end*side*gap*.5
        for (let j=1; j<=5; j++) {
          const u = j/5
          const x = side*(.092+u*(.78-.09*fold))
          const y = .218+.023*(left+right)+fold*[0,.02,.104,.059,-.022,-.092][j]
          const zz = zMid + (z+end*.114-zMid)*u + end*fold*[0,.038,-.036,.052,.026,-.13][j]
          const dx=x-px, dy=y-py, dz=zz-pz
          const yaw = Math.atan2(-side*dz,side*dx)
          const roll = Math.atan2(side*dy,Math.hypot(dx,dz))
          const mx=(px+x)/2, my=(py+y)/2, mz=(pz+zz)/2
          const length=Math.hypot(dx,dy,dz)+.012
          put(0x899095,mx,my,mz,length,.081,.061,yaw,roll)
          put(0xc2bdb6,mx,my+.037,mz,length,.014,.078,yaw,roll)
          put(0x36363b,mx,my-.036,mz,length,.018,.081,yaw,roll)
          if (j===1 || j===4) put(0x26292b,mx,my,mz+end*.033,.039,.038,.02,yaw,roll)
          px=x;py=y;pz=zz
        }
      }
    }
    parts.visible=parts.count>0
    parts.instanceMatrix.needsUpdate=true
    if(parts.instanceColor)parts.instanceColor.needsUpdate=true
  }
  return {
    hit(front:boolean,x:number,force:number){
      const i=front?0:2
      for(const side of [-1,1]){
        const k=i+(side>0?1:0)
        bend[k]=Math.min(.38,bend[k]+Math.max(.03,(force-17)*.009*(1+side*x*.68)))
      }
      refresh()
    },
    reset(){bend.fill(0);refresh()},
  }
}
