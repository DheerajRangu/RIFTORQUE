import { execFileSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
// Source PNGs are retained. Offline builds import these compressed copies.
for (const file of readdirSync('src').filter((file) => file.endsWith('.png'))) {
  execFileSync('cwebp', [
    '-quiet',
    '-mt',
    '-q',
    '92',
    '-alpha_q',
    '94',
    '-sharp_yuv',
    'src/' + file,
    '-o',
    'src/' + file.replace('.png', '.webp'),
  ])
}
