import { rainSurface } from './rain-surface'
import * as T from 'three'
import { climate } from './climate'

// One instance per street lamp, in the same demolition batch as its mast.
// A world-space footprint and a camera-facing section through the mist share
// the lamp's colour, intensity, range and depth testing.
export function lampLight() {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1, -1,-1,2, 1,-1,2, -1,1,2, 1,1,2],
      3,
    ),
  )
  geometry.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 8, 9, 10, 9, 11, 10])
  const power = { value: 1 }
  const mat = new T.ShaderMaterial({
    uniforms: { ...climate, power, rainTile: { value: rainSurface() } },
    side: T.DoubleSide,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    forceSinglePass: true,
    vertexShader: `
      uniform vec4 conditions;
      uniform float precipitation, power, cityDensity, wetness, reflections;
      varying vec3 coord,light; varying vec2 ground;
      void main(){
        vec3 lamp=instanceMatrix[3].xyz;
        vec3 v=cameraPosition-lamp;
        float dist=length(v);
        float humid=clamp(conditions.w+precipitation*.76,0.,1.);
        float on=power*(1.-smoothstep(.09,.77,conditions.x*(1.-conditions.z*.9)));
        float transmission=exp(-cityDensity*cityDensity*dist*dist);
        coord=position;ground=vec2(0.);
        if(on<.015 || dist>147. || lamp.y<8.4 || length(instanceMatrix[1].xyz)<.91){
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        float side=step(.5,abs(instanceMatrix[2].x));
        light=mix(vec3(1.,.66,.36),vec3(.54,.78,1.),side)*transmission*on*(1.-smoothstep(96.,147.,dist));
        vec3 pos;
        // The virtual lamp below the street determines the specular footprint.
        // Its elongated axis tracks the viewer, even during a camera orbit.
        if(position.z>1.5){
          float h=cameraPosition.y;
          if(h<.2 || h>12. || wetness*reflections<.02 || dist>82.){
            gl_Position=vec4(2.,2.,2.,1.);
            return;
          }
          vec2 axis=normalize(v.xz+vec2(.001));
          vec2 center=lamp.xz+v.xz*lamp.y/(h+lamp.y);
          ground=center+vec2(axis.y,-axis.x)*position.x*.62
                       +axis*position.y*min(5.,dist*.105);
          pos=vec3(ground.x,.027,ground.y);
          light*=wetness*reflections*(1.-smoothstep(48.,82.,dist));
        }else if(position.z<.5){
          pos=(instanceMatrix*vec4(position.x*8.,0.,position.y*5.5+.76,1.)).xyz;
          pos.y=.017;
        }else{
          vec2 tangent=normalize(vec2(v.z,-v.x)+vec2(.0001));
          pos=lamp+vec3(tangent.x*position.x*3.9,position.y*5.06-3.62,tangent.y*position.x*3.9);
          light*=smoothstep(2.,7.,dist)*(1.-smoothstep(.65,.97,abs(v.y)/max(dist,.01)));
          light*=.16+1.14*humid;
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader: `
      uniform float wetness,waterLevel;
      uniform sampler2D rainTile;
      varying vec3 coord,light; varying vec2 ground;
      void main(){
        vec2 uv=coord.xy;
        float energy;
        if(coord.z>1.5){
          // Share the asphalt slopes and filtered mip levels with the road.
          // At grazing angles, many virtual lamps converge on the lens.
          vec4 grit=texture2D(rainTile,ground*.25);
          float grain=clamp(grit.b+.8*(grit.a-.7),.0,1.);
          float transverse=uv.x+(grit.r-.5)*(.51-.23*waterLevel);
          float falloff=max(0.,1.-dot(uv,uv));
          float nearFade=smoothstep(.13,1.42,distance(ground,cameraPosition.xz));
          energy=.47*falloff*falloff*(.22+grain)*exp(-12.*transverse*transverse)*mix(.12,1.,nearFade);
        }else if(coord.z<.5){
          float d=dot(uv,uv);
          energy=(.104-.037*wetness)*max(0.,1.-d)/(1.+3.8*d);
        }else{
          float h=.715-uv.y;
          float cone=uv.x/(.044+.49*max(h,0.));
          float radius=length(vec2(uv.x,(uv.y-.715)*1.3));
          float beam=exp(-2.78*cone*cone)*smoothstep(.0,.14,h)*(1.-smoothstep(.35,1.71,h));
          energy=.095*beam+.48*exp(-radius*14.)+.069*exp(-radius*4.);
        }
        gl_FragColor=vec4(light*energy,1.);
        #include <colorspace_fragment>
      }`,
  })
  return { geometry, mat, power }
}
