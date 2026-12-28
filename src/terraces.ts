import * as T from 'three'
import {build} from './figure'
import {canvas,texture} from './car'
import {fitShapes} from './shop-fit'

// One instanced draw per assembly, in the same local frame as a shop bay.
const iron=0x243037, oak=0xad7042, bronze=0xb18a5c, stone=0x85847d
function finishKit(builder:ReturnType<typeof build>){
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.77})
  fitShapes.set(mat,builder.finish())
  return mat
}
function veranda(){
  const b=build()
  // 1.5 m deep balcony with divided privacy screens and a built-in bench.
  for(const s of [-1,1]){
    b.box(iron,6.31*s,.98,-.7,.06,.06,1.5)
    b.box(iron,6.31*s,.52,-1.38,.08,1,.08)
    b.box(iron,3.1*s,.6,0,6.1,.045,.055)
    b.box(iron,3.1*s,.22,0,6.1,.045,.055)
    for(let i=1;i<=6;i++)b.box(iron,i*.91*s,.61,0,.034,.81,.048)
    for(let i=0;i<5;i++)b.box(oak,6.23*s,1.05,-.26-i*.23,.09,1.84,.13)
    b.box(stone,4.3*s,.37,-.44,2.7,.47,.54)
    b.box(iron,4.3*s,.62,-.44,2.76,.065,.58)
    b.box(iron,s*1.65,.34,-1.07,.11,.4,.54)
  }
  b.box(oak,0,.54,-1.07,3.7,.11,.55)
  b.box(oak,0,.79,-1.31,3.7,.28,.075)
  return finishKit(b)
}
function skyGarden(){
  const b=build()
  b.box(iron,0,.07,0,9.8,.14,2.87)
  for(let i=-6;i<=6;i++)b.box(i%3?oak:bronze,0,.16,i*.213,9.7,.045,.2)
  for(const s of [-1,1]){
    b.box(iron,s*4.14,1.39,0,.11,2.6,.11)
    b.box(iron,s*4.14,2.63,0,.13,.17,2.8)
    b.box(stone,s*3.76,.49,0,1.96,.61,2.55)
    b.box(iron,s*3.76,.81,0,1.86,.05,2.44)
    b.box(iron,0,2.74,s*1.09,8.84,.14,.13)
    for(const x of [-1.7,1.7])b.box(iron,x,.4,s*.81,.11,.46,.45)
    b.box(oak,0,.64,s*.81,4,.13,.5)
    b.box(iron,0,.78,s*1.39,9.8,.05,.06)
    for(const x of [-4.82,-2.65,0,2.65,4.82])b.box(iron,x,.48,s*1.39,.06,.75,.06)
  }
  for(let i=-13;i<=13;i++)b.box(oak,i*.34,2.88,0,.15,.15,2.96)
  return finishKit(b)
}
function streetKit(){
  const b=build()
  // Rainwater stack with wall brackets and downpipe shoe.
  b.add(new T.CylinderGeometry(.068,.068,13.95,8),iron,-6.63,7.26,.45)
  for(let i=0;i<6;i++)b.box(bronze,-6.63,.68+2.46*i,.34,.165,.065,.39)
  b.box(iron,-6.63,.31,.55,.18,.16,.4)
  // Timber planter and a low bench kept inside the awning line.
  b.box(iron,-5.22,.49,.79,2.28,.47,.72)
  for(let i=0;i<4;i++)b.box(oak,-5.22,.35+.099*i,1.16,2.28,.08,.055)
  for(const x of [-3.8,-2.47])b.box(iron,x,.45,.81,.11,.42,.52)
  for(let i=0;i<4;i++)b.box(oak,-3.14,.68,.61+i*.14,1.74,.093,.126)
  for(const s of [-1,1]){
    b.box(iron,2.43+.36*s,.9,1.06,.045,1.31,.08)
    b.box(iron,2.43,.29,1.06+s*.21,.86,.08,.09)
  }
  b.box(bronze,2.43,.95,1.05,.82,1.22,.09)
  return finishKit(b)
}
function poster(style:number){
  const c=canvas(256,384)
  const tint=['#fa9c53','#58dbc9','#f1c996','#afbcff'][style]
  c.fillStyle=['#361910','#113336','#32241c','#151828'][style]
  c.fillRect(0,0,256,384)
  c.strokeStyle=c.fillStyle=tint
  c.strokeRect(9,9,238,366)
  c.textAlign='center'
  c.font='bold 29px sans-serif'
  c.fillText(['RAMEN','MARKET','COFFEE','STUDIO'][style],128,51)
  c.font='bold 110px sans-serif'
  c.fillText(['麺','市','茶','音'][style],128,180)
  c.fillRect(38,211,180,2)
  c.font='bold 24px sans-serif'
  c.fillText(['MISO SET','FRESH DAILY','HAND DRIP','LIVE SET'][style],128,255)
  c.font='bold 42px sans-serif'
  c.fillText(['¥ 980','24 H','¥ 450','20:00'][style],128,328)
  const mat=new T.MeshBasicMaterial({map:texture(c),side:T.DoubleSide})
  fitShapes.set(mat,new T.PlaneGeometry())
  return mat
}
export const terraces={veranda:veranda(),garden:skyGarden(),street:streetKit(),posters:[0,1,2,3].map(poster)}

// A shallow projecting reading room. Furnishings sit between the tower
// skin and the glazing so they show parallax as the player passes.
function readingRoom(){
  const b=build()
  b.box(0x825133,0,1.5,.11,10.9,2.94,.14)
  for(const y of [.06,2.97])b.box(iron,0,y,1,11.2,.15,2)
  for(const side of [-1,1]){
    b.box(iron,side*5.47,1.52,1,.17,2.95,1.95)
    b.box(oak,side*3.45,.73,1.03,3.25,.12,.82)
    for(const x of [2.06,4.84])b.box(iron,side*x,.42,1,.08,.66,.69)
    b.box(0x225953,side*3.43,.64,.48,3.25,1,.38)
    b.box(0xffda92,side*3.42,2.81,1.14,3.42,.044,.14)
    for(let j=0;j<2;j++){
      const x=side*(2.61+1.51*j)
      b.box(iron,x,2.52,1,.03,.72,.03)
      b.add(new T.CylinderGeometry(.09,.27,.24,10),0xffcf86,x,2.12,1)
      b.box(0xefe6d5,x,.84,1,.32,.061,.23)
    }
  }
  for(let i=-3;i<=3;i++)b.box(iron,i*1.79,1.52,1.95,.074,2.91,.096)
  for(let i=-6;i<=6;i++)b.box(oak,i*.21,1.51,.56,.086,2.78,.22)
  b.box(bronze,0,2.54,1.95,11,.052,.093)
  const geometry=b.finish()
  const colors=geometry.attributes.color
  for(let i=0;i<colors.count;i++){
    const y=geometry.attributes.position.getY(i)
    const x=geometry.attributes.position.getX(i)
    const pool=.45+.62*Math.pow(Math.cos((Math.abs(x)-2.61)*2.08),2)
    const factor=colors.getX(i)>.76?1.9:pool*(.68+.22*geometry.attributes.normal.getZ(i)+.12*y)
    colors.setXYZ(i,colors.getX(i)*factor,colors.getY(i)*factor,colors.getZ(i)*factor)
  }
  const mat=new T.MeshBasicMaterial({vertexColors:true})
  fitShapes.set(mat,geometry)
  return mat
}
export const reading=readingRoom()
