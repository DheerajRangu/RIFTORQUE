import { mobile, cadence } from './mobile'
import { startupError, watchGame } from './lifecycle'
import * as T from 'three'
import { coast, track, yaw, point, arc, gaps, gates, length, open } from './coast'
import { ghost } from './ghost'
import { kestrel, batch } from './vehicle'
import { car, glow } from './car'

const $ = (id: string) => document.getElementById(id)!
const svg = (path: string) => '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>'
const bolt = svg('M14 1 4 14h7l-1 9 10-14h-7z')
const speaker = svg('M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6m3-9q6 6 0 12')
const shell = document.createElement('section')
shell.id = 'storm'
shell.innerHTML = `
<div class="title"><svg viewBox="0 0 48 44"><path fill="currentColor" d="M0 26 19 3h28L32 18H18l7-7h-3L11 23h21L16 41h-9l12-15z M22 41l13-15h7L29 41z"/></svg><div>STORMLINE<span>CALDERA COAST</span></div></div>
<div id="course"><div><span id="leg">01 &nbsp; / &nbsp; 03</span><span id="distance">3.00 KM</span></div><div class="line"><div id="progress"></div><i></i><i></i><i></i></div></div>
<div class="options"><button aria-label="Sound" id="audio"></button><button aria-label="Pause" id="stop">${svg('M8 5v14m8-14v14')}</button></div>
<div id="score"><em></em><span id="rings">0 / 18</span><time id="timer">00:00.00</time></div>
<div id="callout"></div>
<div id="telemetry"><div id="digits">000</div><span>KM/H</span><div id="power"><div></div></div></div>
<div class="steering"><button aria-label="Steer left" data-input="KeyA">${svg('M15 5l-7 7 7 7')}</button><button aria-label="Steer right" data-input="KeyD">${svg('M9 5l7 7-7 7')}</button></div>
<div class="pedals"><button aria-label="Brake" data-input="KeyS">${svg('M5 5h14l2 3v9l-2 2H5l-2-2V8zM8 9v6m4-6v6m4-6v6')}</button><button aria-label="Launch and boost" data-input="ShiftLeft" id="surge">${bolt}<span>GO</span></button></div>
<div class="guide" id="guide">Tap GO for auto-drive</div>
<dialog id="garage"><small>STORMLINE &nbsp; / &nbsp; CALDERA COAST</small><h1 id="heading">Paused</h1><div id="record"></div>
<button id="continue">Resume</button><button id="retry">Restart run</button><button id="finishPaint">Paint</button><button id="quality">Graphics</button><button id="wide">Full screen</button><button id="legacy">Visit Neon City · Free drive</button>
<p>Tap GO to accelerate automatically. Hold the bolt for boost. Brake to slow down. Steer through luminous rings and pass close to cars to recharge. Wings deploy at each gap. Every ring cuts 0.5 s from your time. Beat your best run’s blue ghost.</p>
<p>Keyboard · W to start, A / D to steer, S to brake, Shift for boost, R to restart, Esc to pause.</p></dialog>`
document.body.append(shell)
const present = cadence(30)
const menu = $('garage') as HTMLDialogElement
const renderer = new T.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance' })
document.body.appendChild(renderer.domElement)
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(54, 1, 0.08, 2600),
  reflection = cam.clone()
cam.layers.enable(1)
const buffer = new T.WebGLRenderTarget(1, 1)
const auto = kestrel(),
  pos = auto.root.position
scene.add(auto.root)
const rival = ghost(auto.root, scene)
const clamp = T.MathUtils.clamp,
  damp = T.MathUtils.damp
const paintColors = ['#e4ece8', '#0c919c', '#dc2a47', '#465770', '#f0b73e']
const paintNames = ['Glacier', 'Lagoon', 'Lava', 'Titanium', 'Solar']
const traffic = Array.from({ length: 17 }, (_, i) => {
  const { root, body } = car(['#1c3840', '#d12a26', '#9ca6b4', '#293647'][i % 4])
  batch(body)
  scene.add(root)
  return {
    root,
    start: 70 + 137 * i,
    s: 0,
    x: [4.1, -6, 0, 6, -4, 1.9][i % 6],
    speed: 15 + (i % 4) * 2,
    passed: false,
  }
})
const trail = new T.BufferGeometry(),
  rain = new Float32Array(6 * 460)
