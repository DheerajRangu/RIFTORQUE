import * as T from 'three'
import { localPaint } from './lighting'
import { climate } from './climate'

// The street probe renders layer 3 only. Patrol cars receive it on layers 0/2.
export function patrolFinish(mat:T.MeshStandardMaterial, glass:boolean, marked:boolean){
  mat.customProgramCacheKey=()=>glass?'patrol-glass':marked?'patrol-livery':'patrol-interceptor'
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,localPaint,{coatRain:climate.coat})
    s.vertexShader='varying vec3 panel;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npanel=position;')
    s.fragmentShader='varying vec3 panel;uniform samplerCube streetMap; uniform float streetGloss,coatRain;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        ${marked&&!glass?`
        float doors = smoothstep(.86,.92,abs(panel.x))*(1.-smoothstep(.99,1.01,abs(panel.z-.035+.13*(panel.y-.5))));
        float belt=panel.y-.03*panel.z;
        float white=doors*smoothstep(.22,.23,belt)*(1.-smoothstep(.78,.79,belt));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.92,.97),white);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.015,.036,.073),white*(1.-smoothstep(.044,.049,abs(belt-.31))));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.49,.064),doors*(1.-smoothstep(.008,.012,abs(belt-.377))));
        `:''}`)
      .replace('#include <opaque_fragment>',`
        vec3 viewDir=normalize(vViewPosition);
        vec3 ray=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
        vec2 grain=vec2(panel.x+panel.y*.67,panel.z+panel.y*.73)*60.;
        float fleck=fract(52.982*fract(dot(floor(grain),vec2(.06711,.00583))));
        float bead=coatRain*step(.57,fleck)*(1.-smoothstep(.04,.21,length(fract(grain)-.5)))*(1.-smoothstep(.42,1.3,length(fwidth(grain))));
        vec3 reflected=textureCube(streetMap,normalize(ray+bead*.27)).rgb;
        float grazing=pow(1.-clamp(dot(normal,viewDir),0.,1.),3.);
        outgoingLight+=reflected*streetGloss*(${glass?'.16':'.095'}+.31*grazing+.13*bead);
        outgoingLight+=vec3(.64,.78,1.)*pow(max(0.,1.-abs(ray.y-.42)),20.)*.14;
        outgoingLight+=vec3(.8,.92,1.)*bead*.035;
        #include <opaque_fragment>`)
  }
}
