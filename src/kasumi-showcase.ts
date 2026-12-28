import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { ruins } from './demolition'
import { bookshopGlass } from './kasumi-corners'
import { mobile } from './mobile'
import { lotId } from './blocks'
import night from './kasumi-assets/night.hdr?url&inline'
import normal from './kasumi-assets/normal.webp?inline'
import street from './kasumi-assets/street.webp?inline'
import facade from './kasumi-assets/modular_urban_apartments_facade.glb?url&inline'
import service from './kasumi-assets/rollershutter_door.glb?url&inline'
import terrace from './kasumi-assets/outdoor_table_chair_set_01.glb?url&inline'
import cabinet from './kasumi-assets/utility_box_01.glb?url&inline'
import planter from './kasumi-assets/planter_box_01.glb?url&inline'
import lantern from './kasumi-assets/industrial_wall_lamp.glb?url&inline'
import lamp from './kasumi-assets/street_lamp_02.glb?url&inline'

type Placement = [x: number, z: number, yaw: number, height?: number]
const half = Math.PI / 2
const library: [string, string, Placement[]][] = [
  ['arcade', facade, [[-15.94, 48, half]]],
  [
    'terrace',
    terrace,
    [
      [15.12, 24, 0],
      [-15.08, 25, 0],
    ],
  ],
  [
    'switchgear',
    cabinet,
    [
      [11.98, 22.2, -half],
      [-11.98, 22.2, half],
    ],
  ],
  ['dispatch', service, [[-15.77, 55, half]]],
  [
    'trough',
    planter,
    [
      [11.48, 23.45, half],
      [-11.48, 23.45, half],
      [11.48, 24.44, half],
      [-11.48, 24.44, half],
    ],
  ],
  [
    'sconce',
    lantern,
    [
      [-15.84, 46.65, half, 2.32],
      [-15.84, 49.35, half, 2.32],
    ],
  ],
  [
    'lantern',
    lamp,
    [
      [-15.52, 44.02, half, 1.6],
      [-15.52, 51.98, half, 1.6],
    ],
  ],
]

