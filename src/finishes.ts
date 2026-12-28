import { buildingBounds, reflectedBuildings } from './tower-reflection'
import { laminate } from './laminate'
import { stationCut, arcades, shelter } from './kasumi-station'
import { wearTile } from './abrasion'
import { towersMap } from './surfaces'
import { localPaint, shadowUniforms, shadeShader } from './lighting'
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
      stationCut + 'varying vec3 point;uniform float wetness;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    if(point.y<.25 && stairwell(point.xz))discard;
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
    Object.assign(s.uniforms, shadowUniforms)
    s.fragmentShader = shadeShader + s.fragmentShader.replace(
      '#include <lights_fragment_end>', `
      #include <lights_fragment_end>
      float transmitted = roadSun(point);
      reflectedLight.directDiffuse *= transmitted;
      reflectedLight.directSpecular *= transmitted;
      reflectedLight.indirectDiffuse *= .81+.19*transmitted;
      `)
    s.uniforms.wetness = climate.wetness
  }
  return mat
}
// Granite lengths, chipped top arrises, darker bases and small recessed
// reflectors, all sampled from the same centreline as the road drainage.
export function kerbStone() {
  const mat = masonry('#98978f')
  const compile = mat.onBeforeCompile
  mat.onBeforeCompile = (s, renderer) => {
    compile.call(mat, s, renderer)
    s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      vec2 g=abs(mod(point.xz+80.,160.)-80.);
      float u=max(g.x,g.y);
      float dist=distance(cameraPosition,point);
      float width=max(.002,.58*fwidth(u));
      float nearStone=1.-smoothstep(26.,56.,dist);
      float slab=floor((u+.8)/1.6);
      float offset=mod(u+.8,1.6)-.8;
      float weather=fract(sin(slab*48.62)*612.22);
      float nick=.003+.013*speckle;
      diffuseColor.rgb*=1.04-.2*speckle;
      float cut=smoothstep(.78-nick-width,.794+width,abs(offset));
      float lip=smoothstep(.267+nick,.298,point.y);
      float dirt=smoothstep(.02,.19,point.y+.034*speckle);
      diffuseColor.rgb*=(.51+.38*dirt+.19*weather+.21*lip)*(1.-.78*cut*nearStone);
      roughnessFactor=mix(.89,.48+.14*speckle,wetness);
      float vMark=abs(point.y-.198);
      float uMark=abs(mod(u+2.4,4.8)-2.4);
      float socket=(1.-smoothstep(.12,.135+width,uMark))*(1.-smoothstep(.052,.061,vMark))*nearStone;
      float stud=(1.-smoothstep(.088,.101+width,uMark))*(1.-smoothstep(.024,.039,vMark));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.027,.025,.022),socket);
      totalEmissiveRadiance+=vec3(.89,.412,.064)*socket*stud;
    `)
  }
  return mat
}

export function facade(mat: T.MeshBasicMaterial) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.buildingBounds={value:buildingBounds}
    s.uniforms.skyline = { value: towersMap }
    Object.assign(s.uniforms, climate, shadowUniforms)
    const vary = 'varying vec3 wallPos,wallNormal;varying float bayCoord;varying vec3 paneAxis;varying float seed;\n'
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
    vec2 along=abs(normal.zx);
    paneAxis=normalize(mat3(building)*vec3(along.x,abs(normal.y),along.y));
    float width=dot(along,vec2(length(building[0].xyz),length(building[2].xyz)));
    bayCoord=(dot(position.xz,along)+.5)*max(1.,floor(width/mix(2.44,3.48,seed)+.5));
    #include <project_vertex>`,
      )
    s.fragmentShader =
      vary +
      shadeShader + `uniform vec3 solarAxis;uniform sampler2D skyline;uniform float flash,windTime;uniform vec4 conditions;uniform vec3 airColor;
  ` + reflectedBuildings +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
    #include <map_fragment>
    vec3 v=normalize(cameraPosition-wallPos);
    float angle=abs(dot(v,wallNormal));
    float daylight=conditions.x*(1.-.72*conditions.z);
    float u=dot(wallPos,paneAxis);
    vec2 room=vec2(bayCoord,wallPos.y/3.9);
    vec2 footprint=fwidth(room);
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
      vec2 eye=vec2(dot(-v,paneAxis),-v.y);
      vec2 travel=eye*vec2(1.12,.86)/max(.12,angle);
      vec2 atPane=fract(room)-.5;
      vec2 stop=(.5-sign(travel)*atPane)/max(abs(travel),vec2(.0001));
      float depth=min(.94,min(stop.x,stop.y));
      vec2 inside=atPane+travel*depth;
      float ceiling=smoothstep(.47,.5,inside.y);
      float jamb=smoothstep(.475,.5,abs(inside.x));
      float blinds=step(lit,.51)*smoothstep(.19,.21,atPane.y+fract(lit*7.4)*.51);
      float valance=.78+.22*cos(atPane.y*98.);
      float occupied=fract(52.982*fract(dot(floor(room*vec2(.333,1.)),vec2(.08711,.01783))+seed));
      float light=smoothstep(.54,.68,.71*occupied+.29*lit)*(1.-.81*daylight)*diffuse.r;
      float fixture=ceiling*(1.-smoothstep(.05,.11,abs(depth-.44)))*(1.-smoothstep(.24,.37,abs(inside.x)));
      float shadeInside=1.-.57*jamb-.26*step(inside.y,-.38);
      float decor=step(.18,fract((floor(room.x)*.37+inside.x)*3.0))*.12;
      vec3 interior=roomLight*(light*(.12+decor+.19*ceiling+.68*fixture)+.013)*shadeInside;
      // Ceiling strips, sill shadow and doorways read across a suite of adjacent rooms.
      vec2 farPlane=atPane+travel*.71;
      float door=(1.-smoothstep(.11,.125,abs(farPlane.x-.23)))*step(farPlane.y,.17)*step(.71,depth);
      float cove=(1.-smoothstep(.012,.029,abs(inside.y-.407)))*(1.-jamb);
      interior+=roomLight*light*(.17*cove+.075*smoothstep(-.26,.45,inside.y));
      interior*=1.-.58*door;
      interior=mix(interior,roomLight*valance*(.026+.07*lit+.09*daylight),blinds);
      // View-dependent silhouettes at two depths, and a curtain drawn from one jamb.
      vec2 nearPlane=atPane+.31*travel;
      float furniture=(1.-smoothstep(.23,.255,abs(nearPlane.x+.125)))*(1.-smoothstep(-.16,-.135,nearPlane.y))*step(.32,depth);
      float screen=(1.-smoothstep(.078,.09,abs(nearPlane.x+.136)))*(1.-smoothstep(.045,.054,abs(nearPlane.y+.078)))*step(.32,depth);
      float curtain=(1.-smoothstep(.002,.016,atPane.x+.42-.27*lit-.021*sin(windTime*1.8+seed*73.+atPane.y*6.)))*step(.5,lit);
      // A second parallax plane carries shelving, books and desk lamps.
      vec2 shelfUV=atPane+travel*.59;
      float back=step(.59,depth)*step(.35,lit)*step(.12,shelfUV.x)*step(shelfUV.y,.23);
      float board=1.-smoothstep(.04,.10,abs(fract(shelfUV.y*6.)-.5));
      float book=step(.27,fract(shelfUV.x*27.))*step(.51,fract(shelfUV.y*6.));
      interior*=1.-back*(.20+.44*board+.27*book)*(1.-smoothstep(.02,.08,footprint.x));
      vec2 deskLamp=nearPlane-vec2(-.29,-.061);
      float luminaire=1.-smoothstep(.021,.049,length(deskLamp*vec2(.62,1.)));
      interior+=vec3(1.,.53,.21)*light*step(.32,depth)*step(.45,lit)*
        (luminaire*.82+.11*exp(-49.*dot(deskLamp,deskLamp)));
      interior=mix(interior,interior*.22,furniture);
      interior+=screen*vec3(.052,.081,.117)*light;
      interior=mix(interior,roomLight*(.064+.025*cos(atPane.x*130.))*(light+daylight*.52),curtain);
      vec3 reveal=mix(vec3(.013,.02,.032),coating*.15,smoothstep(.431,.46,pane.x));
      reveal*=.47+.45*daylight+.24*seed;
      // The centre of each insulating unit bows slightly between its gaskets.
      vec3 tangentWall=paneAxis;
      vec3 bowed=normalize(wallNormal+(atPane.x*tangentWall+vec3(0.,atPane.y,0.))*(.004+.009*lit));
      vec3 bounceRay=reflect(-v,bowed);
      vec3 sky=airColor*mix(.46,1.12,smoothstep(-.05,.62,bounceRay.y));
      float pixel=max(footprint.x,footprint.y);
      reflection=cityReflection(wallPos+.04*wallNormal,bounceRay,sky,daylight,pixel);
      // Subtle vertical mineral streaks beneath panel joints.
      float runoff=sin(197.*u+seed*54.)*sin(67.*u+sin(wallPos.y*.86));
      float grime=(.5+.5*runoff)*(1.-smoothstep(.006,.029,fwidth(u)));
      reflection*=1.-.16*grime;
      float rim=smoothstep(.383,.425,pane.x)*(1.-smoothstep(.43,.46,pane.x));
      vec3 glazing=interior*(1.54-.88*shimmer)+reflection*(.34+.49*shimmer);
      float joint=1.-smoothstep(.006,.011+footprint.x,abs(atPane.x+.177));
      glazing*=1.-.48*joint*step(.46,seed)*(1.-smoothstep(.03,.15,footprint.x));
      glazing+=coating*rim*(.031+.12*daylight);
      // Anodized mullions catch the sky on the outward edge. Filter
      // the narrow sections before they become subpixel at grazing angles.
      float mullion=smoothstep(.449,.48,pane.x);
      float edge=smoothstep(.443,.467,pane.x)*(1.-smoothstep(.467,.48,pane.x));
      float shade=1.-.38*smoothstep(.21,.43,atPane.y);
      vec3 grid=mix(reveal+coating*(.015+.052*daylight),glazing*shade,glass);
      vec3 rail=mix(vec3(.042,.058,.068),vec3(.195,.137,.084),seed);
      grid=mix(grid,rail*(.56+.48*daylight)+edge*.14,mullion);
      grid+=edge*coating*(.045+.1*daylight);
      grid=mix(grid,base,.7*smoothstep(.22,.65,max(footprint.x,footprint.y)));
      float slab=smoothstep(.44,.47,pane.y)*(1.-smoothstep(.47,.5,pane.y));
      grid+=slab*vec3(.064,.076,.092)*(.42+daylight);
      base=mix(base,grid,detail*.96);
    }
    base+=(1.-detail)*glass*max(0.,lit-.64)*roomLight*(1.-daylight*.83);
    base+=reflection*(.18+.32*glass)*(1.-detail)+flash*.23;
    // Split transmitted interior light from the exterior. Nearby walls
    // receive actual tower shadows, high floors catch the warm sky.
    float sunward=max(0.,dot(wallNormal,solarAxis));
    float skyView=smoothstep(7.,82.,wallPos.y);
    float exposed=roadSun(wallPos+.12*wallNormal);
    float direct=sunward*exposed*(1.-conditions.z)*(1.-conditions.w);
    vec3 sunlight=mix(vec3(1.,.87,.7),vec3(1.,.45,.16),conditions.y);
    vec3 reflectedRay=reflect(-v,wallNormal);
    float highlight=pow(max(0.,dot(reflectedRay,solarAxis)),128.);
    base*=.58+.42*smoothstep(0.,27.,wallPos.y);
    base*=mix(vec3(.8,.88,.99),vec3(1.),skyView*.64+.36*exposed);
    base+=sunlight*direct*(conditions.x+.94*conditions.y)*(.15+.85*skyView)*
          (.059*(1.-glass)+glass*(.024+.76*highlight+.09*shimmer));
    // Distant office floors retain islands of light when the room trace
    // fades out. Fade the window lattice itself before it starts to alias.
    float night=1.-conditions.x-.72*conditions.y;
    float floorUse=fract(sin(floor(room.y)*9.13+seed*31.)*1743.);
    float occupied=smoothstep(.43,.87,.59*lit+.52*floorUse);
    float footprintMax=max(footprint.x,footprint.y);
    float sash=abs(fract(room.x*2.)-.5);
    float trimFar=smoothstep(.014,.065+footprint.x*.2,sash);
    float stripLight=smoothstep(.14,.21,fract(room.y))*(1.-smoothstep(.21,.28,fract(room.y)));
    float farBay=mix(glass*(.41+.38*trimFar+.72*stripLight),.44,smoothstep(.24,.75,footprintMax));
    float suite=mix(occupied,.15,smoothstep(.54,1.5,footprintMax));
    vec3 farTint=mix(vec3(.39,.64,1.),vec3(1.,.57,.24),step(.57,floorUse));
    base+=night*farTint*farBay*suite*(.12+.74*(1.-detail))*smoothstep(4.,15.,wallPos.y);
    diffuseColor.rgb=mix(base,vec3(.024,.033,.048)*(1.+daylight*2.),abs(wallNormal.y));
  `,
      ).replace('#include <fog_fragment>',`
        #if defined(USE_FOG) && defined(FOG_EXP2)
          float luminous=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));
          float scatter=mix(1.,.48,smoothstep(.16,.56,luminous)*(1.-conditions.x)*(1.-conditions.w));
          float haze=fogDensity*vFogDepth*scatter;
          gl_FragColor.rgb=mix(fogColor,gl_FragColor.rgb,exp(-haze*haze));
        #else
          #include <fog_fragment>
        #endif
      `)
  }
}
// Beads break up clearcoat highlights under rainfall. Use object coordinates so they travel with the paint.
export function lacquer(mat: T.MeshPhysicalMaterial, glass = false) {
  mat.customProgramCacheKey = () => glass ? 'laminated' : 'enamel'
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, localPaint, shadowUniforms)
    if (glass) s.uniforms.laminate = { value: laminate }
    s.uniforms.coatSun = climate.solarAxis
    s.uniforms.coatSky = climate.conditions
    s.uniforms.wetness = climate.coat
    s.uniforms.wearTile = { value: wearTile }
    s.vertexShader =
      'varying vec3 shellPoint;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n shellPoint=position;')
    s.fragmentShader =
      shadeShader + (glass ? 'uniform sampler2D laminate;' : '') + 'uniform vec3 coatSun;uniform vec4 coatSky;uniform sampler2D wearTile;varying vec3 shellPoint;uniform float wetness,streetGloss;uniform vec3 probeOrigin;uniform samplerCube streetMap;\n' +
      s.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    vec2 grid=vec2(shellPoint.x+.35*shellPoint.y,shellPoint.z+shellPoint.y*.89)*76.;
    float seed=fract(52.982*fract(dot(floor(grid),vec2(.06711,.00583))));
    vec2 uvBead=fract(grid)-.19-.62*vec2(seed,fract(seed*29.));
    float footprint=max(length(dFdx(grid)),length(dFdy(grid)));
    float clearDrop=wetness*step(.61,seed)*(1.-smoothstep(.07,.34,length(uvBead)))*(1.-smoothstep(.48,1.9,footprint));
    float bead=(1.-smoothstep(.09,.26,length(uvBead)))*step(.53,seed)*wetness*(1.-smoothstep(.32,1.27,footprint));
    float scuff=0.;
    float damageMask=0., primer=0., stripped=0.;
    #ifdef USE_COLOR
      damageMask=smoothstep(.08,.64,1.-vColor.r);
      vec2 wearUv=vec2(shellPoint.z+.64*shellPoint.x,shellPoint.y+.42*shellPoint.x-.16*shellPoint.z);
      vec3 wear=texture2D(wearTile,wearUv*.81).rgb;
      scuff=damageMask*${glass ? 'wear.g' : 'wear.r'};
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.235,.235),scuff*.92);
      roughnessFactor=mix(roughnessFactor,.54,damageMask*.47+scuff*.51);
      ${glass ? '' : `
        float chipDepth=damageMask*(.44*wear.b+.27*texture2D(wearTile,wearUv*3.18).b+.59*wear.r);
        primer=smoothstep(.23,.32,chipDepth);
        stripped=smoothstep(.42,.51,chipDepth);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.074,.065,.059),primer);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.42,.39),stripped);
        roughnessFactor=mix(roughnessFactor,.81-.43*stripped,primer);
      `}
    #endif
    diffuseColor.rgb*=1.-.49*bead;
    roughnessFactor=mix(roughnessFactor,.105,(wetness*.56+bead*.4)*(1.-.54*primer));
  `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
          metalnessFactor=mix(metalnessFactor,.04+.87*stripped,primer);`,
        )
        .replace(
          '#include <lights_physical_fragment>',
          `#include <lights_physical_fragment>
          #ifdef USE_CLEARCOAT
            material.clearcoat*=1.-primer;
          #endif`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    vec3 V=normalize(vViewPosition);
    vec3 worldRay=normalize((vec4(reflect(-V,normal),0.)*viewMatrix).xyz);
    float fresnel=pow(1.-clamp(dot(normal,V),0.,1.),3.);
    // Coarser beads resolve at chase-camera distance and cling to the shell.
    vec2 coatUV=vec2(shellPoint.x+shellPoint.y*.53,shellPoint.z+shellPoint.y*.72)*24.;
    vec2 cell=floor(coatUV);
    float fleck=fract(52.982*fract(dot(cell,vec2(.06711,.00583))));
    vec2 drop=fract(coatUV)-.22-.56*vec2(fleck,fract(fleck*23.));
    float beadMask=(1.-smoothstep(.06,.18,length(drop)))*step(.46,fleck)*wetness;
    beadMask*=1.-smoothstep(.32,.9,length(fwidth(coatUV)));
    vec3 dropRay=normalize(worldRay+beadMask*vec3(drop.x,.1,drop.y)*4.+clearDrop*vec3(uvBead.x,.23,uvBead.y)*2.4);
    // Parallax correction for the street walls. Keep the sky at infinity.
    vec3 shellOffset=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz-probeOrigin;
    vec3 face=sign(dropRay)*vec3(17.,45.,17.);
    vec3 travel=(face-shellOffset)/(sign(dropRay)*max(abs(dropRay),vec3(.001))+vec3(.00001));
    float reach=clamp(min(travel.x,min(travel.y,travel.z)),1.,48.);
    vec3 corrected=normalize(dropRay*reach+shellOffset);
    vec3 sampleRay=mix(corrected,dropRay,smoothstep(.26,.82,dropRay.y));
    vec3 lights=textureCube(streetMap,sampleRay).rgb;
    float luminous=max(lights.r,max(lights.g,lights.b));
    lights*=1.+wetness*smoothstep(.16,.91,luminous)*.78;
    outgoingLight+=streetGloss*(clearDrop+beadMask)*lights*.68;
    outgoingLight+=beadMask*vec3(.12,.16,.22)*(.21+fresnel)*step(0.,drop.y);
    float edgeCoat=pow(1.-clamp(dot(normal,V),0.,1.),1.7);
    vec3 bodyWorld=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    float litCoat=roadSun(bodyWorld);
    outgoingLight*=(.78+.37*edgeCoat)*mix(1.,litCoat,.68);
    outgoingLight+=lights*(.17+.48*edgeCoat)*streetGloss*(1.-.7*damageMask);
    outgoingLight=mix(outgoingLight,lights*(1.+.38*wetness),streetGloss*(.14+.48*fresnel)*smoothstep(-.28,.07,worldRay.y));
    // Soft source reflections roll over the fenders as the body turns.
    float horizon=exp(-20.*abs(worldRay.y-.18));
    float ribbon=pow(clamp(1.-abs(worldRay.y-.51)*3.8,0.,1.),4.);
    // Flake and clearcoat have different specular widths. Gate both by
    // the actual solar direction, cloud cover and the local shadow map.
    float solarEnergy=(coatSky.x+.67*coatSky.y)*(1.-coatSky.z)*(1.-coatSky.w);
    float solarFacing=max(0.,dot(worldRay,coatSun));
    float micro=pow(solarFacing,126.)*.31+pow(solarFacing,650.)*1.43;
    vec3 sunlight=mix(vec3(1.,.94,.83),vec3(1.,.51,.23),coatSky.y);
    outgoingLight+=sunlight*solarEnergy*litCoat*micro*(1.-damageMask);
    outgoingLight+=vec3(.98,.65,.41)*horizon*(.10+.29*fresnel)*(.32+.68*solarEnergy);
    outgoingLight+=vec3(.68,.79,.94)*ribbon*(.12+.25*fresnel)*(.6+.4*wetness);
    // Thin water lenses catch the brightest street sources on their lower rim.
    float rimDrop=beadMask*smoothstep(.025,.12,length(drop))*max(0.,drop.y*9.);
    outgoingLight+=rimDrop*(.24+streetGloss*lights)*(.48+edgeCoat);
    ${glass ? `
    float fractureLine=texture2D(laminate,vec2(.5)+shellPoint.xz*vec2(.4375,.21875)).a;
    outgoingLight=mix(outgoingLight,vec3(.14,.17,.19),damageMask*.24);
    outgoingLight=mix(outgoingLight,vec3(.77,.93,1.)*(.68+.45*fresnel),fractureLine);
    diffuseColor.a=max(diffuseColor.a,fractureLine);
    outgoingLight+=vec3(.48,.62,.69)*scuff;
    if(shellPoint.z<-.22 && damageMask>.01){
      vec2 laminated=vec2(shellPoint.x,shellPoint.z*.83+shellPoint.y*.48)*.53;
      float cracks=texture2D(wearTile,laminated).g;
      outgoingLight+=vec3(.85,1.,1.14)*damageMask*cracks;
    }
    ` : `
    // Angle-dependent flake colour under the clear coat and exposed bright metal.
    float flop=smoothstep(.09,.73,edgeCoat);
    outgoingLight*=mix(vec3(1.08,1.03,.99),vec3(.76,.85,.95),flop);
    // Object-space aluminium flakes catch direct highlights. Filter the
    // grain out when the camera pulls back to prevent crawling pixels.
    vec2 grainUV=vec2(shellPoint.x+.61*shellPoint.y,shellPoint.z-.84*shellPoint.y)*220.;
    float grain=fract(52.982*fract(dot(floor(grainUV),vec2(.06711,.00583))));
    float resolved=1.-smoothstep(.42,1.6,length(fwidth(grainUV)));
    outgoingLight+=vec3(.96,.94,.89)*resolved*pow(grain,9.)*(.035+.26*luminous)*(1.-damageMask);
    outgoingLight+=vec3(.38,.43,.45)*scuff*(.59+fresnel)*(1.-.74*primer);
    `}
    outgoingLight+=vec3(.18,.24,.29)*bead*smoothstep(.0,.115,uvBead.y);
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
     diffuseColor.a=max(frame,.18+.44*pow(1.-facing,2.)+.12*belt);
   `,
      )
  }
  return m
}

// One 14 m shop bay. Keep the tile course and tactile guide continuous
// over the instance boundary, including on rotated streets.
export function paving() {
  const material=masonry('#83878b')
  const compile=material.onBeforeCompile
  material.onBeforeCompile=(s,renderer)=>{
    compile.call(material,s,renderer)
    s.uniforms.arcades=arcades
    s.fragmentShader=shelter+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      // World-space courses prevent stretched tiles and a broken tactile
      // guide where a short corner tile meets a full-length shop bay.
      vec2 local=mod(point.xz+80.,160.)-80.;
      vec2 g=abs(local);
      vec2 p=g.x<g.y ? vec2(local.y,15.1-g.x) : vec2(local.x,15.1-g.y);
      vec2 uv=p*vec2(2.,3.);
      uv.x+=.5*mod(floor(uv.y),2.);
      vec2 square=abs(fract(uv)-.5);
      float edge=min((.5-square.x)*.5,(.5-square.y)/3.);
      float pixel=max(.001,max(fwidth(p.x),fwidth(p.y)));
      vec3 tileID=fract(vec3(floor(uv),floor(point.x*.1))*.1031);
      tileID+=dot(tileID,tileID.yzx+33.33);
      float variation=fract((tileID.x+tileID.y)*tileID.z);
      float joint=(1.-smoothstep(.002,.005+pixel*.64,edge))*(1.-smoothstep(.02,.12,pixel));
      float rib=abs(p.y-1.13);
      float along=max(g.x,g.y);
      float bend=step(13.8,along);
      float spur=step(along,14.)*step(11.47,min(g.x,g.y))*step(abs(along-13.1),.16);
      spur*=step(max(abs(point.x),abs(point.z)),15.);
      float warning=step(max(g.x,g.y),14.25)*step(13.68,min(g.x,g.y));
      float guide=1.-smoothstep(.161,.166+pixel,rib);
      guide=max(max(guide*bend,spur),warning);
      float ridge=abs(fract(mix(p.y-1.13,along-13.1,spur)*15.)-.5);
      float relief=(1.-smoothstep(.13,.24,ridge))*(1.-smoothstep(.014,.055,pixel));
      vec2 studs=fract(point.xz*16.)-.5;
      relief=mix(relief,(1.-smoothstep(.165,.27,length(studs)))*(1.-smoothstep(.014,.055,pixel)),warning);
      float border=smoothstep(2.,2.04,p.y);
      float gutter=smoothstep(3.52,3.54,p.y);
      float cut=1.-smoothstep(.008,.015+pixel,abs(p.y-3.51));
      diffuseColor.rgb*=mix(.73,1.12,variation)*(1.-.29*border+.5*gutter);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.64,.35,.045)*(.8+.31*relief+.09*speckle),guide);
      float bevel=smoothstep(.004,.013+pixel,edge)*(1.-smoothstep(.014,.019+pixel,edge));
      diffuseColor.rgb*=1.-.68*joint-.31*cut+.21*bevel*(1.-smoothstep(.02,.075,pixel));
      float root=abs(mod(along-10.,28.)-14.);
      float shadow=length(max(vec2(root,abs(p.y-2.75))-vec2(1.37,.7),vec2(0.)));
      diffuseColor.rgb*=1.-.49*(1.-smoothstep(0.,.54,shadow))*step(18.,max(g.x,g.y));
      if(max(abs(point.x),abs(point.z))<60.){
        float stair=step(abs(point.x),16.)*step(abs(point.z-20.8),1.95);
        vec2 margin=abs(vec2(root-2.715,p.y-3.2))-vec2(1.21,.53);
        float bed=1.-smoothstep(.0,.38,length(max(margin,vec2(0.))));
        diffuseColor.rgb*=1.-.56*bed*(1.-stair)*step(18.,along);
      }
      diffuseColor.rgb*=.54+.46*smoothstep(-1.78,-.39,p.y);
      diffuseColor.rgb*=1.-.33*smoothstep(3.18,3.73,p.y);
      float roof=coveredFootpath(point.xz);
      float damp=wetness*(1.-roof*.92);
      roughnessFactor=mix(.83,.34+.21*variation,damp)+.12*joint;
      diffuseColor.rgb*=1.-roof*.18;
      float fringe=abs(point.x+12.14);
      float stream=(1.-smoothstep(.04,.19,fringe+speckle*.045))*arcades.x*step(abs(point.z-39.),12.5);
      roughnessFactor*=1.-stream*wetness*.63;
      diffuseColor.rgb*=1.-stream*wetness*.34;
    `)
  }
  return material
}

export function treeGrate() {
  const mat = new T.MeshStandardMaterial({ color: '#57515a', roughness: .58, metalness: .32 })
  mat.onBeforeCompile = (s) => {
    s.vertexShader='varying vec2 gratePos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      gratePos=position.xz*vec2(2.57,1.23);`)
    s.fragmentShader='varying vec2 gratePos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=abs(gratePos);
      float radial=length(p);
      float inner=1.-smoothstep(.366,.377,radial);
      float border=min(1.285-p.x,.615-p.y);
      float slots=step(.061,border)*step(.41,radial)*step(.3,fract(p.x*12.))*step(.022,abs(p.y-.3))*step(.018,p.y);
      float fade=1.-smoothstep(10.,28.,length(vViewPosition));
      diffuseColor.rgb*=1.-mix(.38,slots*.89,fade);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.049,.027,.019),inner);
      diffuseColor.rgb*=.38+.62*smoothstep(.23,.79,radial);
    `)
  }
  return mat
}
