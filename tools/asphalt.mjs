// Author a seamless 16 m asphalt tile. R = aggregate, G = tar cuts, B = patchwork and height.
import { spawnSync } from 'node:child_process'
const n = 2048,
  rgb = Buffer.alloc(n * n * 3)
let seed = 376025
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const mix = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t)
function field(period) {
  const v = Float32Array.from({ length: period * period }, random)
  const at = (x, y) => v[(x % period) + (y % period) * period]
  return (x, y) => {
    const u = (x * period) / n,
      w = (y * period) / n,
      i = u | 0,
      j = w | 0
    return mix(mix(at(i, j), at(i + 1, j), u - i), mix(at(i, j + 1), at(i + 1, j + 1), u - i), w - j)
  }
}
const fields = [5, 14, 46, 180, 630].map(field)
for (let y = 0; y < n; y++)
  for (let x = 0; x < n; x++) {
    const k = (x + y * n) * 3
    const a = fields[0](x, y),
      b = fields[1](x, y),
      c = fields[2](x, y),
      d = fields[3](x, y),
      e = fields[4](x, y)
    rgb[k] = Math.min(255, 27 + 47 * c + 41 * d + 42 * e + 63 * random() + 57 * (random() > 0.976))
    rgb[k + 1] = 210 + random() * 45
    rgb[k + 2] = 38 + 89 * a + 53 * b + 30 * c + 21 * d
  }
const index = (x, y) => 3 * ((Math.round(x) & 2047) + (Math.round(y) & 2047) * n)
function split(x, y, a, l, r, branch) {
  for (let i = 0; i < l; i++) {
    if (i % 8 === 0) a += (random() - 0.5) * 0.94
    x += Math.cos(a) + (random() - 0.5) * 0.7
    y += Math.sin(a) + (random() - 0.5) * 0.7
    if (branch && random() < 0.007) split(x, y, a + (random() < 0.5 ? 1 : -1), l * 0.25, r * 0.57, false)
    const width = r * (0.44 + 0.7 * random()) * (1 - (i / l) * 0.73)
    for (let u = -4; u <= 4; u++)
      for (let w = -4; w <= 4; w++) {
        const j = index(x + u, y + w) + 1
        rgb[j] = Math.min(rgb[j], Math.max(12, 120 * (Math.hypot(u, w) - width + 0.35)))
      }
  }
}
for (let i = 0; i < 19; i++)
  split(random() * n, random() * n, random() * 6.28, 60 + random() * 500, 1 + random() * 2.6, true)
for (const [x, y, w, h] of [
  [154, 950, 215, 330],
  [1402, 106, 360, 210],
  [1611, 1322, 107, 565],
]) {
  for (let u = -9; u < w + 9; u++)
    for (let v = -9; v < h + 9; v++) {
      const k = index(x + u, y + v),
        d = Math.min(u, v, w - u, h - v) + random() * 3 + 3 * Math.sin((u + v) * 0.17)
      if (d > 0) {
        rgb[k] *= 0.78
        rgb[k + 2] = rgb[k + 2] * 0.5 + 80
      }
      if (Math.abs(d) < 2) rgb[k + 1] = 70
    }
}
const r = spawnSync(
  'cwebp',
  ['-quiet', '-q', '90', '-sharp_yuv', '-o', 'src/pavement.webp', '--', '-'],
  { input: Buffer.concat([Buffer.from('P6\n2048 2048\n255\n'), rgb]) },
)
if (r.status) throw Error(r.stderr.toString())