export function showcase(scene: T.Scene) {
  const district = new T.Group()
  district.name = 'Kasumi imports'
  scene.add(district)
  const parts: { mesh: T.InstancedMesh; id: string; limit: number; index: number }[] = []
  const bookstore=new T.Group()
  bookstore.name='Kasumi Books • restored bays'
  district.add(bookstore)
  const materials = new Map<T.MeshStandardMaterial, number>()
  const uniforms = {
    scan: { value: null as T.Texture | null },
    scanNormal: { value: null as T.Texture | null },
    scanned: { value: 0 },
  }
  let roadStarted = false,
    started = false,
    busy = false,
    next = 0,
    hdr: T.Texture | undefined
  const loader = new GLTFLoader()
  async function surfaces() {
    const textures = new T.TextureLoader()
    const [d, n] = await Promise.all([street, normal].map((url) => textures.loadAsync(url)))
    for (const t of [d, n]) {
      t.wrapS = t.wrapT = T.RepeatWrapping
      t.anisotropy = 4
    }
    uniforms.scan.value = d
    uniforms.scanNormal.value = n
  }
  async function model(index: number) {
    const [name, url, positions] = library[index]
    const root = (await loader.loadAsync(url)).scene
    if (name === 'arcade') {
      // Five 2.94m bays on each of two storeys, wrapping both elevations.
      // Reuse the same decoded joinery and wall cutouts as the west arcade.
      for(const module of root.children.filter(child=>child.name.includes('window'))){
        module.traverse(child=>{
          if(!(child instanceof T.Mesh))return
          const mat=(child.material as T.MeshStandardMaterial).clone()
          if(mat.transparent){mat.opacity=.26;mat.depthWrite=false}
          else if(mat.name.includes('plaster'))mat.color.set(0x846656)
          const bays=new T.InstancedMesh(child.geometry,mat,20)
          let i=0
          for(const y of [5.25,9.6])for(let bay=0;bay<5;bay++){
            const u=17.54+2.94*bay
            for(const side of [0,1]){
              const transform=new T.Matrix4().makeRotationY(side?half:0)
              transform.setPosition(side?-14.38:-u,y,side?-u:-14.38)
              transform.scale(new T.Vector3(.98,4/3,1))
              bays.setMatrixAt(i++,transform.multiply(new T.Matrix4().makeTranslation(1.5,0,0)))
            }
          }
          bays.layers.enable(2)
          bays.layers.enable(5)
          bookstore.add(bays)
        })
      }
      // This kit uses the right-hand sill as the origin. Pair the matching
      // cutouts with the joinery instead of centering the parts independently.
      for (const m of root.children.slice()) {
        const trim = m.name.startsWith('cornice')
        m.position.set(1.5, trim ? 3 : 0, 0)
        if (m.name.includes('window') || trim) {
          m.position.x -= 3
          const other = m.clone()
          other.position.x += 6
          root.add(other)
        }
        if (trim) {
          const middle = m.clone()
          middle.position.x += 3
          root.add(middle)
        }
      }
    }
    root.updateMatrixWorld()
    const bounds = new T.Box3().setFromObject(root)
    const center = bounds.getCenter(new T.Vector3())
    const offset = new T.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z)
    const grouped = new Map<string, T.Matrix4[]>()
    for (const [x, z, yaw, y = 0.24] of positions) {
      const owner = lotId(Math.sign(x) * 38, Math.sign(z) * 38)
      if (!grouped.has(owner)) grouped.set(owner, [])
      grouped
        .get(owner)!
        .push(new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z).multiply(offset))
    }
    root.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return
      const mat = obj.material as T.MeshStandardMaterial
      if (!materials.has(mat)) {
        materials.set(mat, mat.roughness)
        if (mat.name === 'street_lamp_02_glass' || mat.name === 'industrial_wall_lamp_glass') {
          mat.emissive.set(0xffb559)
          mat.emissiveIntensity = 1.7
          mat.depthWrite = false
        }
        if (mat.name.includes('bulb') || mat.emissiveMap) {
          mat.emissive.set(0xffcb86)
          mat.emissiveIntensity = 2.8
        }
      }
      for (const [id, poses] of grouped) {
        const mesh = new T.InstancedMesh(obj.geometry, mat, poses.length)
        mesh.name = name
        poses.forEach((pose, i) =>
          mesh.setMatrixAt(i, new T.Matrix4().multiplyMatrices(pose, obj.matrixWorld)),
        )
        mesh.layers.enable(2)
        mesh.layers.enable(5)
        mesh.visible = false
        district.add(mesh)
        parts.push({ mesh, id, limit: name === 'arcade' || name === 'dispatch' ? 92 : 47, index })
      }
    })
  }
  function failed(err: unknown) {
    console.warn('Kasumi asset unavailable', err)
  }
  function update(pos: T.Vector3, away: boolean, level: number, wet: number, day: number) {
    const distance = Math.max(Math.abs(pos.x), Math.abs(pos.z), pos.y)
    district.visible = !away && level >= 2 && distance < 115
    // Share the asphalt pair across the city without streaming station meshes.
    const paved = !away && level >= 2 && pos.y < 32
    if (paved && !roadStarted) {
      roadStarted = true
      surfaces().catch(failed)
    }
    if (district.visible) {
      if (!started) {
        started = true
        if (!mobile)
          new HDRLoader().load(
            night,
            (t) => {
              t.mapping = T.EquirectangularReflectionMapping
              hdr = t
            },
            undefined,
            failed,
          )
      }
      const count = level > 2 && !mobile ? library.length : 3
      if (!busy && next < count) {
        busy = true
        model(next++)
          .catch(failed)
          .finally(() => {
            busy = false
          })
      }
      for (const { mesh, id, limit, index } of parts) {
        const sphere = mesh
        if (!sphere.boundingSphere) sphere.computeBoundingSphere()
        mesh.visible =
          index < count &&
          !ruins.has(id) &&
          pos.distanceToSquared(sphere.boundingSphere!.center) < limit * limit
      }
      for (const [m, rough] of materials)
        m.roughness = rough * (1 - (m.transparent ? 0.06 : 0.24) * wet)
    }
    bookstore.visible=district.visible&&!mobile&&level>2&&bookstore.children.length>0&&!ruins.has('-38:-38')
    bookshopGlass.visible=!bookstore.visible
    uniforms.scanned.value = paved && uniforms.scan.value ? 1 : 0
    return district.visible && day < 0.12 ? hdr : undefined
  }
  return { uniforms, update }
}
