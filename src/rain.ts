import { roofY } from './covered-road'
import { shelter, arcades } from './kasumi-station'
import { covered, brokenSpans, lane, underCanopy } from './blocks'
import { weather, air, compatible } from './forecast'
import { mobile } from './mobile'
import * as T from 'three'
import { climate } from './climate'

// Fixed world-space seeds wrap around the viewer so rain streams past a moving car.
export function precipitation(scene: T.Scene, cam: T.PerspectiveCamera) {
  const n = mobile ? 2100 : 4300,
    geom = new T.BufferGeometry(),
    v = new Float32Array(n * 6),
    id = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    const seed = Math.random(),
      a = i * 6
    for (let j = 0; j < 3; j++) v[a + j] = v[a + j + 3] = Math.random()
    id[2 * i] = seed
    id[2 * i + 1] = seed + 1
  }
  geom.setAttribute('position', new T.BufferAttribute(v, 3))
  geom.setAttribute('seed', new T.BufferAttribute(id, 1))
  const precipitation = { value: 0 }
  const time = { value: 0 },
    motion = { value: new T.Vector3() },
    last = new T.Vector3()
  // One metre roof grid for nearby drops. Rebuild only across four-metre cells.
  const roofs = new Uint8Array(64 * 64)
  const roofMap = new T.DataTexture(roofs, 64, 64, T.RedFormat)
  roofMap.needsUpdate = true
  const origin = new T.Vector2(Infinity, Infinity)
  let revision = -1
  const outside = { value: 0 }
  const rain = new T.LineSegments(
    geom,
    new T.ShaderMaterial({
      uniforms: {
        ...climate,
        precipitation,
        time,
        motion,
        arcades,
        roofMap: { value: roofMap },
        origin: { value: origin },
        outside,
      },
      transparent: true,
      depthWrite: false,
      vertexShader: shelter + `uniform sampler2D roofMap;uniform vec2 origin;uniform float outside;attribute float seed; uniform float time,precipitation;uniform vec2 rainWind,rainDrift;uniform vec3 motion; varying float opacity;
    uniform vec4 conditions;uniform float flash;varying vec3 lightTint;
    void main(){
      float r=fract(seed),tip=floor(seed);
      vec3 region=vec3(42.,24.,42.);
      float fall=16.+r*10.;
      float phase=time*.93+position.y*4.;
      vec3 offset=vec3(rainDrift.x+sin(phase),-time*fall,rainDrift.y);
      vec3 relative=mod(position*region+offset-cameraPosition+region*.5,region)-region*.5;
      opacity=(.12+.45*r)*precipitation*(1.-smoothstep(9.,22.,length(relative)))*smoothstep(.65,3.5,length(relative))*(1.-.89*tip);
      vec3 world=cameraPosition+relative;
      if(outside>.5 && world.y<10.) {
        float height=texture2D(roofMap,(world.xz-origin)/64.).r*10.;
        if(height>0. && world.y<height) opacity=0.;
        if(world.y<4.97-.17*(world.x+14.34)) opacity*=1.-coveredFootpath(world.xz);
        if(world.y<3.14 && abs(abs(world.x)-14.)<1.39 && abs(world.z-18.47)<2.5) opacity=0.;
      }
      // Drops stand out near working lamps. Compute per endpoint and
      // leave the fragment shader cheap even in a downpour.
      float scatter=0.;
      if(outside>.5 && world.y<9.){
        vec2 g=abs(mod(world.xz+80.,160.)-80.);
        float along=max(g.x,g.y);
        float gap=min(abs(along-38.),abs(along-66.));
        if(abs(world.z+38.)<10. && abs(world.x)<16.)gap=28.;
        vec2 offset=vec2(min(g.x,g.y)-9.1,gap);
        scatter=exp(-dot(offset,offset)*.073)*(1.-conditions.x*.7);
      }
      lightTint=mix(vec3(.41,.57,.78),vec3(.92,.95,1.),conditions.x)+vec3(.58,.46,.27)*scatter+flash;
      opacity*=.83+.24*conditions.x+1.12*scatter;
      vec3 velocity=vec3(rainWind.x+.93*cos(phase),-fall,rainWind.y);
      vec3 streak=(motion-velocity)*(.009+.011*r);
      gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+relative+tip*streak,1.);
    }`,
      fragmentShader: `varying float opacity;varying vec3 lightTint;
      void main(){gl_FragColor=vec4(lightTint,opacity);}
      `,
    }),
  )
  rain.frustumCulled = false
  rain.layers.set(1)
  scene.add(rain)
  const glass = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthTest: true,
      depthWrite: false,
      uniforms: {
        ...climate,
        precipitation: { value: 0 },
        time,
        wipe: { value: 0 },
        bladeOn: { value: 1 },
        aspect: { value: 1 },
      },
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,.89,1.);}`,
      fragmentShader: `uniform float time,aspect,precipitation,wipe,bladeOn;varying vec2 st;
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00583))));}
    vec2 beads(vec2 p,float t){
      vec2 tile=floor(p);float r=hash(tile);
      float age=fract(r+t*.38);
      vec2 q=fract(p)-.24-.53*vec2(r,hash(tile+2.));
      q.y+=age*age*.13;
      float size=.06+.11*r;
      float lens=1.-smoothstep(size-.027,size,length(q));
      float rim=smoothstep(size*.56,size,length(q));
      return vec2(.27+.57*rim-q.y*2.25,lens*smoothstep(.0,.13,age)*(1.-smoothstep(.78,1.,age)));
    }
    void main(){
     vec2 v=(st-vec2(.45,.0))*vec2(aspect,1.);
     float angle=atan(v.x,v.y),sweep=wipe;
     float track=step(.14,length(v))*step(length(v),.91);
     float wiped=bladeOn*track*(1.-smoothstep(.05,1.45,abs(angle-sweep)));
     vec2 p=st*vec2(aspect,1.);
     vec2 a=beads(p*39.,time),b=beads(p*16.+vec2(2.,time*.27),time*.43);
     vec2 drop=a.y>b.y?a:b;
     float blade=bladeOn*track*(1.-smoothstep(.008,.014,abs(angle-sweep)*length(v)));
     gl_FragColor=vec4(mix(vec3(.82,.92,1.)*drop.x,vec3(.028,.035,.048),blade),max(blade,.84*drop.y*(1.-wiped)*precipitation));
    }`,
    }),
  )
  glass.frustumCulled = false
  glass.renderOrder = 210
  glass.layers.set(1)
  cam.add(glass)
  return (dt: number, cockpit: boolean, dry = false, tier = 2) => {
    time.value += dt
    const amount = dry ? 0 : climate.precipitation.value
    outside.value = +(air.map === 0)
    precipitation.value = air.cover && outside.value ? air.rain : amount
    if (outside.value && precipitation.value > 0.025) {
      const x = Math.floor(cam.position.x / 4) * 4 - 32,
        z = Math.floor(cam.position.z / 4) * 4 - 32
      if (origin.x !== x || origin.y !== z || revision !== brokenSpans.size) {
        origin.set(x, z)
        revision = brokenSpans.size
        for (let j = 0; j < 64; j++)
          for (let i = 0; i < 64; i++) {
            const px=x+i+.5,pz=z+j+.5
            const height=underCanopy(px,pz)?roofY(lane(px)):covered(px,pz)?7:0
            roofs[j*64+i]=Math.round(height*25.5)
          }
        roofMap.needsUpdate = true
      }
    }
    glass.material.uniforms.precipitation.value = amount
    motion.value
      .subVectors(cam.position, last)
      .multiplyScalar(1 / Math.max(dt, 0.001))
      .clampLength(0, 100)
    last.copy(cam.position)
    geom.setDrawRange(
      0,
      Math.round(n * (0.24 + precipitation.value * 0.76) * [0.38, 0.63, 0.88, 1][tier]) * 2,
    )
    rain.visible = compatible(air.map) && precipitation.value > 0.025
    glass.visible = cockpit && weather.glass && amount > 0.025
    const speed = [0, 0, 2, 3.4, 5.5, 1.4 + amount * 4][weather.wiper]
    const w = glass.material.uniforms
    w.bladeOn.value = +(weather.wiper !== 0)
    w.wipe.value =
      weather.wiper === 1
        ? -1.31 * Math.cos(Math.min(1, (time.value % 4) / 1.55) * 6.283)
        : Math.sin(time.value * speed) * 1.31
    glass.material.uniforms.aspect.value = cam.aspect
  }
}