trail.setAttribute('position', new T.BufferAttribute(rain, 3))
const lines = new T.LineSegments(
  trail,
  new T.LineBasicMaterial({ color: '#bfeeff', transparent: true, opacity: 0.19, depthWrite: false }),
)
lines.frustumCulled = false
scene.add(lines)
const flare = new T.Sprite(
  new T.SpriteMaterial({
    map: glow,
    color: '#ff9535',
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    opacity: 0.42,
  }),
)
flare.scale.set(54, 42, 1)
scene.add(flare)
const held = new Set<string>()
let running = false,
  paused = false,
  done = false,
  paint = 0,
  quality = 0,
  s = 0,
  x = 0,
  v = 0,
  side = 0,
  steer = 0,
  t = 0,
  time = 0,
  hit = 0,
  n = 0,
  boost = false,
  power = 100,
  air = false,
  msgTime = 0,
  last = 0,
  res = 1
let audio: AudioContext | undefined,
  master: GainNode,
  motor: OscillatorNode,
  hum: OscillatorNode,
  silent = false
const best = rival.best
function sound() {
  if (!audio && window.AudioContext) {
    audio = new AudioContext()
    master = audio.createGain()
    master.gain.value = 0
    master.connect(audio.destination)
    const filter = audio.createBiquadFilter()
    filter.frequency.value = 480
    filter.connect(master)
    motor = audio.createOscillator()
    hum = audio.createOscillator()
    motor.type = 'sawtooth'
    hum.type = 'triangle'
    for (const node of [motor, hum]) {
      node.connect(filter)
      node.start()
    }
  }
  if (audio?.state === 'suspended') audio.resume()
  $('audio').innerHTML = silent ? svg('M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6') : speaker
}
function tone(hz: number, to: number, duration = 0.25) {
  if (!audio || silent) return
  const o = audio.createOscillator(),
    gain = audio.createGain(),
    now = audio.currentTime
  o.connect(gain)
  gain.connect(audio.destination)
  o.frequency.setValueAtTime(hz, now)
  o.frequency.exponentialRampToValueAtTime(to, now + duration)
  gain.gain.setValueAtTime(0.081, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
  o.start()
  o.stop(now + duration)
}
function stamp(sec: number) {
  return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + (sec % 60).toFixed(2).padStart(5, '0')
}
function resize() {
  const w = innerWidth,
    h = innerHeight
  const budget = mobile
    ? quality === 1
      ? 790000
      : quality === 2
        ? 285000
        : 540000 * res
    : quality === 1
      ? 3200000
      : quality === 2
        ? 610000
        : 2100000 * res
  renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(budget / (w * h))))
  renderer.setSize(w, h)
  cam.aspect = w / h
  cam.updateProjectionMatrix()
  buffer.setSize(
    Math.round(w * (mobile ? 0.35 : quality === 2 ? 0.42 : 0.73)),
    Math.round(h * (mobile ? 0.35 : quality === 2 ? 0.42 : 0.73)),
  )
}
function labels() {
  $('finishPaint').textContent = 'Kestrel paint   /   ' + paintNames[paint]
  $('quality').textContent = 'Graphics   /   ' + ['Adaptive', 'Ultra', 'Battery saver'][quality]
  $('wide').hidden = !document.fullscreenEnabled
  $('wide').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'
}
function pause() {
  paused = !paused
  held.clear()
  if (paused) {
    if (audio) master.gain.value = 0
    $('heading').textContent = done ? 'Finish   ' + stamp(time - 0.5 * n) : 'Paused'
    $('record').textContent =
      (done ? n + ' rings   ·   −' + (n * 0.5).toFixed(1) + ' s    /    ' : '') +
      (best() < Infinity ? 'Best  ' + stamp(best()) : '3 km    •    3 crossings    •    18 rings')
    $('continue').textContent = done ? 'Race again' : 'Resume'
    $('retry').style.display = done ? 'none' : ''
    labels()
    menu.showModal()
  } else {
    menu.close()
    if (done) reset()
  }
}
function reset() {
  rival.reset()
  time = x = s = side = steer = v = hit = n = msgTime = 0
  running = air = boost = done = false
  held.clear()
  power = 100
  gates.forEach((g) => (g.taken = false))
  traffic.forEach((a) => {
    a.passed = false
    a.s = a.start
  })
  $('callout').textContent = ''
  $('guide').textContent = mobile
    ? 'Tap GO to race'
    : 'W to start   •   A / D to steer   •   Shift to boost'
  $('surge').querySelector('span')!.textContent = 'GO'
  shell.classList.remove('live', 'rush')
}
function message(text: string, seconds = 1) {
  $('callout').textContent = text
  msgTime = seconds
}
function press(k: string) {
  if (paused) return
  if (!running && ['KeyW', 'ShiftLeft', 'Enter', 'Space'].includes(k)) {
    sound()
    running = true
    shell.classList.add('live')
    $('surge').querySelector('span')!.textContent = 'BOOST'
    message(best() < Infinity ? 'Beat your ghost  ' + stamp(best()) : 'Collect the rings', 1.65)
  }
  held.add(k)
}
const aliases: Record<string, string> = {
  ArrowUp: 'KeyW',
  ArrowLeft: 'KeyA',
  ArrowRight: 'KeyD',
  ArrowDown: 'KeyS',
  ShiftRight: 'ShiftLeft',
}
window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  if (e.code === 'Escape') {
    e.preventDefault()
    pause()
    return
  }
  if (paused) return
  if (e.code === 'KeyR') {
    reset()
    return
  }
  if (e.code === 'Space' || e.code === 'Enter') e.preventDefault()
  press(aliases[e.code] || e.code)
})
window.addEventListener('keyup', (e) => held.delete(aliases[e.code] || e.code))
shell.querySelectorAll<HTMLButtonElement>('[data-input]').forEach((b) => {
  const k = b.dataset.input!
  b.onpointerdown = (e) => {
    e.preventDefault()
    b.setPointerCapture(e.pointerId)
    press(k)
  }
  b.onlostpointercapture = () => held.delete(k)
  b.oncontextmenu = (e) => e.preventDefault()
})
const life = watchGame({
  canvas: renderer.domElement,
  paused: () => paused,
  audio: () => audio,
  release: () => held.clear(),
  resetTime: () => { last = performance.now() },
  restored: resize,
})
menu.oncancel = (e) => {
  e.preventDefault()
  pause()
}
$('audio').innerHTML = speaker
$('audio').onclick = () => {
  silent = !silent
  sound()
}
$('stop').onclick = $('continue').onclick = pause
$('retry').onclick = () => {
  reset()
  pause()
}
$('finishPaint').onclick = () => {
  paint = (paint + 1) % paintColors.length
  auto.paint.color.set(paintColors[paint])
  labels()
}
$('quality').onclick = () => {
  quality = (quality + 1) % 3
  resize()
  labels()
}
$('wide').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
  labels()
}
$('legacy').onclick = () => (location.hash = 'city')
window.addEventListener('resize', resize)
function crash() {
  if (hit > 0) return
  hit = 0.75
  v *= 0.56
  power = Math.max(0, power - 14)
  tone(124, 24)
  message('Impact', 0.75)
}
function simulate(dt: number) {
  if (!running || done) return
  time += dt
  hit = Math.max(0, hit - dt)
  const brake = held.has('KeyS')
  boost = !brake && (held.has('ShiftLeft') || held.has('Space')) && power > 1
  power = clamp(power + dt * (boost ? -22 : 2.4), 0, 100)
  const a = (boost ? 29 : 14) - v * v * 0.00252 - (brake ? 44 : 0)
  v = clamp(v + dt * a, 0, 104)
  const old = s
  s += v * dt
  air = open(s)
  if (air !== open(old)) {
    tone(air ? 220 : 110, air ? 1000 : 42, 0.48)
    message(air ? 'Wings deployed' : 'Touchdown', 0.9)
  }
  const control = Number(held.has('KeyD')) - Number(held.has('KeyA'))
  steer = damp(steer, control, 11, dt)
  side = damp(side, steer * Math.min(air ? 21 : 14, v * 0.67), air ? 5 : 8, dt)
  x += side * dt
  if (Math.abs(x) > 8.43) {
    if (!air && Math.abs(side) > 2) crash()
    x = Math.sign(x) * 8.42
    side *= -0.31
  }
  for (const g of gates) {
    if (old < g.s && s >= g.s && Math.abs(x - g.x) < (air ? 4.55 : 2.05)) {
      g.taken = true
      n++
      power = Math.min(100, power + 19)
      message('Ring   −0.5 s')
      tone(610, 1400)
    }
  }
  for (const a of traffic) {
    a.s += a.speed * dt
    if (a.passed || open(a.s) || air) continue
    const dx = x - a.x,
      d = a.s - s
    if (Math.abs(d) < 4.36 && Math.abs(dx) < 2.14) {
      crash()
      side = Math.sign(dx || 1) * 8
      x = clamp(a.x + Math.sign(dx || 1) * 2.16, -8.4, 8.4)
    }
    if (d < -4.36) {
      a.passed = true
      if (d > -6 && Math.abs(dx) < 3.22 && hit === 0) {
        power = Math.min(power + 12, 100)
        message('Near miss   +12%')
        tone(310, 685)
      }
    }
  }
  rival.sample(s, x, time)
  if (s >= length) {
    done = true
    rival.save(time - n * 0.5)
    pause()
  }
}
function display() {
  $('digits').textContent = String(Math.round(v * 3.6)).padStart(3, '0')
  $('timer').textContent = stamp(time)
  $('leg').textContent = '0' + (1 + Number(s > 880) + Number(s > 1820)) + '   /   03'
  $('distance').textContent = (Math.max(length - s, 0) / 1000).toFixed(2) + ' KM'
  $('rings').textContent = n + ' / 18'
  $('progress').style.width = (100 * s) / length + '%'
  $('power').firstElementChild!.setAttribute('style', 'width:' + power + '%')
  shell.classList.toggle('rush', boost)
}
async function start() {
  const world = await coast(scene, buffer.texture, pos)
  reset()
  resize()
  const direction = new T.Vector3()
  let moving = 0,
    frames = 0
  function frame(now: number) {
    requestAnimationFrame(frame)
    if (life.blocked()) return
    if (!present(now)) return
    const delta = Math.max(0, now - last) * 0.001,
      dt = Math.min(0.08, delta)
    last = now
    if (paused) return
    if (quality === 0 && delta < 0.25) {
      moving += delta
      frames++
      if (frames === 90) {
        const k = res
        if (moving > 3.22) res = Math.max(0.52, res - 0.16)
        else if (moving < (mobile ? 3.08 : 1.9)) res = Math.min(1, res + 0.08)
        if (k !== res) resize()
        frames = moving = 0
      }
    }
    t += dt
    msgTime -= dt
    if (msgTime <= 0) $('callout').textContent = ''
    for (let step = dt; step > 0; step -= 1 / 100) simulate(Math.min(0.01, step))
    if (audio) {
      const hz = 39 + v * 0.87 + (v % 17) * 3.6
      motor.frequency.setTargetAtTime(hz, audio.currentTime, 0.073)
      hum.frequency.setTargetAtTime(hz * (air ? 2.51 : 1.51), audio.currentTime, 0.055)
      master.gain.setTargetAtTime(silent || paused ? 0 : air ? 0.016 : 0.038, audio.currentTime, 0.06)
    }
    for (const a of traffic) {
      a.root.visible = !open(a.s) && a.s - s < 285 && a.s - s > -12
      if (a.root.visible) {
        a.root.position.copy(point(a.s, a.x))
        a.root.rotation.y = yaw(a.s)
      }
    }
    const altitude = arc(s),
      lift = clamp(altitude * 0.59, 0, 1)
    pos.copy(point(s, x, altitude))
    auto.root.rotation.set((arc(s + 1) - arc(s - 1)) * 0.29, yaw(s) - side * 0.009, 0, 'YXZ')
    auto.pose(v, steer, lift, boost, t, dt)
    const portrait = cam.aspect < 1
    const back = (portrait ? 8.85 : 8.26) + lift * 4.6
    const shake = hit * Math.sin(t * 63) * 0.14
    cam.position.copy(point(s - back, x - side * 0.062, altitude + 2.35 + lift * 1.72 + shake))
    cam.lookAt(point(s + 7, x * 0.87, altitude + (portrait ? 0.95 : 0.16) - lift * 1.27))
    cam.rotateZ(-steer * (0.02 + lift * 0.07))
    cam.fov = damp(cam.fov, (portrait ? 71 : 56) + v * 0.057 + (boost ? 8 : 0), 5, dt)
    cam.updateProjectionMatrix()
    flare.position.copy(cam.position).add(new T.Vector3(26, 7, -100))
    if (altitude > 0) flare.position.y -= altitude * 0.2
    rival.draw(time, s, x)
    world.draw(s, t, boost)
    reflection.copy(cam)
    reflection.layers.set(0)
    reflection.position.y *= -1
    cam.getWorldDirection(direction)
    direction.y *= -1
    reflection.lookAt(direction.add(reflection.position))
    world.asphalt.visible = lines.visible = false
    renderer.setRenderTarget(buffer)
    renderer.render(scene, reflection)
    world.asphalt.visible = lines.visible = true
    lines.position.copy(pos)
    for (let i = 0; i < rain.length; i += 6) {
      rain[i] = Math.sin(i * 94.71) * 19
      rain[i + 1] = 18 - ((i * 0.592 + t * 21) % 18)
      rain[i + 2] = ((i * 0.79 + s) % 38) - 30
      rain[i + 3] = rain[i] + 0.085
      rain[i + 4] = rain[i + 1] - 0.33
      rain[i + 5] = rain[i + 2] + v * 0.017
    }
    trail.attributes.position.needsUpdate = true
    renderer.setRenderTarget(null)
    renderer.render(scene, cam)
    display()
  }
  last = performance.now()
  frame(last)
  $('load').remove()
  life.ready()
}
start().catch(startupError)
