const { chromium } = require('playwright')
const assert = require('assert/strict')
// Run after npm run bundle, with Playwright available to Node.
const TARGET_URL = require('node:url').pathToFileURL(
  require('node:path').resolve('NEON-VELOCITY.html'),
).href
;(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: false })
  try {
    const p = await b.newPage({
      viewport: { width: 915, height: 412 },
      deviceScaleFactor: 1.3,
      isMobile: true,
      hasTouch: true,
    })
    p.setDefaultTimeout(26000)
    let errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message.slice(0, 350))
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text().slice(0, 400))
      }
    })
    await p.addInitScript(() => {
      window.framesDriven = 0
      window.__driveProbe = (r, c) => {
        window.renderer = r
        return (x, z) => {
          window.framesDriven++
          window.pos = [x, z]
        }
      }
      const Audio = window.AudioContext
      window.AudioContext = class extends Audio {
        constructor(...args) {
          super(...args)
          window.soundCtx = this
          this.suspensions = 0
        }
        suspend() {
          this.suspensions++
          return super.suspend()
        }
      }
    })
    const tap = (id) => p.locator('#' + id).tap()
    const state = () => p.evaluate(() => [window.framesDriven, ...(window.pos || [])])
    const emit = (...evts) =>
      p.evaluate((names) => names.forEach((name) => window.dispatchEvent(new Event(name))), evts)
    const load = async (url) => {
      await p.goto(url)
      await p.waitForSelector('#load', { state: 'detached', timeout: 95000 })
    }
    const lose = async (selector) =>
      p.evaluate(async (s) => {
        const canvas = document.querySelector(s)
        const gl = canvas.getContext('webgl2')
        const ext = gl.getExtension('WEBGL_lose_context')
        if (!ext) throw Error('Missing extension')
        const event = (name) =>
          new Promise((res, reject) => {
            const timeout = setTimeout(() => reject(new Error('Missing ' + name)), 12000)
            canvas.addEventListener(
              name,
              () => {
                clearTimeout(timeout)
                res(true)
              },
              { once: true },
            )
          })
        const lost = event('webglcontextlost')
        ext.loseContext()
        await lost
        window.restore = async () => {
          const done = event('webglcontextrestored')
          ext.restoreContext()
          await done
        }
      }, selector)
    const restore = async () => {
      await p.waitForTimeout(400)
      await p.evaluate(() => window.restore())
    }
    await load(TARGET_URL)
    await p.waitForSelector('#displayRig canvas')
    await emit('riftpause', 'riftpause', 'riftresume')
    assert(await p.isVisible('#menu'))
    assert(!(await p.isVisible('#interruption')))
    await lose('#displayRig canvas')
    await restore()
    await p.waitForTimeout(500)
    console.log('Garage restore and menu state passed')
    await tap('resume')
    await p.waitForFunction(() => window.framesDriven > 4)
    await tap('sound')
    await p.keyboard.down('w')
    await p.waitForTimeout(1250)
    await emit('riftpause', 'riftpause', 'pagehide', 'riftresume', 'pageshow')
    await p.waitForSelector('#returnToGame')
    const frozen = await state()
    await p.waitForTimeout(700)
    assert.deepEqual(await state(), frozen)
    assert.equal(await p.evaluate(() => window.soundCtx.state), 'suspended')
    await p.keyboard.up('w')
    await tap('returnToGame')
    await p.waitForFunction((n) => window.framesDriven > n + 8, frozen[0])
    await p.waitForFunction(() => window.soundCtx.state === 'running', null, { timeout: 4000 })
    assert.equal(await p.evaluate(() => window.soundCtx.suspensions), 1)
    console.log('Audio resumed after one suspension')
    console.log('Suspended position, audio and resume passed', frozen)
    await lose('body>canvas')
    await p.waitForSelector('#interruption')
    const old = await state()
    await p.waitForSelector('#reloadGame')
    assert.deepEqual(await state(), old)
    console.log('Prolonged context loss offered restart without losing the run')
    await restore()
    await p.waitForSelector('#returnToGame')
    assert.deepEqual(await state(), old)
    await tap('returnToGame')
    await p.waitForFunction((n) => window.framesDriven > n + 20, old[0])
    assert.equal(await p.evaluate(() => window.renderer.getContext().getError()), 0)
    console.log('Drive restored', old, await state())
    await tap('pause')
    await p.locator('.dock button').filter({ hasText: 'Worlds' }).tap()
    for (const id of ['travel', 'districtTab', 'fast']) await tap(id)
    await p.locator('#metroPorts button').first().tap()
    await tap('enterVenue')
    await p.waitForSelector('#returnCar')
    await emit('riftpause', 'riftresume')
    await tap('returnToGame')
    assert(await p.isVisible('#returnCar'))
    await tap('returnCar')
    console.log('Interior kept')
    await load(TARGET_URL + '#storm')
    await tap('surge')
    await p.waitForTimeout(1100)
    await lose('body>canvas')
    await p.waitForSelector('#interruption')
    const timer = await p.textContent('#timer')
    await restore()
    assert.equal(timer, await p.textContent('#timer'))
    await tap('returnToGame')
    await p.waitForFunction((x) => document.getElementById('timer').textContent !== x, timer)
    console.log('Stormline resumed', timer, await p.textContent('#timer'))
    assert.deepEqual(errors, [])
    // Force only the first boot to fail. The built-in retry should start the garage.
    await p.addInitScript(() => {
      if (sessionStorage.getItem('retrycheck')) return
      sessionStorage.setItem('retrycheck', '1')
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type === 'webgl2' ? null : get.call(this, type, ...args)
      }
    })
    await p.goto(TARGET_URL + '?retry')
    await p.waitForSelector('#reloadGame')
    assert.equal(await p.textContent('#reloadGame'), 'Try again')
    assert(errors.some((e) => e.includes('Error creating WebGL context')))
    errors.length = 0
    await tap('reloadGame')
    await p.waitForSelector('#displayRig canvas', { timeout: 80000 })
    assert.deepEqual(errors, [])
    console.log('Graphics startup retry reached garage')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
