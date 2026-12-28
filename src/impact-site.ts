import {glow} from './car'
import * as T from 'three'
import {bolide,plume} from './bolide'

export function impactSite(g:T.Group,side:number,index:number){
  const rock=bolide(),cloud=plume(36)
  const axis=new T.Vector3(side*(.65+.15*(index%3)),1,-.25).normalize()
  const fragments=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({
    color:0x34221c,roughness:1,flatShading:true
  }),72)
  fragments.frustumCulled=false
  const chunk=new T.Object3D()
  const scorch=new T.Mesh(new T.PlaneGeometry(17,17),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{age:{value:0}},
    vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float age;
      void main(){
        float a=atan(p.y,p.x),r=length(p);
        float d=r+.022*sin(11.*a)+.032*cos(19.*a)+.018*sin(38.*a);
        float split=abs(sin(a*12.+sin(r*26.)*.34+sin(r*59.)*.18));
        float lava=(1.-smoothstep(.0,.11,split))*(1.-smoothstep(.24,.55,d));
        float glow=exp(-abs(d-.31)*17.)+.45*exp(-d*5.);
        float hot=exp(-max(age,0.)*.58);
        vec3 c=vec3(.013,.009,.008)+vec3(1.5,.24,.014)*(lava+glow*hot);
        float fade=1.-smoothstep(.38,.83,d);
        if(age<0.){
          c=vec3(1.,.23,.02);
          fade=.4*exp(-r*3.)+.85*exp(-abs(r-.5)*80.);
        }
        gl_FragColor=vec4(c,fade);
        #include <colorspace_fragment>
      }`
  }))
  scorch.rotation.x=-Math.PI/2
  const wave=new T.Mesh(new T.RingGeometry(.91,1,56),new T.MeshBasicMaterial({
    color:0xffcba2,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }))
  wave.rotation.x=-Math.PI/2
  wave.position.y=.15
  const light=new T.Mesh(new T.PlaneGeometry(24,42),new T.MeshBasicMaterial({
    map:glow,color:0xff6721,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }))
  light.rotation.x=-Math.PI/2
  light.position.set(0,.025,3)
  light.renderOrder=1
  const flash=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffad45,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending}))
  flash.position.y=2
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  g.add(light,flash)
  g.add(rock.root,scorch,cloud.mesh,wave,fragments)
  return (t:number)=>{
    light.material.opacity=t<0?.65*Math.exp(t*3):.82*Math.exp(-t*1.7)
    flash.visible=t>=0 && t<.65 && !reduced.matches
    if(flash.visible){
      flash.scale.set(25+t*24,18+t*19,1)
      flash.material.opacity=Math.exp(-t*6)
    }
    rock.root.visible=t<0
    fragments.visible=t>=0
    cloud.mesh.visible=t>=0&&t<6
    wave.visible=t>=0&&t<.56
    scorch.material.uniforms.age.value=t
    if(t<0){
      rock.root.position.copy(axis).multiplyScalar(-t*(42+6*t))
      rock.root.position.y+=1.45
      rock.animate(t,axis,2.85)
      return
    }
    wave.scale.setScalar(2+t*56)
    wave.material.opacity=.56*(1-t/.56)
    for(let i=0;i<72;i++){
      const a=i*2.39996,h=(i*13%23)/23
      const rim=i<32
      const speed=3+h*10
      const flight=Math.min(t,speed/4.905)
      const r=rim?2.35+h:1+flight*(2+(i%8))
      const y=rim?0:Math.max(0,flight*(speed-4.905*flight))
      chunk.position.set(r*Math.sin(a),y,r*Math.cos(a))
      chunk.rotation.set(flight*6+a,.38*i,flight*7)
      const size=rim?.42+.45*h:.08+.32*h
      chunk.scale.set(size,size*.67,size*.8)
      chunk.updateMatrix()
      fragments.setMatrixAt(i,chunk.matrix)
    }
    fragments.instanceMatrix.needsUpdate=true
    if(!cloud.mesh.visible)return
    for(let i=0;i<36;i++){
      const a=i*2.4
      if(i<16){
        const r=1+13*t
        cloud.put(i,r*Math.sin(a),.5+t*2,r*Math.cos(a),1.2+3*t,.19,.55*Math.max(0,1-t))
      }else{
        const u=(i-16)/20,age=Math.min(t,u*1.8)
        cloud.put(i,Math.sin(a)*1.65+age*1.8,.49+age*6,Math.cos(a)*1.72,
          1.1+age*2.15,1.42*Math.exp(-age*3.5)+.72*Math.exp(-t*6),
          Math.min(1,t*12+.38)*Math.min(.84,Math.max(0,6-t))*(1-u))
      }
    }
    cloud.commit(t)
  }
}
