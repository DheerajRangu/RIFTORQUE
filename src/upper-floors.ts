import * as T from 'three'
import { build } from './figure'
import { fitShapes } from './shop-fit'
import { cladding } from './architectural-finishes'

// Each reusable room is 4.2 m wide. Its origin is on the floor at the
// outside edge of the glazing. The back wall conceals the original shell.
const oak=0x996239, iron=0x242932, paper=0xe3c29a
function interior(style:number){
  const b=build()
  b.box([0x624c43,0x966f46,0x465762][style],0,1.43,-1.56,4.22,2.86,.06)
  b.box(0x604733,0,.038,-.8,4.24,.076,1.6)
  b.box(paper,0,2.81,-.8,4.24,.07,1.6)
  for(const s of [-1,1]){
    b.box(0x503f31,s*2.08,1.42,-.8,.06,2.84,1.6)
    if(style===0){
      // Working studio with a suspended linear light and task chairs.
      b.box(oak,s*.94,.79,-.89,1.77,.085,.75)
      b.box(iron,s*1.62,.43,-.93,.1,.72,.64)
      b.box(iron,s*.92,1.04,-1.01,.065,.44,.058)
      b.box(iron,s*.92,1.29,-.99,.91,.53,.061)
      b.box(s===1?0x92c6db:0x354a58,s*.92,1.29,-.951,.85,.47,.02)
      b.box(iron,s*.79,.52,-.41,.5,.096,.49)
      b.box(iron,s*.79,.78,-.19,.5,.51,.061)
      b.box(iron,s*.79,.29,-.41,.075,.5,.075)
      b.box(iron,s*1.22,2.53,-.74,.022,.57,.022)
    }else if(style===1){
      // Tatami dining room with a low table and paper pendants.
      b.box(0x843f29,s*1.06,.17,-.62,.69,.18,.64)
      b.box(oak,s*.48,.29,-.69,.11,.45,.62)
      b.add(new T.CylinderGeometry(.087,.054,.136,10),paper,s*.43,.592,-.68)
      b.box(iron,s*1.07,2.49,-.67,.022,.65,.022)
      b.add(new T.SphereGeometry(.235,12,8),0xffe7a8,s*1.07,2.03,-.67)
      b.box(oak,s*1.07,1.83,-.67,.26,.042,.26)
      for(let j=0;j<6;j++)b.box(oak,s*(j+.5)*.332,1.45,-1.49,.036,2.76,.04)
    }else{
      // Apartment lounge with curtains, sofa, coffee table and floor lamp.
      b.box(0xac8563,s*.66,.56,-1.24,1.29,.81,.32)
      b.box(0xc5a586,s*.66,.36,-.95,1.3,.42,.53)
      b.box(s===1?0x557779:0xa55431,s*.88,.78,-1,.43,.44,.21,s*.16)
      for(let j=0;j<(s>0?5:3);j++)b.box(0xccb59a,s*(1.99-j*.096),1.5,-.13,.106,2.66,.065+j%2*.09)
    }
  }
  if(style===0)b.box(0xfff6dc,0,2.29,-.74,2.79,.077,.14)
  else {
    b.box(oak,0,.48,-.58,1.45,.09,.66)
    if(style===2){
      b.box(iron,0,.27,-.54,.11,.46,.1)
      b.box(iron,-1.56,.97,-.86,.045,1.8,.045)
      b.add(new T.CylinderGeometry(.19,.29,.37,16),0xffdf9c,-1.56,1.73,-.86)
    }
  }
  const geometry=b.finish()
  const {color,position,normal}=geometry.attributes
  // Bake warm local light falloff into the kit. The exterior exposure
  // and trading hours are applied separately to each instance group.
  for(let i=0;i<color.count;i++){
    const x=position.getX(i),y=position.getY(i)
    const dx=style===2?x+1.56:style===1?Math.abs(x)-1.07:x*.45
    const dy=y-[2.29,2.03,1.73][style]
    const pool=1/(1+dx*dx+.57*dy*dy)
    const exposure=color.getX(i)>.93?2.8:(.36+1.18*pool)*(.74+.18*normal.getY(i)+.17*normal.getZ(i))
    color.setXYZ(i,color.getX(i)*exposure,color.getY(i)*exposure,color.getZ(i)*exposure)
  }
  const m=new T.MeshBasicMaterial({vertexColors:true})
  fitShapes.set(m,geometry)
  return m
}
const rooms=[0,1,2].map(interior)
export function lightRooms(day:number,open:boolean,power:number){
  rooms.forEach((m,i)=>m.color.setScalar(.085+day*.32+power*(1-.76*day)*(open||i===2?1.26:.18)))
}

