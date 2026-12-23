const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
;(async () => {
  const b = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await b.newPage({ hasTouch: true, isMobile: true, viewport: { width: 1280, height: 720 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(70000)
    await p.goto(pathToFileURL(path.resolve('NEON-VELOCITY.html')).href)
    await p.waitForSelector('#load', { state: 'detached' })
    const tap = async (id) => p.tap('#' + id)
    const shot = async (name) => {
      await p.waitForTimeout(850)
      await p.screenshot({ path: 'play-kit/' + name + '.jpg', quality: 96 })
    }
    await shot('01-port')
    await tap('worldCard')
    await shot('02-tour')
    await tap('stage0')
    await shot('03-arcade')
    await tap('pause')
    await tap('noticeButton')
    if (!(await p.isVisible('#dataOffline'))) throw Error('Unexpected advertising configuration')
    await tap('dataClose')
    await tap('worldMenu')
    await tap('travelWorld')
    await tap('fly')
    await p.waitForTimeout(4800)
    await shot('04-flight')
    await tap('pause')
    for (const [i, name] of ['vale', 'magma', 'luna', 'reef'].entries()) {
      await tap('worldMenu')
      await tap('region' + (i + 1))
      await tap('travelWorld')
      await shot('0' + (5 + i) + '-' + name)
      await tap('pause')
    }
    const icon = await p.evaluate(() => {
      const c = document.createElement('canvas')
      c.width = c.height = 512
      const ctx = c.getContext('2d')
      const g = ctx.createLinearGradient(0, 0, 512, 512)
      g.addColorStop(0, '#124652')
      g.addColorStop(0.67, '#071929')
      g.addColorStop(1, '#061120')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 512, 512)
      ctx.translate(90, 104)
      ctx.scale(8.8, 8.8)
      const ink = ctx.createLinearGradient(0, 0, 10, 32)
      ink.addColorStop(0, '#ffe8a4')
      ink.addColorStop(0.49, '#ffc765')
      ink.addColorStop(0.51, '#9ce8d1')
      ink.addColorStop(1, '#57eac8')
      ctx.fillStyle = ink
      ctx.fill(new Path2D(document.querySelector('#brand path').getAttribute('d')))
      return c.toDataURL().split(',')[1]
    })
    fs.writeFileSync('play-kit/icon-512.png', Buffer.from(icon, 'base64'))
    await tap('worldMenu')
    await tap('region0')
    await tap('travelWorld')
    await p.setViewportSize({ width: 1024, height: 500 })
    await p.waitForTimeout(1400)
    await p.evaluate(() => {
      document.getElementById('hud').hidden = true
      const promo = document.createElement('div')
      promo.innerHTML =
        '<div style="color:#ffce75;font-size:22px;letter-spacing:.19em">WORLDS</div><div style="font:italic 800 94px/.86 Barlow;letter-spacing:-.055em">NEON<br>CITY</div>'
      promo.style.cssText =
        'position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;justify-content:center;gap:12px;padding-left:8%;color:#f7fcf5;background:linear-gradient(90deg,#071b26e8,#07192585 30%,transparent 60%);text-shadow:0 2px 20px #0c1527'
      document.body.appendChild(promo)
    })
    await shot('feature-1024x500')
    console.log('Offline capture complete', errors)
    if (errors.length) process.exitCode = 1
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
