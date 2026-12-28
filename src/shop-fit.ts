import * as T from 'three'
import { shopWall } from './surfaces'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// One reusable display per shop type. Coordinates are metres relative to
// the pane, with a clear central aisle for a vehicle breaking through.
function fit(kind: number) {
  const parts: T.BufferGeometry[] = []
  const oak = 0xb67543, iron = 0x253038, bone = 0xf4e4c4, teal = 0x225653
  function piece(g: T.BufferGeometry, color: number, x: number, y: number, z: number) {
    g.translate(x,y,z)
    const rgb = new T.Color(color)
    const n = g.attributes.position.count
    const colors = new T.BufferAttribute(new Float32Array(n*3),3)
    for (let j=0;j<n;j++) {
      const top = g.attributes.normal.getY(j)
      const k = (.79+.19*top)*(.69+.31*Math.min(1,g.attributes.position.getY(j)))
      colors.setXYZ(j,rgb.r*k,rgb.g*k,rgb.b*k)
    }
    g.setAttribute('color',colors)
    parts.push(g)
  }
  function box(c:number,x:number,y:number,z:number,w:number,h:number,d:number){
    const g = new T.BoxGeometry(w,h,d)
    if(kind===1) g.attributes.uv.array.fill(0)
    piece(g,c,x,y,z)
  }
  function round(c:number,x:number,y:number,z:number,r:number,h:number){
    piece(new T.CylinderGeometry(r,r,h,10),c,x,y,z)
  }
  if(kind===0 || kind===2){
    box(kind===0?oak:teal,0,.73,-1.24,4.29,.94,.55)
    box(iron,0,.34,-1.22,4.32,.16,.58)
    box(kind===0?bone:oak,0,1.24,-1.21,4.4,.094,.69)
    for(let i=-1;i<=1;i++){
      const x=i*1.29
      round(iron,x,.55,-.52,.054,.58)
      round(iron,x,.29,-.52,.203,.06)
      round(kind===0?0xa63218:oak,x,.864,-.52,.22,.088)
      round(bone,x,1.36,-1.14,.078,.142)
      round(iron,x,2.99,-1.14,.014,1.25)
      piece(new T.CylinderGeometry(.066,.24,.26,12),kind===0?0xa72c12:iron,x,2.41,-1.14)
      round(0xffdea2,x,2.28,-1.14,.19,.04)
    }
  }else if(kind===1){
    box(iron,0,.81,-1,4.16,1.12,.14)
    for(let j=0;j<3;j++){
      const y=.33+j*.36
      box(bone,0,y,-.81,4.19,.066,.54)
      // Map a different stocked bay onto each raised shelf.
      const goods = new T.BoxGeometry(4.07,.295,.28)
      const uv = goods.attributes.uv
      for(let i=0;i<uv.count;i++) uv.setXY(i,.402+uv.getX(i)*.585,.508+j*.045+uv.getY(i)*.043)
      piece(goods,0xffffff,0,y+.18,-.762)
    }
  }else{
    for(let i=-1;i<=1;i++){
      const h=.7+.33*Math.cos(i*2)
      box(iron,i*1.33,.26+h/2,-1,1.18,h,.81)
      box(oak,i*1.33,.28+h,-1,1.19,.055,.83)
      for(let j=0;j<=i+1;j++){
        box(j%2?bone:0xc14f24,i*1.33,.43+h+j*.24,-1,.59,.226,.41)
        box(iron,i*1.33,.51+h+j*.24,-1,.606,.045,.43)
      }
    }
  }
  // Keep all merchandise in the same breakable display as its glass pane.
  // Frame the recessed window with a header and a ceiling wash.
  box(iron,0,3.62,-1,4.59,.14,2)
  box(0xffeed5,0,3.53,-.54,4.24,.032,.19)
  for(const side of [-1,1])box(iron,side*2.26,1.89,-.25,.063,3.34,.43)
  if(kind===0 || kind===2){
    for(const x of [-1.29,0,1.29]){
      if(kind===0){
        piece(new T.CylinderGeometry(.18,.086,.117,10),bone,x+.32,1.35,-1.2)
        round(0x76270f,x+.32,1.41,-1.2,.16,.01)
        box(oak,x+.32,1.434,-1.19,.41,.012,.026)
      }else{
        round(iron,x+.23,1.315,-1.18,.14,.017)
        round(bone,x+.23,1.389,-1.18,.081,.134)
        round(0x48220c,x+.23,1.458,-1.18,.073,.008)
      }
    }
    box(oak,0,1.94,-1.85,4.21,.082,.29)
    for(let i=0;i<11;i++){
      const h=.18+.12*Math.sin(i*2.7)**2
      round([teal,0xc16c36,bone,0x492b24][i%4],i*.36-1.8,1.98+h*.5,-1.85,.082,h)
    }
  }else if(kind===1){
    for(let i=-2;i<=2;i++){
      box(iron,i*.83,1.86,-.48,.042,2.73,.06)
      box(0xfff1c4,i*.83+.032,1.86,-.48,.019,2.67,.038)
    }
    box(0x254046,0,3.09,-.7,4.21,.27,.38)
  }else{
    for(const x of [-1.35,0,1.35]){
      box(iron,x,2.59,-.78,.39,.072,.24)
      box(0xffdaa9,x,2.546,-.78,.28,.018,.17)
      box(iron,x,3.08,-.78,.041,.94,.041)
    }
  }
  const mat = new T.MeshBasicMaterial({vertexColors:true})
  if(kind===1){
    // Shelf frames use their own paint. Only the merchandise samples the atlas.
    mat.map=shopWall
    mat.onBeforeCompile = shader => {
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        'if(vMapUv.x>.1) diffuseColor*=texture2D(map,vMapUv);')
    }
    mat.customProgramCacheKey=()=> 'retail-goods'
  }
  return {mat,geometry:mergeGeometries(parts)}
}
export const fittings = [0,1,2,3].map(fit)
export const fitShapes = new Map<T.Material,T.BufferGeometry>(fittings.map(f=>[f.mat,f.geometry]))

// Project a soft spill across the footpath, interrupted by window frames.
const spillGeometry = new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
export const spill = new T.ShaderMaterial({
  transparent:true, depthWrite:false, blending:T.AdditiveBlending,
  uniforms:{lightScale:{value:1},openShop:{value:1}},
  vertexShader:`
    varying vec2 patchPosition;
    varying vec2 st;
    varying vec3 ink;
    void main(){
      st=uv;
      patchPosition=(modelMatrix*instanceMatrix*vec4(position,1.)).xz;
      ink=instanceColor;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec2 patchPosition;
    varying vec2 st;
    varying vec3 ink;
    uniform float lightScale,openShop;
    void main(){
      if(abs(abs(patchPosition.x)-14.)<1.14 && abs(patchPosition.y-18.3)<2.09)discard;
      float edge=smoothstep(0.,.14,min(st.x,1.-st.x));
      float column=abs(fract(st.x*3.)-.5);
      float visibility=1.-.78*smoothstep(.39,.5,column)*st.y;
      float energy=lightScale*edge*st.y*st.y*visibility;
      if(ink.b>ink.r)energy*=openShop;
      gl_FragColor=vec4(ink*energy,1.);
      #include <colorspace_fragment>
    }`,
})
fitShapes.set(spill,spillGeometry)