type Put=(mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,
  yaw?:number,roll?:number,tint?:string)=>void
export function upperFloors(put:Put,u:number,style:number,glass:T.Material,green:T.Material,address:number){
  const {zinc,bronze,cedar,stone,brick}=cladding
  const wall=[brick,cedar,stone][style],trim=[zinc,bronze,zinc][style]
  const face=65.35
  for(let j=0;j<4;j++){
    const x=u+(j-1.5)*4.44
    put(wall,x,9.64,64.6,.32,9.27,1.79)
    put(trim,x,9.61,65.54,.096,9.22,.094)
  }
  for(let f=0;f<3;f++){
    const y=5.08+f*3.06
    put(wall,u,y,64.64,13.6,.34,1.84)
    put(trim,u,y+.13,65.61,13.71,.077,.28)
    for(const bay of [-1,0,1]){
      const x=u+bay*4.44
      // Resolve each tenancy from its address, independent of stream order.
      const variant=Math.abs(Math.imul(address+f*31+bay*67,0x45d9f3b)^(address>>>3))%101
      const occupied=variant%5!==0
      const tint=occupied?['#fff1da','#dceaff','#fffdfa','#efc899'][variant%4]:'#585d69'
      const tenant=variant%7===0?(style+1)%3:style
      put(rooms[tenant],x,y+.115,face,1,1,1,0,0,tint)
      if(!occupied || variant%3===0){
        const drop=occupied?.47+.16*(variant%6):1.93+.09*(variant%8)
        const shade=style===1?cedar:zinc
        for(let j=0;j<9;j++){
          put(shade,x,y+2.89-drop*(j+.5)/9,face-.043,4.08,drop/9-.012,.036)
        }
        put(trim,x,y+2.89-drop,face-.036,4.1,.049,.046)
      }
      put(glass,x,y+1.53,face+.018,4.15,2.73,1)
      put(trim,x,y+2.24,face+.059,4.15,.076,.091)
      for(const s of [-1,1])put(trim,x+s*.96,y+1.52,face+.057,.059,2.74,.089)
      if(style===0){
        for(let k=-3;k<=3;k++)put(zinc,x+k*.51,y+2.57,face+.062,.035,.57,.055)
        put(stone,x,y+.22,65.54,4.18,.113,.49)
      }else if(style===1){
        for(let k=0;k<8;k++)put(cedar,x+bay*.11+(k-3.5)*.164,y+1.56,65.62,.075,2.74,.28)
        put(cedar,x,y+2.87,65.86,4.44,.118,1.13)
        put(zinc,x,y+2.96,65.86,4.44,.067,1.23)
      }else{
        put(stone,x,y+.61,65.84,4.11,.56,.69)
        for(let k=-1;k<=1;k++)put(green,x+1.27*k,y+.98,65.84,1.48,.46+.13*Math.cos(k+bay+f),.72)
        put(bronze,x,y+1.28,66.19,4.14,.062,.067)
        for(let k=-2;k<=2;k++)put(bronze,x+k*.99,y+.91,66.19,.042,.74,.038)
      }
    }
  }
  put(wall,u,14.29,64.64,13.69,.41,1.9)
  put(trim,u,14.55,64.69,13.84,.126,2.14)
}
