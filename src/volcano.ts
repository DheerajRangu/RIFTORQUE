import * as T from 'three'
import { scene, player } from './scene'
import { reset, combatBurst, state } from './drive'
import { heat } from './pursuit'
import { el } from './events'
import { earn, garage } from './garage'
import { glow } from './car'
import { batch } from './vehicle'
import { wreck } from './overboard'
import { paradise as mode } from './paradise-rules'
import {
  running,
  roadZ,
  startX,
  finishX,
  startVolcano,
  vents,
  tunnels,
  lavaX,
  eruption,
  inRange,
  shatter,
  volcanoPay,
  limit,
} from './volcano-rules'

function build() {
  const root = new T.Group()
  const rock = new T.MeshStandardMaterial({ color: 0x47312d, flatShading: true, roughness: 1 })
  const steel = new T.MeshStandardMaterial({ color: 0x574949, metalness: 0.43 })
  const gold = new T.MeshBasicMaterial({ color: 0xffbb36 })
  const fire = new T.MeshBasicMaterial({ color: 0xff5515 })
  const clock = { value: 0 }
  const hot = new T.ShaderMaterial({
    uniforms: { clock },
    side: T.DoubleSide,
    vertexShader: `varying vec3 p;
 void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 p;uniform float clock;
 float hash(vec2 v){vec3 k=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
 float noise(vec2 uv){vec2 a=floor(uv),b=fract(uv);b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);}
 void main(){
 vec2 q=(p.xz+p.y*.49)*.39+vec2(clock*.7,0.);
 float n=noise(q+noise(q*2.+clock*.36)*.42)+.22*noise(q*4.)+.12*noise(q*9.);
 float seam=1.-smoothstep(.008,.14,abs(n-.63));
 vec3 col=mix(vec3(.048,.015,.012),vec3(1.,.067,.002),smoothstep(.35,.74,n));
 gl_FragColor=vec4(col+seam*vec3(1.,.57,.028),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  const peak = new T.Group()
  peak.position.set(645, 0, 230)
  root.add(peak)
  const cone = new T.CylinderGeometry(32, 255, 166, 64, 20, true)
  const a = cone.attributes.position
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      z = a.getZ(i),
      angle = Math.atan2(z, x)
    const f =
      1 +
      0.067 * Math.sin(angle * 13) +
      0.035 * Math.sin(angle * 31) +
      0.03 * Math.sin(a.getY(i) * 0.45 + angle * 4)
    a.setXYZ(i, x * f, a.getY(i) + 81 + Math.cos(angle * 9) * 4, z * f)
  }
  cone.computeVertexNormals()
  peak.add(new T.Mesh(cone, rock))
  for (let i = 0; i < 12; i++) {
    const points = []
    for (let j = 0; j <= 26; j++) {
      const angle = i * 0.52 + 0.034 * Math.sin(j * 0.42 + i)
      const r = 33 + 8.9 * j
      points.push(new T.Vector3(Math.cos(angle) * r, 165 - j * 6.22, Math.sin(angle) * r))
    }
    peak.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 28, 2 + (i % 4), 5), fire))
  }
  batch(peak)
  const haze = new T.SpriteMaterial({ map: glow, color: 0x291d23, opacity: 0.84, depthWrite: false })
  const smoke = Array.from({ length: 32 }, () => {
    const o = new T.Sprite(haze)
    peak.add(o)
    return o
  })
  const shard = new T.DodecahedronGeometry(1, 0)
  const bombs = new T.InstancedMesh(shard, fire, 78)
  bombs.frustumCulled = false
  peak.add(bombs)
  const dummy = new T.Object3D()
  const sheet = new T.PlaneGeometry(1, 1, 36, 56)
  const v = sheet.attributes.position
  for (let i = 0; i < v.count; i++) {
    const d = (i % 37) * 3,
      z = (Math.floor(i / 37) - 28) * 4
    v.setXYZ(i, -d + Math.sin(z * 0.44) * 1.25, Math.min(3, d * 0.43) + Math.sin(z * 0.53 + d) * 0.55, z)
  }
  const lava = new T.Mesh(sheet, hot)
  root.add(lava)
  const slides = vents.map((v) => {
    const stone = new T.Mesh(new T.IcosahedronGeometry(3.3, 1), hot)
    const ring = new T.Mesh(new T.TorusGeometry(4.6, 0.19, 6, 36), gold)
    ring.rotation.x = Math.PI / 2
    ring.position.set(v.x, 0.21, v.z)
    root.add(stone, ring)
    return { stone, ring }
  })
  const decks = tunnels.map((t) => {
    const arch = new T.Group()
    arch.position.set(t.x, 0, t.z)
    const slabs = []
    for (let i = 0; i < 8; i++) {
      const x = i * 5 - 17.5
      const deck = new T.Mesh(new T.BoxGeometry(5.02, 1.8, 19), rock)
      deck.position.x = x
      arch.add(deck)
      slabs.push(deck)
      for (const s of [-1, 1]) {
        const column = new T.Mesh(new T.BoxGeometry(1.7, 8, 1.4), steel)
        column.position.set(x, 4, s * 8.3)
        arch.add(column)
        const strip = new T.Mesh(new T.BoxGeometry(1.8, 0.36, 0.21), gold)
        strip.position.set(x, 1.4, s * 7.54)
        arch.add(strip)
      }
    }
    root.add(arch)
    return slabs
  })
  const finish = new T.Mesh(
    new T.TorusGeometry(8, 0.35, 8, 48),
    new T.MeshBasicMaterial({ color: 0x68ffcf }),
  )
  finish.rotation.y = Math.PI / 2
  finish.position.set(finishX, 0, 410)
  root.add(finish)
  scene.add(root)
  return {
    root,
    draw() {
      const time = (clock.value = limit - mode.left)
      lava.position.set(lavaX(), 0.18, roadZ(lavaX()))
      smoke.forEach((o, i) => {
        const k = (i / 32 + time * 0.115) % 1
        o.position.set(k * 86 + Math.sin(i * 5) * 22, 171 + k * 181, Math.cos(i * 7) * 34)
        o.scale.setScalar(74 + 135 * k)
      })
      for (let i = 0; i < bombs.count; i++) {
        const k = (time * 0.31 + i * 0.618) % 1
        dummy.position.set(
          Math.sin(i * 26) * 157 * k,
          166 + 421 * k * (1 - k) - 107 * k,
          Math.cos(i * 26) * 158 * k,
        )
        dummy.scale.setScalar(1 + (i % 4))
        dummy.updateMatrix()
        bombs.setMatrixAt(i, dummy.matrix)
      }
      bombs.instanceMatrix.needsUpdate = true
      slides.forEach(({ stone, ring }, i) => {
        const v = vents[i]
        stone.visible = ring.visible = v.age >= 0 && !v.struck && !v.cleared
        const f = Math.min(1, Math.max(0, v.age / 1.15))
        stone.position.set(v.x, 2.3 + 27 * (1 - f * f), v.z + 12 * (1 - f))
        stone.rotation.set(f * 3, i + f * 2, 0)
        ring.scale.setScalar(1 + 0.1 * Math.sin(time * 7))
      })
      decks.forEach((row, i) =>
        row.forEach((slab, j) => {
          const k = Math.max(0, tunnels[i].age - 1.18 - j * 0.12)
          slab.position.y = Math.max(1, 8.8 - 14 * k * k)
          slab.rotation.x = Math.min(1, k) * Math.sin(j * 9) * 0.16
        }),
      )
    },
  }
}
let fx: ReturnType<typeof build> | undefined
export function launchVolcano() {
  reset(false, 247, { x: startX, z: roadZ(startX), yaw: -Math.PI / 2 }, 1)
  startVolcano()
  fx ??= build()
}
export function volcanoPulse() {
  if (!running()) return false
  if (heat.cooldown > 0) return true
  const p = player.root.position
  const v = shatter(p.x, p.z)
  if (v) {
    heat.cooldown = 1.6
    combatBurst(new T.Vector3(v.x, 2, v.z))
    state.fuel = Math.min(100, state.fuel + 15)
    state.shake = 0.12
  }
  return true
}
export function volcanoFrame(end: HTMLDialogElement) {
  if (!running()) {
    if (fx) fx.root.visible = false
    return false
  }
  fx!.root.visible = true
  fx!.draw()
  const p = player.root.position
  const loss = eruption.buried
    ? 'Tunnel collapsed'
    : eruption.heat >= 0.55
      ? 'Lava caught you'
      : wreck.active
        ? 'Lost in the gorge'
        : state.damage >= 100
          ? 'Wrecked'
          : mode.left <= 0
            ? 'Time up'
            : ''
  if (loss || eruption.escaped) {
    const pay = loss ? 0 : volcanoPay()
    garage.volcanoBest = Math.max(garage.volcanoBest, pay)
    earn(pay)
    end.dataset.mode = 'volcano'
    el('overtimeOffer').hidden = true
    el('chaseLabel').textContent = 'VOLCANO APOCALYPSE / BEST ' + garage.volcanoBest + ' CR'
    el('chaosTitle').textContent = loss || 'Basin escaped'
    el('chaosResult').textContent = eruption.clears + '/3 rocks cleared · ' + eruption.hits + ' impacts'
    el('chaosPrize').textContent = pay ? '+' + pay + ' CR' : 'Hold gas · Pulse the falling rocks'
    el('chaosExit').textContent = 'Free drive'
    el('chaosRetry').textContent = 'Retry'
    mode.active = fx!.root.visible = false
    return true
  }
  const tunnel = tunnels.find((t) => t.age >= 0 && p.x < t.x + 22)
  const v = inRange(p.x, p.z)
  el('paradiseScore').textContent =
    'LAVA ' + Math.max(0, Math.round(p.x - lavaX())) + ' m · ' + Math.ceil(mode.left) + 's'
  el('paradiseTip').textContent = !mode.started
    ? 'Hold gas · Pulse the rocks'
    : v
      ? 'PULSE NOW · ' + Math.ceil(v.x - p.x) + ' m'
      : tunnel
        ? 'Roof falls in ' + Math.max(0, 2.55 - tunnel.age).toFixed(1) + 's'
        : p.x > finishX
          ? 'Return to green gate'
          : Math.ceil(finishX - p.x) + ' m · ' + eruption.clears + '/3 cleared'
  return false
}
