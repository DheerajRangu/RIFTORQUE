import './lifecycle.css'

// A hardware interruption is separate from the menu. In particular the
// normal Pause command leaves a venue and replaces the current screen.
type Game = {
  canvas: HTMLCanvasElement
  paused: () => boolean
  release: () => void
  audio: () => AudioContext | undefined
  resetTime: () => void
  restored: () => void
}

function recoveryPanel() {
  const panel = document.createElement('dialog')
  panel.id = 'interruption'
  panel.setAttribute('aria-labelledby', 'interruptionTitle')
  panel.innerHTML = `
    <small>RIFTORQUE</small>
    <h2 id="interruptionTitle" aria-live="polite"></h2>
    <p></p>
    <button id="returnToGame">Continue</button>
    <button id="reloadGame" hidden>Restart game</button>`
  panel.oncancel = (e) => e.preventDefault()
  document.body.append(panel)
  const restart = panel.querySelector<HTMLButtonElement>('#reloadGame')!
  restart.onclick = () => location.reload()
  return {
    panel,
    restart,
    resume: panel.querySelector<HTMLButtonElement>('#returnToGame')!,
    title: panel.querySelector('h2')!,
    message: panel.querySelector('p')!,
  }
}

export function startupError(err: unknown) {
  console.error(err)
  document.getElementById('load')?.remove()
  const existing = document.getElementById('interruption')
  existing?.remove()
  const ui = recoveryPanel()
  ui.title.textContent = 'Unable to start'
  ui.message.textContent = 'Check that WebGL 2 is available and try again.'
  ui.resume.hidden = true
  ui.restart.hidden = false
  ui.restart.textContent = 'Try again'
  ui.panel.showModal()
}

export function watchGame(game: Game) {
  const ui = recoveryPanel()
  let lost = false
  let nativePaused = false
  let away = false
  let ready = false
  let timer = 0
  let audioHeld = false
  const background = () => document.hidden || nativePaused || away
  const blocked = () => ui.panel.open || background() || lost

  function release() {
    game.release()
    const audio = game.audio()
    if (audioHeld || !audio || audio.state === 'closed') return
    // Android onPause, pagehide and visibilitychange can arrive together.
    audioHeld = true
    void audio.suspend().catch(() => {
      audioHeld = false
    })
  }
  function wakeAudio() {
    const audio = game.audio()
    if (blocked() || !audio || audio.state === 'closed') return
    // Queue resume even if a fast switch back happened before the browser
    // reported 'suspended'. Keep it inside the user's activation gesture.
    if (audioHeld || audio.state !== 'running') void audio.resume().catch(() => {})
    audioHeld = false
  }
  function interrupt() {
    release()
    if (!ready || ui.panel.open || game.paused() || document.querySelector('dialog[open]')) return
    ui.title.textContent = 'Game paused'
    ui.message.textContent = 'Continue when you’re ready.'
    ui.panel.showModal()
  }
  function foreground() {
    if (background()) return
    game.resetTime()
    if (!game.paused()) wakeAudio()
  }
  window.addEventListener('blur', game.release)
  window.addEventListener('riftpause', () => {
    nativePaused = true
    interrupt()
  })
  window.addEventListener('riftresume', () => {
    nativePaused = false
    foreground()
  })
  window.addEventListener('pagehide', () => {
    away = true
    interrupt()
  })
  window.addEventListener('pageshow', () => {
    away = false
    foreground()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) interrupt()
    else foreground()
  })
  // A player who switched apps from the pause menu can resume directly
  // from that menu, without needing a second interruption dialog.
  window.addEventListener('pointerdown', wakeAudio, true)
  // Prevent keys from leaking into vehicle, replay or venue handlers while
  // the dialog is on top. Keep native button activation and tab navigation.
  window.addEventListener(
    'keydown',
    (e) => {
      if (!blocked()) {
        if (!e.repeat) wakeAudio()
        return
      }
      e.stopImmediatePropagation()
      if (!['Enter', 'Space', 'Tab'].includes(e.code) || e.repeat) e.preventDefault()
    },
    true,
  )
  ui.resume.onclick = () => {
    if (lost || background()) return
    game.release()
    game.resetTime()
    ui.panel.close()
    wakeAudio()
  }
  function fallback() {
    ui.title.textContent = 'Graphics unavailable'
    ui.message.textContent =
      'You can wait or restart. Restarting ends the current run. Saved progress stays on this device.'
    ui.restart.hidden = false
  }
  game.canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    if (lost) return
    lost = true
    release()
    ui.title.textContent = 'Restoring graphics…'
    ui.message.textContent = 'The game is paused while the graphics processor reconnects.'
    ui.resume.hidden = true
    if (!ui.panel.open) ui.panel.showModal()
    timer = window.setTimeout(fallback, 10000)
  })
  // Three.js registers its own restoration listener when creating the
  // renderer. The context and renderer state are live again at this point.
  game.canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(timer)
    try {
      game.restored()
      lost = false
      ui.title.textContent = 'Graphics restored'
      ui.message.textContent = 'Continue where you left off.'
      ui.restart.hidden = true
      ui.resume.hidden = false
      ui.resume.focus()
    } catch (error) {
      console.error(error)
      fallback()
    }
  })
  return {
    blocked,
    ready() {
      ready = true
      if (background()) interrupt()
    },
  }
}
