import {glow} from './car'
import * as T from 'three'

// Split the surface along the boundaries between irregular mineral cells.
// All duplicate vertices on a seam get the same displacement.
function crust(){
  const geo=new T.IcosahedronGeometry(1,15)
  const vertices=geo.attributes.position
  const color=new T.BufferAttribute(new Float32Array(vertices.count*3),3)
  const cells=Array.from({length:38},(_,i)=>new T.Vector3().setFromSphericalCoords(1,Math.acos(1-2*(i+.5)/38),i*2.39996))
  const v=new T.Vector3()
  for(let i=0;i<vertices.count;i++){
    v.fromBufferAttribute(vertices,i)
    let a=3,b=3
    for(const cell of cells){
      const d=v.distanceToSquared(cell)
      if(d<a){b=a;a=d}else if(d<b)b=d
    }
    const heat=Math.exp(-95*(b-a))
    const grit=Math.sin(13*v.x+4*v.y)*Math.sin(15*v.z-4*v.x)
    v.multiplyScalar(1+.07*grit+.08*Math.sin(v.x*5+v.y*3)-.12*heat)
    vertices.setXYZ(i,v.x,v.y,v.z)
    color.setXYZ(i,.065+.035*grit+heat*3,.024+heat*.46,.017+heat*.03)
  }
  geo.setAttribute('color',color)
  geo.computeVertexNormals()
  return geo
}
let surface:ReturnType<typeof crust>|undefined
let noise:T.DataTexture|undefined
function field(){
  let seed=31
  const map=new T.DataTexture(Uint8Array.from({length:128*128},()=> (seed=seed*16807%2147483647)%256),128,128,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

// Instanced camera-facing puffs. Matrix scale encodes radius, heat and opacity.
export function plume(count:number){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{field:{value:noise??=field()},age:{value:0}},
    vertexShader:`
      varying vec2 st;
      varying vec3 info;
      void main(){
        st=uv*2.-1.;
        info=vec3(instanceMatrix[1].y,instanceMatrix[2].z,float(gl_InstanceID));
        vec4 p=modelViewMatrix*instanceMatrix[3];
        p.xy+=st*instanceMatrix[0].x;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D field;
      uniform float age;
      varying vec2 st;
      varying vec3 info;
      void main(){
        vec2 q=st*.034+vec2(info.z*.217,-age*.085);
        float n=.5*texture2D(field,q).r+.28*texture2D(field,q*2.1).r+
          .15*texture2D(field,q*4.3).r+.07*texture2D(field,q*9.).r;
        float r=length(st);
        float smoke=1.-smoothstep(.08,.95,r+.85*(.5-n));
        float hot=info.x*(1.43-r*.77+n-.55);
        vec3 c=mix(vec3(.023,.021,.021),vec3(.20,.16,.13),n);
        c=mix(c,vec3(1.45,.095,.008),smoothstep(.22,.69,hot));
        c=mix(c,vec3(2.,1.15,.38),smoothstep(.68,1.32,hot));
        gl_FragColor=vec4(c,smoke*info.y);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),material,count)
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const m=new T.Matrix4()
  return {mesh,put(i:number,x:number,y:number,z:number,r:number,heat:number,opacity:number){
    m.makeScale(r,heat,opacity).setPosition(x,y,z)
    mesh.setMatrixAt(i,m)
  },commit(t:number){
    material.uniforms.age.value=t
    mesh.instanceMatrix.needsUpdate=true
  }}
}
export function bolide(){
  const root=new T.Group()
  const stone=new T.Mesh(surface??=crust(),new T.MeshStandardMaterial({
    vertexColors:true,roughness:.92,emissive:0xff440b,emissiveMap:null,
    emissiveIntensity:.052,flatShading:true
  }))
  const wake=plume(31)
  const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff902b,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending}))
  halo.scale.set(9,9,1)
  root.add(stone,wake.mesh,halo)
  return {root,animate(t:number,axis:T.Vector3,r:number){
    root.scale.setScalar(r)
    halo.material.opacity=.79+.13*Math.sin(t*23)
    stone.rotation.set(t*2.4,t*3.6,.43)
    for(let i=0;i<31;i++){
      const u=(30-i)/30
      const d=.5+u*15
      const offset=Math.sin(i*9+t*11)*(.16+u*.65)
      wake.put(i,axis.x*d+offset,axis.y*d,axis.z*d+Math.cos(i*7+t*9)*.44,
        1.12+u*1.36+.23*Math.sin(i*8+t*11),1.38*Math.exp(-u*3.6),.94*(1-u))
    }
    wake.commit(t)
  }}
}
