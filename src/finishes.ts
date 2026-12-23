import { towersMap } from './surfaces'
import { localPaint } from './lighting'
import * as T from 'three'
import { climate } from './climate'

// Procedural aggregate and fine joints in the piers and sidewalk slabs.
export function masonry(color: string) {
  const mat = new T.MeshStandardMaterial({ color, roughness: 0.78 })
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 point;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
    vec4 localPos=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     localPos=instanceMatrix*localPos;
    #endif
    point=(modelMatrix*localPos).xyz;
    #include <project_vertex>`,
      )
    s.fragmentShader =
      'varying vec3 point;uniform float wetness;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec3 v=point*vec3(1.,1.2,1.);
    vec3 tile=fract(v*.42);
    vec3 f=fract(floor(point*82.)*.1031);
    f+=dot(f,f.yzx+33.33);
    float speckle=fract((f.x+f.y)*f.z);
    float seam=min(tile.y,min(tile.x,tile.z));
    diffuseColor.rgb*=mix(1.,.74+speckle*.36-.24*step(seam,.009),1.-smoothstep(8.,44.,distance(cameraPosition,point)));
    diffuseColor.rgb*=1.-.18*wetness;
    `,
      )
    s.uniforms.wetness = climate.wetness
  }
  return mat
}
export function facade(mat: T.MeshBasicMaterial) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.skyline = { value: towersMap }
    Object.assign(s.uniforms, climate)
    const vary = 'varying vec3 wallPos,wallNormal;varying float seed;\n'
    s.vertexShader =
      vary +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
    mat4 building=modelMatrix;
    #ifdef USE_INSTANCING
      building*=instanceMatrix;
    #endif
    wallPos=(building*vec4(position,1.)).xyz;
    wallNormal=normalize(mat3(building)*normal);
    seed=fract(dot(building[3].xz,vec2(.071,.063)));
    #include <project_vertex>`,
      )
    s.fragmentShader =
      vary +
      `uniform sampler2D skyline;uniform float flash,windTime;uniform vec4 conditions;uniform vec3 airColor;
  ` +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
    #include <map_fragment>
    vec3 v=normalize(cameraPosition-wallPos);
    float angle=abs(dot(v,wallNormal));
    float daylight=conditions.x*(1.-.72*conditions.z);
    float u=dot(wallPos.xz,abs(wallNormal.zx));
    vec2 room=vec2(u/2.91+seed,wallPos.y/3.9);
    vec2 pane=abs(fract(room)-.5);
    float lit=fract(52.982*fract(dot(floor(room),vec2(.06711,.00583))+seed));
    float glass=(1.-smoothstep(.42,.48,pane.x))*(1.-smoothstep(.32,.41,pane.y));
    float shimmer=pow(1.-angle,3.);
    vec3 coating=mix(vec3(.69,.85,1.),vec3(1.,.85,.65),seed);
    vec3 base=diffuseColor.rgb*coating*(.54+.44*seed+.16*daylight);
    vec3 reflection=airColor*(.24+.69*shimmer)*(.36+.64*smoothstep(8.,100.,wallPos.y));
    vec3 roomLight=mix(vec3(1.,.52,.2),vec3(.74,.87,1.),step(.76,lit));
    // Trace a ray from the glass into a repeated room. Solve in room units
    // for the back, side, ceiling or floor plane. No interior geometry.
    float detail=(1.-smoothstep(85.,225.,distance(cameraPosition,wallPos)))*(1.-abs(wallNormal.y));
    if(detail>.001){
      vec2 eye=vec2(dot(-v.xz,abs(wallNormal.zx)),-v.y);
      vec2 travel=eye*vec2(1.12,.86)/max(.12,angle);
      vec2 atPane=fract(room)-.5;
      vec2 stop=(.5-sign(travel)*atPane)/max(abs(travel),vec2(.0001));
      float depth=min(.94,min(stop.x,stop.y));
      vec2 inside=atPane+travel*depth;
      float ceiling=smoothstep(.47,.5,inside.y);
      float jamb=smoothstep(.475,.5,abs(inside.x));
      float blinds=step(lit,.51)*smoothstep(.19,.21,atPane.y+fract(lit*7.4)*.51);
      float valance=.78+.22*cos(atPane.y*98.);
      float light=smoothstep(.69,.77,lit)*(1.-.87*daylight);
      float fixture=ceiling*(1.-smoothstep(.05,.11,abs(depth-.44)))*(1.-smoothstep(.24,.37,abs(inside.x)));
      float shadeInside=1.-.57*jamb-.26*step(inside.y,-.38);
      float decor=step(.18,fract((floor(room.x)*.37+inside.x)*3.0))*.12;
      vec3 interior=roomLight*(light*(.12+decor+.19*ceiling+.68*fixture)+.013)*shadeInside;
      interior=mix(interior,roomLight*valance*(.026+.07*lit+.09*daylight),blinds);
      // View-dependent silhouettes at two depths, and a curtain drawn from one jamb.
      vec2 nearPlane=atPane+.31*travel;
      float furniture=(1.-smoothstep(.23,.255,abs(nearPlane.x+.125)))*(1.-smoothstep(-.16,-.135,nearPlane.y))*step(.32,depth);
      float screen=(1.-smoothstep(.078,.09,abs(nearPlane.x+.136)))*(1.-smoothstep(.045,.054,abs(nearPlane.y+.078)))*step(.32,depth);
      float curtain=(1.-smoothstep(.002,.016,atPane.x+.42-.27*lit-.021*sin(windTime*1.8+seed*73.+atPane.y*6.)))*step(.5,lit);
      interior=mix(interior,interior*.22,furniture);
      interior+=screen*vec3(.052,.081,.117)*light;
      interior=mix(interior,roomLight*(.064+.025*cos(atPane.x*130.))*(light+daylight*.52),curtain);
      vec3 reveal=mix(vec3(.013,.02,.032),coating*.15,smoothstep(.431,.46,pane.x));
      reveal*=.47+.45*daylight+.24*seed;
      // Project the opposing facade onto an offset plane, with slight pane bow.
      vec2 reflected=vec2(u,wallPos.y)+eye*(27.+18.*seed)/max(.19,angle)+atPane*(.28+.34*lit);
      vec2 cityUV=vec2(.5+.5*cos(reflected.x*.036+seed*6.),clamp(reflected.y/115.,.013,.987));
      vec3 opposite=texture2D(skyline,cityUV).rgb;
      float skyShare=smoothstep(41.,109.,reflected.y+seed*29.);
      reflection=mix(opposite*(.48+.54*daylight),reflection,skyShare);
      float rim=smoothstep(.383,.425,pane.x)*(1.-smoothstep(.43,.46,pane.x));
      vec3 glazing=base*.35+interior*(1.-.39*shimmer)+reflection*(.32+.58*shimmer);
      glazing+=coating*rim*(.031+.12*daylight);
      vec3 grid=mix(reveal+base*.31,glazing,glass);
      float slab=smoothstep(.44,.47,pane.y)*(1.-smoothstep(.47,.5,pane.y));
      grid+=slab*vec3(.064,.076,.092)*(.42+daylight);
      base=mix(base,grid,detail*.88);
    }
    base+=(1.-detail)*glass*max(0.,lit-.64)*roomLight*(1.-daylight*.83);
    base+=reflection*(.18+.32*glass)+flash*.23;
    base*=.64+.36*smoothstep(0.,27.,wallPos.y);
    diffuseColor.rgb=mix(base,vec3(.024,.033,.048)*(1.+daylight*2.),abs(wallNormal.y));
  `,
      )
  }
}
// Beads break up clearcoat highlights under rainfall. Use object coordinates so they travel with the paint.
export function lacquer(mat: T.MeshPhysicalMaterial) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, localPaint)
    s.uniforms.wetness = climate.coat
    s.vertexShader =
      'varying vec3 shellPoint;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n shellPoint=position;')
    s.fragmentShader =
      'varying vec3 shellPoint;uniform float wetness,streetGloss;uniform samplerCube streetMap;\n' +
      s.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    vec2 grid=vec2(shellPoint.x+.35*shellPoint.y,shellPoint.z+shellPoint.y*.89)*76.;
    float seed=fract(52.982*fract(dot(floor(grid),vec2(.06711,.00583))));
    vec2 uvBead=fract(grid)-.19-.62*vec2(seed,fract(seed*29.));
    float bead=(1.-smoothstep(.09,.22,length(uvBead)))*step(.53,seed)*wetness;
    diffuseColor.rgb*=1.-.49*bead;
    roughnessFactor=mix(roughnessFactor,.105,wetness*.56+bead*.4);
  `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    vec3 V=normalize(vViewPosition);
    vec3 worldRay=normalize((vec4(reflect(-V,normal),0.)*viewMatrix).xyz);
    float fresnel=pow(1.-clamp(dot(normal,V),0.,1.),3.);
    vec3 lights=textureCube(streetMap,worldRay).rgb;
    outgoingLight=mix(outgoingLight,lights*(1.+.38*wetness),streetGloss*(.21+.43*fresnel)*smoothstep(-.28,.07,worldRay.y));
    // Soft source reflections roll over the fenders as the body turns.
    float horizon=exp(-20.*abs(worldRay.y-.18));
    float ribbon=pow(clamp(1.-abs(worldRay.y-.51)*3.8,0.,1.),4.);
    outgoingLight+=vec3(.98,.65,.41)*horizon*(.10+.29*fresnel);
    outgoingLight+=vec3(.68,.79,.94)*ribbon*(.12+.25*fresnel);
    outgoingLight+=vec3(.37,.42,.5)*bead*smoothstep(.0,.115,uvBead.y);
    #include <opaque_fragment>`,
        )
  }
}

