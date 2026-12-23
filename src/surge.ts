import * as T from 'three'
import { scene, player } from './scene'
import { reset, state, steering } from './drive'
import {
  tide,
  shoreStart,
  beginFlood,
  shoreline,
  floodTime,
  frontStart,
  frontSlope,
  frontSpeed,
  floodActive,
  sirens,
  floodHeight,
  readyForFlight,
  safeRoof,
  evacuationPay,
} from './surge-rules'
import { paradise as mode } from './paradise-rules'
import { onPad, pad } from './metro-map'
import { wreck } from './overboard'
import { el } from './events'
import { earn, garage } from './garage'
import { car, canvas, texture, glow } from './car'
import { batch } from './vehicle'

function createFlood() {
  const root = new T.Group()
  const noise = canvas(128, 128)
  const bits = noise.createImageData(128, 128)
  for (let i = 0; i < bits.data.length; i += 4) {
    bits.data[i] = Math.random() * 255
    bits.data[i + 3] = 255
  }
  noise.putImageData(bits, 0, 0)
  const grain = texture(noise)
  grain.colorSpace = T.NoColorSpace
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  // Sample the same front as the collision check. Dense rows near the crest,
  // long quads in the wake. Only the vertex shader moves the water.
  const mesh = new T.PlaneGeometry(1, 1, 52, 408)
  const pos = mesh.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const row = i % 53
    const d = row < 40 ? row * 1.5 : 60 + (row - 40) ** 2 * 6
    pos.setXYZ(i, d, 0, 1610 - Math.floor(i / 53) * 5)
  }
  const clock = { value: 0 }
  const water = new T.Mesh(
    mesh,
    new T.ShaderMaterial({
      uniforms: { time: clock, grain: { value: grain } },
      side: T.DoubleSide,
      vertexShader: `
 uniform float time;
 varying vec3 q;
 void main(){
 float d=position.x,z=position.z,t=time;
 float x=${frontStart.toFixed(1)}+(1240.-z)*${frontSlope}-t*${frontSpeed}+5.*sin(z*.031+t*.5)+2.*cos(z*.09-t)+d;
 float swell=(d-21.)/11.;
 float crest=exp(-swell*swell);
 float y=9.*(1.-exp(-d*.085))+21.*crest;
 y+=(1.+crest*2.)*(sin(z*.32+t*3.+d*.28)*.63+sin(z*.15-t*1.8+d*.1)*.5)*smoothstep(0.,10.,d);
 // Blend the outer flood into the lower ocean surface.
 y-=62.*(1.-smoothstep(-425.,-110.,z)*smoothstep(-1610.,-1330.,-z)*smoothstep(-920.,-450.,-d));
 q=vec3(d,y,z);
 gl_Position=projectionMatrix*viewMatrix*vec4(x,y-.12,z,1.);
 }`,
      fragmentShader: `
 uniform sampler2D grain;uniform float time;varying vec3 q;
 void main(){
 vec2 uv=vec2(q.x-time*5.,q.z+time*2.);
 float wash=texture2D(grain,uv*.00085).r*.51+texture2D(grain,uv*.0037).r*.32+texture2D(grain,uv*.014).r*.17;
 float churn=texture2D(grain,uv*vec2(.009,.018)+vec2(wash*.06,time*.013)).r;
 float froth=smoothstep(.59,.82,wash*.84+.16*churn+.34*smoothstep(14.,29.,q.y)+.5*(1.-smoothstep(0.,5.,q.x)));
 froth*=mix(1.,.21,smoothstep(45.,160.,q.x));
 vec3 base=mix(vec3(.012,.064,.105),vec3(.037,.32,.34),smoothstep(6.,28.,q.y));
 base*=.52+.79*wash+.22*churn;
 base+=vec3(.16,.21,.27)*smoothstep(.59,.85,wash)*(1.-smoothstep(13.,28.,q.y));
 vec3 col=mix(base,vec3(.74,.88,.93)*(.48+.54*wash),froth);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  )
  water.frustumCulled = false
  root.add(water)
  const foam = new T.SpriteMaterial({
    map: glow,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
    color: 0xc8efff,
  })
  const spray = Array.from({ length: 46 }, () => {
    const o = new T.Sprite(foam)
    root.add(o)
    return o
  })
  const models = ['#e78f31', '#d0d8df', '#4b738c'].map((color) => {
    const { root: vehicle, body } = car(color, false, 1)
    batch(body)
    batch(vehicle)
    return vehicle
  })
  const cars = Array.from({ length: 18 }, (_, i) => {
    const o = models[i % 3].clone()
    root.add(o)
    return o
  })
  const lamp = new T.MeshBasicMaterial({ color: 0x6bffdf })
  const gate = new T.Group()
  for (const side of [-1, 1]) {
    const post = new T.Mesh(new T.CylinderGeometry(0.14, 0.24, 6, 8), lamp)
    post.position.set(9 * side, 3, 0)
    gate.add(post)
    const flash = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        depthWrite: false,
        color: 0x58ffd4,
        blending: T.AdditiveBlending,
      }),
    )
    flash.position.set(side * 9, 6, 0)
    flash.scale.setScalar(5)
    gate.add(flash)
  }
  const band = new T.Mesh(new T.BoxGeometry(18, 0.06, 1.15), lamp)
  band.position.y = 0.13
  gate.add(band)
  const beacon = new T.Mesh(new T.TorusGeometry(14, 0.38, 6, 56), lamp)
  beacon.rotation.x = -Math.PI / 2
  beacon.position.set(pad.x, pad.y + 0.75, pad.z)
  const light = new T.Mesh(
    new T.CylinderGeometry(2, 6, 95, 12, 1, true),
    new T.MeshBasicMaterial({ color: 0x70ffcb, transparent: true, opacity: 0.24, depthWrite: false }),
  )
  light.position.set(pad.x, pad.y + 47.5, pad.z)
  root.add(gate, beacon, light)
  scene.add(root)
  return {
    root,
    update() {
      const time = (clock.value = floodTime()),
        p = player.root.position
      gate.visible = !readyForFlight()
      if (gate.visible) gate.position.set(shoreStart.x, 0, sirens[tide.gates])
      light.visible = beacon.visible = !gate.visible
      light.visible &&= !onPad(p.x, p.z)
      for (const [i, o] of spray.entries()) {
        const z = Math.round(p.z / 10) * 10 + (i - 23) * 10
        const phase = (time * 0.56 + i * 0.618) % 1
        o.position.set(shoreline(z) + 19 - phase * 14, 27 + Math.sin(phase * Math.PI) * 6, z)
        o.scale.setScalar(Math.sin(Math.PI * phase) * 36)
      }
      for (const [i, o] of cars.entries()) {
        const z = 1264 - i * 45
        const x = i % 3 === 1 ? 663 : 648.7
        const depth = x - shoreline(z)
        o.visible = Math.abs(z - p.z) < 245 && depth < 155 && (x < 650 || depth > 0)
        if (!o.visible) continue
        const drift = Math.max(0, depth) * 0.23
        const y = depth > 0 ? floodHeight(x - drift - shoreline(z + drift * 0.3)) : 0
        o.position.set(x - drift, Math.max(0, y - 0.45 + 0.27 * Math.sin(i + time * 3)), z + drift * 0.3)
        const f = Math.min(1, drift)
        o.rotation.set(
          f * 0.22 * Math.cos(time + i),
          f * (i + time * 0.35),
          f * 0.41 * Math.sin(time * 2 + i),
        )
      }
    },
  }
}
let view: ReturnType<typeof createFlood> | undefined
export function startEvacuation() {
  reset(false, 247, shoreStart)
  beginFlood()
  view ??= createFlood()
}
export function floodFrame(end: HTMLDialogElement) {
  if (!floodActive()) {
    if (view) view.root.visible = false
    return false
  }
  view!.root.visible = true
  view!.update()
  const p = player.root.position
  const loss = tide.missed
    ? 'Siren missed'
    : tide.submerged >= 0.72 || wreck.active
      ? 'Swept away'
      : state.damage >= 100
        ? 'Wrecked'
        : mode.left <= 0
          ? 'Time expired'
          : ''
  if (loss || (!state.flying && safeRoof(p))) {
    const reward = loss ? 0 : evacuationPay()
    garage.tsunamiBest = Math.max(garage.tsunamiBest, reward)
    earn(reward)
    end.dataset.mode = 'tsunami'
    el('overtimeOffer').hidden = true
    el('chaseLabel').textContent = 'TSUNAMI ESCAPE / BEST ' + garage.tsunamiBest + ' CR'
    el('chaosTitle').textContent = loss || 'Rooftop reached'
    el('chaosResult').textContent = tide.gates + '/3 sirens · ' + Math.ceil(mode.left) + 's remaining'
    el('chaosPrize').textContent = reward
      ? '+' + reward + ' CR'
      : 'Drive through all sirens, fly to 03 and land'
    el('chaosExit').textContent = 'Free drive'
    el('chaosRetry').textContent = 'Retry'
    mode.active = view!.root.visible = false
    return true
  }
  const d = Math.hypot(p.x - pad.x, p.z - pad.z)
  const lead = Math.max(0, Math.round(shoreline(p.z) - p.x))
  const bar = el('paradiseBar')
  bar.classList.toggle('warning', lead < 24 && p.y < 30)
  el('paradiseScore').textContent = readyForFlight()
    ? 'PAD 03 · ' + Math.ceil(mode.left) + 's'
    : 'SIRENS ' + tide.gates + '/3 · ' + Math.ceil(mode.left) + 's'
  el('paradiseTip').textContent = !mode.started
    ? 'Hold gas through green gates'
    : !readyForFlight()
      ? 'Wave ' + lead + ' m · Gate ' + Math.max(0, Math.round(p.z - sirens[tide.gates])) + ' m'
      : !state.flying || state.folded
        ? 'FLY NOW'
        : !state.target
          ? 'Landing…'
          : onPad(p.x, p.z) && p.y >= pad.y
            ? 'TAP LAND'
            : (steering.assisted ? 'Hold gas' : 'Steer to green beam') + ' · ' + Math.ceil(d) + ' m'
  return false
}
