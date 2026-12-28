// The renderer and Rapier consume the same local plan. Dimensions in metres,
// positive yaw turns local +Z towards +X. The existing shops own the first 14 m.
type Finish = 'glass'|'stone'|'zinc'|'bronze'|'cedar'|'light'|'leaves'|'plant'|'screen'|'pergola'|'gateSign'|'gardenSign'|'hotelSign'
type Part = {finish:Finish,x:number,y:number,z:number,w:number,h:number,d:number,yaw:number,roll:number,solid:boolean,detail:boolean}

function design(site:'gate'|'helix'|'garden'|'marina'){
  const parts:Part[]=[]
  function piece(finish:Finish,x:number,y:number,z:number,w:number,h:number,d:number,
    yaw=0,roll=0,solid=false,detail=false){
    parts.push({finish,x,y,z,w,h,d,yaw,roll,solid,detail})
  }
  function shell(x:number,z:number,base:number,top:number,w:number,d:number,yaw=0){
    piece('glass',x,(base+top)/2,z,w,top-base,d,yaw,0,true)
  }
  function slab(finish:Finish,x:number,z:number,y:number,w:number,d:number,h=.32,yaw=0){
    piece(finish,x,y,z,w,h,d,yaw,0,true)
  }
  function planter(x:number,y:number,z:number,w:number,yaw=0){
    piece('stone',x,y+.32,z,w,.64,1.14,yaw)
    for(let i=-2;i<=2;i++){
      const t=i*w*.18
      piece('leaves',x+t*Math.cos(yaw),y+.93,z-t*Math.sin(yaw),
        w*.29,1.03+.38*Math.sin(i*7+x+z),1.29,yaw)
    }
  }
  const signs=[-1,1]
  if(site==='gate'){
    // Two bronze-edged blades. The lower and upper transfer floors span
    // the opening, leaving a clear east-west approach on both levels.
    shell(0,0,14,39,32,36)
    for(const s of signs){
      const z=s*12.25, top=s===1?124.8:140.4
      shell(0,z,39,top,28,11.5)
      slab('zinc',0,z,top,29,12.3,.62)
      shell(0,z,top,top+3.9,19,8.1)
      slab('bronze',0,z,top+3.9,20,8.8,.31)
      for(const k of signs){
        piece('bronze',k*14.17,(top+39)/2,z+s*5.68,.74,top-39,.86)
        piece('zinc',k*14.12,(top+39)/2,z-s*5.66,.52,top-39,.52)
        // Outboard diagonal bracing lands on four-storey transfer nodes.
        for(let j=0;j<Math.floor((top-39)/15.6);j++){
          const angle=(j%2?1:-1)*Math.atan2(10.6,15.6)
          piece('bronze',k*14.51,46.8+j*15.6,z,.42,Math.hypot(10.6,15.6),.49,Math.PI/2,angle)
          piece('zinc',k*14.59,39+j*15.6,z, .61,.54,11.6)
        }
        for(let i=-4;i<=4;i++){
          piece('bronze',i*3.06,(top+39)/2,z+k*5.87,.13,top-39,.39,0,0,false,true)
        }
      }
      for(let y=42.9;y<top-.5;y+=3.9)piece('zinc',0,y,z,28.36,.15,11.88)
    }
    for(const y of [39,78,113.1]){
      shell(0,0,y,y+7.8,20,13)
      for(const side of signs){
        // Maintenance rails and inset planters leave the central route open.
        piece('zinc',side*10.44,y+9.13,0,.068,.068,12.92)
        for(let j=-4;j<=4;j++)
          piece('zinc',side*10.44,y+8.58,j*1.57,.046,1.08,.049)
        for(let j=-3;j<=3;j++){
          piece('zinc',j*2.8,y-.31,side*3.25,.19,.12,6.48)
          piece('light',j*2.8,y-.38,side*3.25,.059,.024,4.74)
        }
        planter(0,y+8.065,side*5.77,17)
        if(y===78)piece('gateSign',side*10.30,y+6.53,0,11.74,1.47,.14,side*Math.PI/2)
      }
      for(const k of [0,7.8]){
        slab('bronze',0,0,y+k,21.3,13,.53)
        for(const s of signs)piece('light',10.68*s,y+k-.08,0,.06,.086,12.9)
      }
      for(const s of signs)for(let i=-4;i<=4;i++)
        piece('zinc',10.13*s,y+3.9,i*1.44,.22,7.8,.083)
    }
    for(let y=15.6;y<39;y+=3.9)piece('bronze',0,y,0,32.8,.23,36.5)
    for(const s of signs){
      planter(s*13,39,0,10,Math.PI/2)
      for(let j=-5;j<=5;j++)piece('zinc',s*16.27,26.5,j*3.39,.62,25,.14)
    }
  }else if(site==='helix'){
    // A tapered stack of rotated floor plates around a stationary service core.
    for(let i=0;i<42;i++){
      const t=i/41, a=1.44*t, y=15.6+3.9*i
      const w=27.5-4*t-3.4*Math.sin(Math.PI*t),d=w*.84
      shell(0,0,y,y+3.9,w,d,a)
      slab('stone',0,0,y,w+1.53,d+1.53,.33,a)
      piece('zinc',0,y+.24,0,w+1.32,.17,d+1.32,a)
      const c=Math.cos(a),s=Math.sin(a)
      for(const side of signs){
        for(let k=-3;k<=3;k++){
          const u=w*k/6,v=side*(d*.5+.11)
          piece('zinc',c*u+s*v,y+1.95,c*v-s*u,.134,3.9,.31,a)
        }
        if(i%7===6){
          piece('light',side*s*(d*.5+.79),y,side*c*(d*.5+.79),w+.88,.085,.038,a)
          planter(side*c*(w*.5+.34),y+.17,-side*s*(w*.5+.34),d*.69,a+Math.PI/2)
        }
      }
    }
    shell(0,0,14,15.6,29,25)
    slab('stone',0,0,179.4,25,21.5,.6,1.44)
    shell(0,0,179.7,183.6,14,13,1.44)
    slab('zinc',0,0,183.6,15,14,.34,1.44)
    for(const k of signs)piece('plant',k*3,183.77,0,1,1,1)
    piece('zinc',0,188,0,.23,9,.23)
    piece('light',0,192.6,0,.32,.32,.32)
  }else if(site==='garden'){
    // Kasumi's stepped gallery. Deep cedar eaves shade a stone colonnade.
    for(let i=0;i<4;i++){
      const y=14+7.8*i,w=32-5*i,d=31-4*i, x=-1.46*i,z=1.21*i
      shell(x,z,y,y+7.8,w,d)
      slab('stone',x,z,y+.24,w+6,d+6,.48)
      for(const k of signs){
        piece('screen',x+k*(w/2+.39),y+4,z,d/4,1,1,k*Math.PI/2)
        for(const j of [-1,1]){
          piece('cedar',x+w*j*.235,y+4,z+k*(d/2+.21),.125,6.54,.45)
          piece('bronze',x+w*j*.235,y+3.43,z+k*(d/2+.51),w*.454,.126,.19)
        }
        for(const j of [-1,0,1]){
          planter(x+w*j*.33,y+.48,z+k*(d/2+2.26),w*.29)
          piece('stone',x+j*w*.43,y+3.9,z+k*(d/2+1.4),.72,7.8,.78)
        }
        planter(x+k*(w/2+2.12),y+.48,z,d*.74,Math.PI/2)
        piece('light',x,y+7.01,z+k*(d/2+1.33),w,.068,.12)
      }
      slab('cedar',x,z,y+7.32,w+5.1,d+5.1,.38)
      slab('zinc',x,z,y+7.69,w+5.64,d+5.64,.27)
    }
    piece('gardenSign',18.66,21.32,0,12,1.5,.12,Math.PI/2)
    piece('pergola',-4,45.35,4,1,1,1)
    for(const s of signs)planter(-4,45.35,4+s*8,14)
  }else{
    // Staggered suites and wind screens overlooking the water.
    for(let i=0;i<8;i++){
      const y=14+3.9*i, w=32-i*1.9, x=i*.61, z=Math.sin(i*.86)*2.3
      shell(x,z,y,y+3.9,w,27)
      slab('stone',x,z,y,w+5.54,31,.37)
      for(const s of signs){
        piece('cedar',x,y+.28,z+s*15.37,w+5.42,.19,.18)
        piece('zinc',x,y+1.24,z+s*15.37,w+5.42,.07,.068)
        for(let j=-6;j<=6;j++)
          piece('zinc',x+j*(w+5.36)/12,y+.73,z+s*15.37,.055,1.04,.058,0,0,false,true)
        for(const j of [-1,1])
          planter(x+s*(w/2+2),y+.185,z+j*10.88,7.76,Math.PI/2)
        for(const j of [-1,0,1]){
          piece('cedar',x+s*(w/2+1.04),y+1.95,z+j*7.52,2.15,3.9,.13)
          piece('zinc',x+s*(w/2+2.51),y+.67,z+j*7.52,.056,1,.07)
        }
        piece('bronze',x+s*(w/2+2.51),y+1.19,z,.092,.08,30.77)
      }
    }
    piece('hotelSign',-18.9,18.04,2.3,11,1.38,.136,-Math.PI/2)
    piece('zinc',-18.11,18.05,2.3,1.45,1.46,11.12)
    slab('stone',4.27,0,45.2,23,31,.48)
    piece('pergola',4,45.44,7,1,1,1)
    piece('plant',6,45.44,-7,1,1,1)
    planter(-5,45.44,0,26,Math.PI/2)
  }
  return parts
}
const sites=new Map([
  ['38:38',design('gate')],['80:80',design('helix')],
  ['-38:38',design('garden')],['518:38',design('marina')]
])
export function signature(x:number,z:number){return sites.get(x+':'+z)}
