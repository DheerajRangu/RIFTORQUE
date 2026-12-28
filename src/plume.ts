import * as T from 'three'

// One repeatable density field shared by the smoke pool. Lighting follows
// density gradients, leaving a translucent rim on the turbulent lobes.
export function plumeTexture(){
  const size=192, pixels=new Uint8Array(size*size*4)
  let seed=915
  const field=Float32Array.from({length:65536},()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const sample=(x:number,y:number)=>field[(x&255)+((y&255)<<8)]
  const fade=(x:number)=>x*x*(3-2*x)
  function noise(x:number,y:number){
    const i=Math.floor(x),j=Math.floor(y),u=fade(x-i),v=fade(y-j)
    return (1-v)*((1-u)*sample(i,j)+u*sample(i+1,j))+v*((1-u)*sample(i,j+1)+u*sample(i+1,j+1))
  }
  const density=new Float32Array(size*size)
  for(let i=0;i<density.length;i++){
    const x=(i%size+.5)/size,y=(Math.floor(i/size)+.5)/size
    let billow=0
    for(let f=4;f<=128;f*=2)billow+=(noise(f*x,f*y)-.5)*2.2/f
    const r=Math.hypot(2*x-1,2*y-1)
    density[i]=(1-T.MathUtils.smoothstep(r-billow,.02,.93))*(1-T.MathUtils.smoothstep(r,.77,1))
  }
  for(let i=0;i<density.length;i++){
    const d=density[i],light=T.MathUtils.clamp(207-65*d+300*(d-(density[i-size]??0)),88,255)
    pixels.set([light,light,light,255*d],i*4)
  }
  const map=new T.DataTexture(pixels,size,size)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}
