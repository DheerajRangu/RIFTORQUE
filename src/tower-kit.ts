import * as T from 'three'
import {build} from './figure'
import {fitShapes} from './shop-fit'
import {receivesSun} from './lighting'

const graphite=0x273038, alloy=0x94a0a1, bronze=0xab7951, pale=0xcbc8b8, shadow=0x10171b
function kit(b:ReturnType<typeof build>,metalness=.39){
  const mat=new T.MeshStandardMaterial({vertexColors:true,metalness,roughness:.46})
  receivesSun(mat)
  fitShapes.set(mat,b.finish())
  return mat
}

// Twin axial fans, louvred intakes, perimeter flashing and maintenance grilles.
// Feet are at y=0. All dimensions are metres.
function chiller(){
  const b=build()
  for(const s of [-1,1]){
    b.box(graphite,0,.1,s*.79,4.48,.2,.19)
    b.box(shadow,0,.84,s*1.09,4.1,1.22,.07)
    for(let j=0;j<9;j++)
      b.box(alloy,0,.31+.13*j,s*1.146,4.08,.057,.086)
    for(let j=-2;j<=2;j++)b.box(pale,1.017*j,.86,s*1.19,.071,1.33,.095)
    b.box(pale,s*2.065,.865,0,.115,1.32,2.32)
    const x=s*1.014
    b.add(new T.CylinderGeometry(.848,.87,.13,32),shadow,x,1.635)
    b.add(new T.TorusGeometry(.848,.043,6,32),alloy,x,1.704,0,0,Math.PI*.5)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      b.add(new T.BoxGeometry(.65,.032,.175).rotateX(.31).rotateY(-a-.14),
        0x475456,x+.45*Math.cos(a),1.71,.45*Math.sin(a))
    }
    b.add(new T.CylinderGeometry(.19,.19,.11,16),alloy,x,1.74)
    for(let j=-5;j<=5;j++)
      b.box(graphite,x+j*.14,1.802,0,.022,.018,2*Math.sqrt(.71-j*j*.0196))
  }
  b.box(graphite,0,.81,0,4.12,1.28,2.12)
  b.box(alloy,0,1.51,0,4.32,.135,2.42)
  b.box(pale,2.16,.84,.43,.23,.88,.76)
  b.box(bronze,2.288,1.05,.43,.031,.13,.31)
  return kit(b)
}

function rooftop(){
  const b=build()
  // Lift overrun with a recessed access door, ventilation bank and cat ladder.
  b.box(0x707b80,0,1.59,0,5.8,3.18,4.24)
  b.box(graphite,0,3.16,0,6.12,.18,4.52)
  b.box(alloy,0,3.27,0,6.17,.06,4.56)
  b.box(shadow,-1.67,1.19,2.141,1.36,2.38,.132)
  b.box(alloy,-1.67,1.13,2.22,1.16,2.24,.045)
  b.box(graphite,-1.23,1.1,2.28,.21,.06,.08)
  b.box(graphite,-1.67,2.53,2.54,1.92,.096,1.1)
  for(const s of [-1,1]){
    b.box(shadow,1,1.63,2.14*s,3.27,2.07,.097)
    for(let i=0;i<13;i++)b.box(0x535e63,1,.7+i*.152,2.23*s,3.18,.067,.116)
    b.box(alloy,3.19,2.17,s*.33,.062,4.34,.064)
    for(const y of [.32,2.94])b.box(alloy,3.04,y,s*.33,.33,.067,.079)
  }
  for(let j=1;j<=13;j++)b.box(graphite,3.19,j*.322,0,.051,.051,.68)
  return kit(b,.21)
}

// A single storey of an external sunshade, in a unit-width local frame.
// The rear edge is on the glass. Only the width stretches with the building.
function shade(warm:boolean){
  const b=build()
  b.box(graphite,0,0,.124,1,.285,.28)
  b.box(warm?bronze:alloy,0,.094,.277,1,.081,.052)
  for(const x of [-.45,-.15,.15,.45])
    b.box(graphite,x,-.063,.466,.007,.122,.94)
  for(let i=0;i<4;i++)
    b.add(new T.BoxGeometry(1,.048,.135).rotateX(.39),warm?bronze:alloy,0,.045,.392+i*.16)
  return kit(b)
}

// Coastal suites have recessed privacy screens and planters behind the rails.
function loggia(){
  const b=build()
  b.box(graphite,0,.52,.78,1,.06,.063)
  b.box(alloy,0,1.12,.79,1,.066,.079)
  for(let i=0;i<9;i++)b.box(graphite,-.5+i/9,.64,.79,.006,.96,.04)
  for(let i=0;i<6;i++)b.box(0x996240,-.49,1.95,.09+i*.145,.014,3.56,.083)
  b.box(pale,-.24,.42,.39,.385,.51,.55)
  b.box(shadow,-.24,.68,.39,.37,.02,.51)
  for(let i=0;i<7;i++)b.add(new T.SphereGeometry(1,7,5).scale(.047,.2+.1*Math.cos(i*8),.29),
    i%2?0x465831:0x63723b,-.396+i*.051,.80,.39)
  return kit(b,.13)
}

export const towerKit={chiller:chiller(),access:rooftop(),sunshade:[shade(false),shade(true)],loggia:loggia()}
