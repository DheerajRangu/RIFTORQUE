import { mobile } from './mobile'
import * as T from 'three'
import { cars, garage, equip } from './garage'
import { coachwork } from './coachwork'
import { kestrel } from './vehicle'
import { glow } from './car'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import './showroom.css'
const el = (id: string) => document.getElementById(id)!

// Instantiate only after the first visit. The parked model never mutates
// the live car, its damage mesh or the current chase.
function studio() {
  const rig = kestrel(),
    kit = coachwork(rig.body)
  rig.pose(0, 0, 0, false, 0, 0)
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(32, 1, 0.1, 50)
  const view = new T.WebGLRenderer({ alpha: true, antialias: !mobile })
  // This environment is generated on the GPU and has no CPU pixels
  // for Three to re-upload after WebView reclaims the context.
  let environment: T.WebGLRenderTarget | undefined
  function illuminate() {
    const env = new RoomEnvironment()
    const pm = new T.PMREMGenerator(view)
    environment?.dispose()
    environment = pm.fromScene(env, 0.04)
    scene.environment = environment.texture
    env.dispose()
    pm.dispose()
  }
  illuminate()
  view.domElement.addEventListener('webglcontextrestored', illuminate)
  const host = el('turntable')
  host.append(view.domElement)
  const rim = new T.DirectionalLight(0xffffff, 4)
  rim.position.set(-2, 3, -3)
  const key = new T.DirectionalLight(0xfff3de, 2.2)
  key.position.set(4, 5, 2)
  const disk = new T.Mesh(
    new T.CircleGeometry(3.27, 96),
    new T.MeshStandardMaterial({ color: 0x19283b, roughness: 0.35, metalness: 0.6 }),
  )
  disk.rotation.x = -Math.PI / 2
  disk.position.y = -0.045
  const stripe = new T.Mesh(new T.RingGeometry(3.175, 3.21, 96), new T.MeshBasicMaterial())
  stripe.rotation.x = -Math.PI / 2
  stripe.position.y = -0.04
  const shade = new T.Mesh(
    new T.PlaneGeometry(5.6, 9),
    new T.MeshBasicMaterial({ map: glow, transparent: true, color: 0x000000, depthWrite: false }),
  )
  shade.rotation.x = -Math.PI / 2
  rig.root.add(shade)
  scene.add(rig.root, rim, key, disk, stripe)
  let drag = -1,
    start = 0,
    initial = 0,
    yaw = -0.94,
    drawn = 0
  host.onpointerdown = (e) => {
    host.setPointerCapture(e.pointerId)
    start = e.clientX
    initial = yaw
    drag = e.pointerId
  }
  host.onpointermove = (e) => {
    if (e.pointerId === drag) yaw = initial + (e.clientX - start) * 0.016
  }
  host.onlostpointercapture = () => (drag = -1)
  let lastWidth = 0,
    lastHeight = 0
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  return {
    pick(id: number, paint?: string) {
      const model = cars[id]
      rig.paint.color.set(paint ?? model.color)
      kit.fit(id, rig.paint.color)
      stripe.material.color.set(model.accent)
      rim.color.set(model.accent)
      yaw = paint ? -2.34 : -0.95
    },
    draw(now: number) {
      const { clientWidth: w, clientHeight: h } = host
      if (document.hidden || !h || !w || view.getContext().isContextLost() || (mobile && now - drawn < 32)) return
      if (w !== lastWidth || h !== lastHeight) {
        lastWidth = w
        lastHeight = h
        view.setPixelRatio(Math.min(mobile ? 1.45 : 1.6, devicePixelRatio))
        view.setSize(w, h)
        cam.aspect = w / h
        cam.updateProjectionMatrix()
        const d =
          host.parentElement?.id === 'displayRig'
            ? Math.max(6.65, 10.7 / cam.aspect)
            : Math.max(7, 10.95 / cam.aspect)
        cam.position.set(0, 0.56 + d * (host.parentElement?.id === 'displayRig' ? 0.23 : 0.33), d)
        cam.lookAt(0, 0.55, 0)
      }
      if (!reduced.matches && drag === -1) yaw += Math.min(0.06, (now - drawn) * 0.001) * 0.24
      drawn = now
      rig.root.rotation.y = yaw
      view.render(scene, cam)
    },
  }
}
export function showroom(changed: () => void) {
  let preview: ReturnType<typeof studio> | undefined
  let id = 0,
    frame = 0
  const host = el('turntable')
  const floor = host.parentElement!
  const dialog = el('dealer') as HTMLDialogElement
  const purchase = el('purchase') as HTMLButtonElement
  const buttons = cars.map((car, index) => {
    const button = document.createElement('button')
    button.style.setProperty('--swatch', car.accent)
    button.onclick = () => show(index)
    el('lineup').append(button)
    return button
  })
  const collections = ['Original', 'Legends I', 'Legends II', 'Bosses', 'Akari'].map((name, page) => {
    const tab = document.createElement('button')
    tab.textContent = name
    tab.onclick = () => show(Math.floor(garage.selected / 4) === page ? garage.selected : page * 4)
    el('collections').append(tab)
    return tab
  })
  function show(index: number) {
    id = index
    const page = Math.floor(id / 4)
    collections.forEach((tab, i) => tab.setAttribute('aria-pressed', String(page === i)))
    buttons.forEach((button, i) => (button.hidden = Math.floor(i / 4) !== page))
    const c = cars[id]
    const owned = garage.owned.includes(id),
      active = garage.selected === id
    dialog.style.setProperty('--accent', c.accent)
    el('funds').textContent = garage.credits + ' CR'
    el('carType').textContent = String(id + 1).padStart(2, '0') + ' / ' + c.type
    el('carName').textContent = c.name
    el('carPower').textContent = c.power + '  ·  ' + c.cooldown + 's recharge'
    el('carStory').textContent = c.detail
    el('ratings').replaceChildren()
    for (const [name, value] of [
      ['Launch', c.accel],
      ['Handling', c.turn],
      ['Armour', 1 / c.armor],
    ] as const) {
      const row = document.createElement('div')
      row.textContent = name
      const bar = document.createElement('meter')
      bar.min = 0.5
      bar.max = 2
      bar.value = value
      row.append(bar)
      el('ratings').append(row)
    }
    const exclusive = id >= 12 && !owned
    const held = id>0 && id===garage.heldCar
    purchase.disabled = held || exclusive || active || (!owned && garage.credits < c.cost)
    purchase.textContent = held ? 'Win back at Akari' : exclusive && id===16 ? 'Win the Akari series' : exclusive
      ? 'Win in Underground'
      : active
        ? 'Equipped'
        : owned
          ? 'Equip ' + c.name
          : purchase.disabled
            ? 'Need ' + (c.cost - garage.credits) + ' more CR'
            : 'Buy & equip  ·  ' + c.cost + ' CR'
    buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === id))
      b.textContent = cars[i].name
      const status = document.createElement('small')
      status.textContent =
        garage.selected === i
          ? 'Equipped'
          : garage.owned.includes(i)
            ? 'Owned'
            : i >= 12
              ? (i===16 ? 'Series prize' : 'Boss prize')
              : i===garage.heldCar ? 'Held at Akari' : cars[i].cost + ' CR'
      b.append(status)
    })
    preview?.pick(id)
  }
  function animate(t: number) {
    if (!dialog.open) return
    preview?.draw(t)
    frame = requestAnimationFrame(animate)
  }
  purchase.onclick = () => {
    if (!purchase.disabled && equip(id)) {
      changed()
      show(id)
    }
  }
  el('exitGarage').onclick = () => dialog.close()
  dialog.onclose = () => cancelAnimationFrame(frame)
  return {
    dialog,
    previewCar(bay: HTMLElement, paint: string) {
      if (dialog.open) return
      cancelAnimationFrame(frame)
      bay.append(host)
      preview ??= studio()
      preview.pick(garage.selected, paint)
      function spin(t: number) {
        if (!bay.offsetWidth || dialog.open) return
        preview?.draw(t)
        frame = requestAnimationFrame(spin)
      }
      frame = requestAnimationFrame(spin)
    },
    open() {
      cancelAnimationFrame(frame)
      floor.prepend(host)
      dialog.showModal()
      preview ??= studio()
      show(garage.selected)
      frame = requestAnimationFrame(animate)
    },
  }
}