// A second surface in front of the recessed shop. Keep the view through
// the pane at normal incidence, reflecting more of the opposite block at a rake.
export function displayGlass(atlas: T.Texture) {
  const m = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: atlas })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, climate)
    const vary = 'varying vec3 windowPoint,windowFace;varying vec2 windowUv;\n'
    s.vertexShader =
      vary +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
     mat4 wall=modelMatrix;
     #ifdef USE_INSTANCING
       wall*=instanceMatrix;
     #endif
     windowPoint=(wall*vec4(position,1.)).xyz;
     windowFace=normalize(wall[2].xyz);
     windowUv=uv;
     #include <project_vertex>`,
      )
    s.fragmentShader =
      vary +
      'uniform vec4 conditions; uniform vec3 airColor;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
     vec3 viewDir=normalize(cameraPosition-windowPoint);
     float facing=abs(dot(viewDir,windowFace));
     vec3 ray=reflect(-viewDir,windowFace);
     float lateral=dot(ray.xz,vec2(windowFace.z,-windowFace.x));
     vec2 uvR=vec2(.52+.44*lateral, .38+.55*ray.y);
     vec3 reflected=texture2D(map,uvR).rgb;
     float edge=abs(windowUv.x-.5);
     float frame=smoothstep(.479,.493,edge);
     float highlight=smoothstep(.487,.499,edge);
     float belt=1.-smoothstep(.002,.006,abs(windowUv.y-.415));
     vec3 film=mix(vec3(.011,.031,.049)+.64*reflected,airColor,.24*conditions.x);
     film=mix(film,vec3(.54,.67,.68),belt*.52);
     diffuseColor.rgb=mix(film,vec3(.014,.022,.035)+highlight*.16,frame);
     diffuseColor.a=max(frame,.29+.51*pow(1.-facing,2.)+.12*belt);
   `,
      )
  }
  return m
}
