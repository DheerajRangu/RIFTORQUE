import * as T from 'three'
import { receivesSun } from './lighting'
import { climate } from './climate'

// Measure the fibres in garment space. They turn with the sleeve instead
// of swimming across the jacket as the commuter walks.
export function woven(coat = false) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87 })
  receivesSun(mat)
  const light = mat.onBeforeCompile
  // The sleeve material shares this hook but has no injury attribute.
  mat.customProgramCacheKey = () => mat.onBeforeCompile.toString() + (coat ? 'coat' : 'sleeve')
  mat.onBeforeCompile = (s, renderer) => {
    light.call(mat, s, renderer)
    if (coat) {
      s.vertexShader =
        'attribute vec2 wound; varying vec2 injury;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        injury=wound;`,
        )
      s.fragmentShader =
        'varying vec2 injury;\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        if(injury.x>.001){
          vec2 site=vec2(clothPoint.x-injury.y*.104,clothPoint.y-.225);
          float detail=sin(site.x*143.+sin(site.y*108.))*sin(site.y*72.);
          float torn=length(site*vec2(1.18,.84))+.012*detail+.009*sin(site.x*60.);
          float stainStrength=(1.-smoothstep(.057,.147,torn))*injury.x;
          vec3 dried=mix(vec3(.057,.002,.003),vec3(.32,.011,.009),smoothstep(.0,.052,torn));
          diffuseColor.rgb=mix(diffuseColor.rgb,dried,stainStrength);
        }`,
        )
    }
    s.uniforms.dampCoat = climate.wetness
    s.vertexShader =
      'varying vec3 clothPoint;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
 vec3 garmentScale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 clothPoint=position*garmentScale;
 #include <project_vertex>`,
      )
    s.fragmentShader =
      'varying vec3 clothPoint;uniform float dampCoat;\n' +
      s.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
 #include <roughnessmap_fragment>
 vec2 fabricXY=vec2(clothPoint.x+.7*clothPoint.z,clothPoint.y);
 float grainSize=max(fwidth(fabricXY.x),fwidth(fabricXY.y));
 float weave=sin(dot(fabricXY,vec2(770.,935.)))*sin(dot(fabricXY,vec2(830.,-875.)));
 float wrinkle=sin(clothPoint.y*121.+sin(fabricXY.x*34.)*1.7+clothPoint.z*55.);
 float pleats=sin(fabricXY.x*98.+wrinkle*1.17);
 float foldWeight=1.-smoothstep(.01,.04,grainSize);
 float rainFilm=dampCoat*smoothstep(-.05,.42,clothPoint.y);
 diffuseColor.rgb*=1.-.16*rainFilm+foldWeight*(.064*wrinkle+.038*pleats)+.128*weave*(1.-smoothstep(.001,.004,grainSize));
 roughnessFactor-=.25*rainFilm;
 `,
      )
  }
  return mat
}
