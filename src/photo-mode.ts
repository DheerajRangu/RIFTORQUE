import { Vector3, MathUtils } from 'three'
import { cam, player, renderer, render, quality } from './scene'
import { clearView, keys, state } from './drive'
import { tickWeather } from './climate'
import { air, weather, preset, skies, compatible } from './forecast'
import { expedition } from './league'
import { lensSettings } from './photo-settings'
import { mobile } from './mobile'
import './photo-mode.css'

export function studio(hour: () => number) {
  const ui = document.createElement('dialog')
  ui.id = 'cameraStudio'
  const slider = (id: string, title: string, min: number, max: number, value: number, step = 1) =>
    `<label>${title}<input type="range" id="${id}" min="${min}" max="${max}" value="${value}" step="${step}"><output></output></label>`
  ui.innerHTML = `<strong>PHOTO MODE</strong>
 ${slider('azimuth', 'Orbit °', -180, 180, 0)}
 ${slider('reach', 'Distance m', 3, 24, 7, 0.1)}
 ${slider('rise', 'Height m', 0.45, 14, 2.3, 0.05)}
 ${slider('focal', 'Lens mm', 14, 90, 24)}
 ${slider('exposure', 'EV', -2, 2, 0, 0.1)}
 ${slider('defocus', 'Depth blur', 0, 8, 0, 0.2)}
 <select aria-label="Preview weather"><option value="-1">Current weather</option>${skies
   .slice(0, 12)
   .map((n, i) => `<option value="${i}">${n}</option>`)
   .join('')}</select>
 <label>Preview HUD<input type="checkbox" id="previewHUD"></label>
 <button id="takePhoto">Save PNG</button><button id="endPhoto">Return</button>`
  document.body.appendChild(ui)
  const field = (id: string) => ui.querySelector<HTMLInputElement>('#' + id)!
  const value = (id: string) => field(id).valueAsNumber
  const sky = ui.querySelector('select')!
  const hud = document.getElementById('hud')!
  let savedAir = { ...air },
    savedWeather = { ...weather },
    hidden = false
  let visible = true,
    dirty = false,
    save = false
  const aim = new Vector3()
  const original = cam.clone()
  window.addEventListener('resize', () => {
    dirty = true
  })
  const update = () => {
    for (const input of ui.querySelectorAll<HTMLInputElement>('input[type=range]'))
      input.nextElementSibling!.textContent = input.value
    hud.hidden = !field('previewHUD').checked
    dirty = true
  }
  ui.oninput = update
  sky.onchange = update
  field('takePhoto').onclick = () => {
    dirty = save = true
  }
  field('endPhoto').onclick = () => ui.close()
  ui.onclose = () => {
    Object.assign(air, savedAir)
    Object.assign(weather, savedWeather)
    lensSettings.set(1, 0, 0)
    cam.copy(original, false)
    player.root.visible = visible
    hud.hidden = hidden
    save = false
  }
  return {
    get active() {
      return ui.open
    },
    open() {
      if (ui.open) return
      savedAir = { ...air }
      savedWeather = { ...weather }
      hidden = !!hud.hidden
      visible = player.root.visible
      original.copy(cam, false)
      keys.clear()
      sky.disabled = !compatible(expedition.map)
      sky.value = '-1'
      field('defocus').disabled = mobile || quality.level < 2
      field('exposure').disabled = !quality.level
      field('previewHUD').checked = false
      ui.showModal()
      update()
    },
    frame() {
      if (!dirty) return
      dirty = false
      const a = state.yaw + MathUtils.degToRad(value('azimuth'))
      const p = player.root.position
      player.root.visible = true
      cam.position.set(
        p.x + Math.sin(a) * value('reach'),
        p.y + value('rise'),
        p.z + Math.cos(a) * value('reach'),
      )
      clearView(cam.position)
      aim.copy(p)
      aim.y += 1.04
      cam.lookAt(aim)
      cam.setFocalLength(value('focal'))
      cam.updateMatrixWorld()
      lensSettings.set(
        2 ** value('exposure'),
        cam.position.distanceTo(aim),
        field('defocus').disabled ? 0 : value('defocus'),
      )
      Object.assign(weather, savedWeather)
      Object.assign(air, savedAir)
      if (+sky.value >= 0) {
        const preview = preset(+sky.value, hour())
        Object.assign(weather, preview)
        Object.assign(air, preview, { standing: preview.wet * 0.74, coat: preview.wet })
      }
      tickWeather(0, hour(), false, expedition.map)
      render(0, hour(), air.rain > 0, false, false, false)
      if (save) {
        save = false
        const link = document.createElement('a')
        link.download = 'RIFTORQUE-' + Date.now() + '.png'
        link.href = renderer.domElement.toDataURL('image/png')
        link.click()
      }
    },
  }
}
