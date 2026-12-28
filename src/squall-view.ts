import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { glow } from './car'
import * as T from 'three'
import { air, weather } from './forecast'
import { squall as s } from './squall'
import { mobile } from './mobile'

function turbulence() {
  let seed=401
  const data = Uint8Array.from({length:128*128},()=> (seed=seed*16807%2147483647)%256)
  const map=new T.DataTexture(data,128,128,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}
export function stormView(scene:T.Scene) {
  const root=new T.Group()
  root.name='Kasumi squall'
  root.visible=false
  scene.add(root)
  const time={value:0}, strength={value:0}, eye={value:new T.Vector3()}
  const junction={value:0}, heading={value:new T.Vector2()}, pulse={value:0}
  const uniforms={time,strength,eye,junction,heading,pulse,field:{value:turbulence()}}
  const field=`
    varying vec2 v;uniform float time,strength;uniform sampler2D field;
    float cloud(vec2 p){
      return .53*texture2D(field,p).r+.29*texture2D(field,p*2.1).r+
        .13*texture2D(field,p*4.5).r+.05*texture2D(field,p*9.).r;
    }`
  const funnel=new T.Mesh(new T.CylinderGeometry(1,1,1,48,42,true),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms,
    vertexShader:`
      varying vec2 v;uniform float time,strength;
      void main(){
        v=uv;
        float h=uv.y;
        vec3 p=position;
        float r=4.8+41.*h*h+6.*exp(-h*18.);
        p.xz*=r*(.91+.09*sin(uv.x*31.416+time*3.-h*14.))*(.5+.5*strength);
        p.x+=h*(19.+9.*sin(h*8.+time*.45));
        p.z+=h*11.*cos(time*.29+h*6.);
        p.y=h*136.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:field+`
      uniform float pulse;
      void main(){
        vec2 p=vec2(v.x+time*.19-v.y*.58,v.y*1.42-time*.098);
        float n=cloud(p+vec2(.058*cloud(p*.37),.0));
        float veil=(.49+.51*smoothstep(.23,.64,n))*(1.-smoothstep(.59,1.,v.y));
        float rim=.44+.33*sin(6.283*v.x)+.2*n;
        vec3 c=mix(vec3(.006,.009,.015),vec3(.29,.34,.42),rim*smoothstep(.31,.84,n)+.19*exp(-v.y*20.));
        c+=pulse*vec3(.21,.32,.51)*n*(.55+.45*cos(v.x*6.283));
        gl_FragColor=vec4(c,strength*veil*.94);
        #include <colorspace_fragment>
      }`
  }))
  funnel.frustumCulled=false
  // Fit three strips to the streets in one draw. The two side strips
  // use y=1 as a flag. Align their seam to the trunk's vertex spacing.
  const spacing = mobile ? 2 : 1
  const trunk = new T.PlaneGeometry(22,160,22/spacing,160/spacing).rotateX(-Math.PI/2)
  const wings = [-1,1].map(sign =>
    new T.PlaneGeometry(53,24,Math.ceil(53/spacing),24/spacing)
      .rotateX(-Math.PI/2).translate(sign*37.5,1,0))
  const water = mergeGeometries([trunk,...wings])
  water.boundingSphere = new T.Sphere(new T.Vector3(),115)
  const surge=new T.Mesh(water,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`
      varying vec2 v; varying float depth;
      uniform float time,strength,junction;
      void main(){
        vec3 p=position;
        if(p.y>.5) p.z+=floor(junction/${spacing}.+.5)*${spacing}.;
        float x=abs(p.x),outward=max(0.,x-9.);
        float mainFlow=(1.-smoothstep(9.,11.,x))*(1.-smoothstep(33.,49.,abs(p.z)));
        float side=(1.-smoothstep(9.,11.,abs(p.z-junction)))*(1.-smoothstep(32.,64.,x))
          *(1.-smoothstep(33.,49.,abs(p.z+.65*outward)))*(1.-smoothstep(53.,69.,abs(junction)));
        depth=strength*max(mainFlow,side*(1.-.008*outward));
        v=p.xz;
        float flow=mix(v.y,x,smoothstep(8.,16.,x));
        p.y=.038+depth*(.16+.043*sin(flow*1.4-time*4.+sin(v.x*1.8))+.019*cos(v.x+flow*4.-time*9.));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:field+`
      uniform vec3 eye; uniform vec2 heading; uniform float pulse;
      varying float depth;
      void main(){
        if(depth<.012)discard;
        float split=smoothstep(8.,16.,abs(v.x));
        vec2 flow=mix(v,vec2(v.y,abs(v.x)),split);
        float n=cloud(vec2(flow.x*.06,flow.y*.023-time*.095));
        float crest=smoothstep(.61,.86,n)+.58*(1.-smoothstep(.13,.46,depth))*n;
        float ripple=sin(flow.y*4.1+4.*n-time*9.+sin(flow.x*2.1+time));
        crest+=.25*smoothstep(.63,1.,ripple)*n;
        vec2 d=v-eye.xy;
        float behind=dot(d,heading), lateral=abs(dot(d,vec2(heading.y,-heading.x)));
        float trail=abs(lateral-(1.14+.31*max(0.,behind+1.6))+.4*(n-.5));
        float foam=(1.-smoothstep(.05,.61,trail))*smoothstep(-2.6,-1.5,behind)*(1.-smoothstep(1.,10.,behind));
        float bow=abs(length(vec2(lateral,behind+1.14))-1.33);
        float breakup=smoothstep(.25,.76,cloud(d*.17+vec2(0.,time*.23)));
        float wake=eye.z*max(foam*(.12+.93*breakup),(1.-smoothstep(.02,.46,bow))*(1.-smoothstep(-1.6,-.7,behind)));
        vec3 c=mix(vec3(.012,.043,.063),vec3(.52,.67,.74),clamp(crest+wake*(.42+n),0.,1.));
        c+=pulse*vec3(.34,.53,.79)*(.25+.75*n);
        gl_FragColor=vec4(c,smoothstep(.01,.29,depth)*strength*min(.89,.34+crest+wake));
        #include <colorspace_fragment>
      }`
  }))
  const chips=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.82}),mobile?58:108)
  chips.frustumCulled=false
  const pose=new T.Object3D()
  for(let i=0;i<chips.count;i++)chips.setColorAt(i,new T.Color([0x735139,0x544e49,0x282c32,0xa69f8a][i%4]))
  const bolts=new T.InstancedMesh(new T.CylinderGeometry(.16,.105,1,5),new T.MeshBasicMaterial({
    color:0xb9dfff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  }),132)
  bolts.frustumCulled=false
  bolts.visible=false
  const up=new T.Vector3(0,1,0),axis=new T.Vector3()
  function strike(){
    bolts.count=0
    const tip=new T.Vector3(s.x-8,0,s.z+14)
    impact.position.copy(tip)
    impact.position.y=.65
    function branch(start:T.Vector3,count:number,sign:number){
      let a=start
      for(let i=0;i<count;i++){
        const b=a.clone().add(new T.Vector3(Math.random()*6-3+sign*2,sign?1.8:3.1,Math.random()*6-3))
        axis.subVectors(b,a)
        pose.position.lerpVectors(a,b,.5)
        pose.scale.set(sign?.44:1,axis.length()+.09,sign?.44:1)
        pose.quaternion.setFromUnitVectors(up,axis.normalize())
        pose.updateMatrix()
        bolts.setMatrixAt(bolts.count++,pose.matrix)
        if(!sign && i%9===5)branch(b,6,i%2?1:-1)
        a=b
        if(!sign && i===57)bloom.position.copy(b)
      }
    }
    branch(tip,68,0)
    bolts.instanceMatrix.needsUpdate=true
  }
  const bloom=new T.Sprite(new T.SpriteMaterial({
    map:glow,color:0xb9d8ff,blending:T.AdditiveBlending,depthWrite:false,transparent:true,
  }))
  bloom.scale.set(154,97,1)
  const impact=new T.Sprite(new T.SpriteMaterial({
    map:glow,color:0x92caff,blending:T.AdditiveBlending,depthWrite:false,transparent:true,
  }))
  impact.scale.set(16,10,1)
  root.add(funnel,surge,chips,bolts,bloom,impact)
  let lastFlash=0
  return (p:T.Vector3,speed:number,flash:number,yaw=0)=>{
    root.visible=s.intensity>.005 && Math.hypot(p.x-s.x,p.z-s.z)<580
    if(!root.visible){lastFlash=flash;bolts.visible=false;return}
    junction.value=Math.round(s.waterZ/160)*160-s.waterZ
    const direction=speed<0?-1:1
    heading.value.set(direction*Math.sin(yaw),direction*Math.cos(yaw))
    pulse.value=weather.flash ? flash : 0
    time.value=air.time
    strength.value=s.intensity
    funnel.position.set(s.x,0,s.z)
    surge.position.set(s.x,0,s.waterZ)
    eye.value.set(p.x-s.x,p.z-s.waterZ,s.depth*Math.min(1,Math.abs(speed)/14))
    if(flash>lastFlash+.03 && weather.flash){strike();bolts.visible=true}
    if(flash<.018 || !weather.flash)bolts.visible=false
    bolts.material.opacity=Math.min(1,flash*3.2)*s.intensity
    impact.visible=bloom.visible=bolts.visible
    impact.material.opacity=bolts.material.opacity*.84
    bloom.material.opacity=bolts.material.opacity*.72
    lastFlash=flash
    for(let i=0;i<chips.count;i++){
      const t=air.time,h=(i*.618+t*.112)%1
      const r=5+4*Math.sin(i*67)**2+h*h*9
      const a=i*2.39+t*(2.3+.42*Math.sin(i))
      pose.position.set(s.x+Math.sin(a)*r+h*4,.4+50*h*h,s.z+Math.cos(a)*r)
      pose.rotation.set(a*2.4,i+t*5,3*a)
      pose.scale.set(.15+i%5*.18,.05,.09+i%3*.14).multiplyScalar(s.intensity*Math.min(1,h*15,(1-h)*12))
      pose.updateMatrix()
      chips.setMatrixAt(i,pose.matrix)
    }
    chips.instanceMatrix.needsUpdate=true
  }
}
