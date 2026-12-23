const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const dir = path.join(__dirname, '../../NeonUnity/Assets/Resources')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage()
    page.on('pageerror', console.error)
    await page.route('**/bake.html', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<title>Bake</title>' }),
    )
    await page.goto('http://localhost:5196/bake.html')
    const buffers = []
    await page.exposeFunction('appendChunk', (chunk) => buffers.push(Buffer.from(chunk, 'base64')))
    await page.exposeFunction('saveTexture', (id, filename, data) => {
      if (!Number.isInteger(id) || (filename && !/^[a-z]+\.png$/.test(filename)))
        throw Error('Bad texture')
      const file = path.join(dir, 'Surface' + id + '.png')
      if (filename) fs.copyFileSync(path.join(__dirname, '../src', filename), file)
      else fs.writeFileSync(file, Buffer.from(data, 'base64'))
    })
    const summary = await page.evaluate(async () => (await import('/tools/capture.js')).capture())
    if (summary.groups.includes(0)) throw Error(JSON.stringify(summary))
    fs.writeFileSync(path.join(dir, 'Meridian.bytes'), Buffer.concat(buffers))
    fs.copyFileSync(path.join(__dirname, '../src/bay.png'), path.join(dir, 'Horizon.png'))
    console.log(summary)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
