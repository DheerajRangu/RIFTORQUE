// Convert the Vite output to a single, offline document.
import { readFileSync, writeFileSync } from 'node:fs'
const read = (file) => readFileSync(file, 'utf8')
let html = read('dist/index.html')
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"\s*\/?>/, (_, path) => {
  const css = read('dist/' + path).replace(/url\(([^)]+)\)/g, (_, url) => {
    const file = url.replace(/["']/g, '')
    if (file.startsWith('data:')) return 'url(' + file + ')'
    const type = file.split('.').pop()
    const mime = { webp:'image/webp', jpg:'image/jpeg', png:'image/png' }[type] ?? 'font/' + type
    return (
      'url(data:' + mime + ';base64,' + readFileSync('dist/assets/' + file).toString('base64') + ')'
    )
  })
  return '<style>' + css + '</style>'
})
html = html.replace(
  /<script type="module"[^>]*src="([^"]+)"><\/script>/,
  (_, path) =>
    '<script type="module">' + read('dist/' + path).replace(/<\/script/gi, '<\\/script') + '</script>',
)
if (!html.includes('<style>') || !html.includes('<script type="module">') || html.includes('src="./assets/')) {
  throw new Error('Expected inline styles and script. Check Vite output paths.')
}
const licenses = [
  'three',
  '@dimforge/rapier3d-compat',
  '@fontsource/barlow',
  '@fontsource/barlow-condensed',
]
  .map((name) => name + '\n' + read('node_modules/' + name + '/LICENSE'))
  .join('\n\n') + '\n' + read('src/kasumi-assets/CAR.md') + '\n' + read('src/kasumi-assets/SOURCES.md')
writeFileSync('dist/LICENSES.txt', licenses)
writeFileSync('NEON-VELOCITY.html', html + '\n<!--\n' + licenses + '\n-->')
