import * as T from 'three'
import { mobile } from './mobile'
import apartmentsUrl from './apartments.webp?inline'
import palmUrl from './palm.webp?inline'
import shopUrl from './retail.webp?inline'
import marketUrl from './market-wall.webp?inline'
import towerUrl from './towers.webp?inline'

// Keep one decoded source per atlas. Districts can use different UV crops
// on clones while sharing the same underlying WebGL texture.
const loader = new T.TextureLoader()
const pending: Promise<void>[] = []
function atlas(url: string) {
  let map!: T.Texture
  pending.push(
    new Promise<void>((done) => {
      map = loader.load(
        url,
        () => done(),
        undefined,
        () => done(),
      )
    }),
  )
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = mobile ? 1 : 4
  return map
}
export const homes = atlas(apartmentsUrl),
  retail = atlas(shopUrl),
  shopWall = atlas(marketUrl),
  palms = atlas(palmUrl),
  towersMap = atlas(towerUrl)
import districtUrl from './districts.webp?inline'
export const townMap = atlas(districtUrl)
export const surfacesReady = Promise.all(pending)
