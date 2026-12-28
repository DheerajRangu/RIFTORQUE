import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvas, texture } from './car'
import { climate } from './climate'
import { build, profile } from './figure'

// Frontage kits share the shop's local frame. Only the central entrance
// has a fabric overhang. The equipment stays against the side piers.
function frontage(style: number) {
  const { box, add, finish } = build()
  const oak = 0x975532,
    ebony = 0x382822,
    brass = 0xc19757,
    iron = 0x25323a
  const frame = [oak, 0x526e78, 0x5f4331, iron][style]
  for (const s of [-1, 1]) {
    box(frame, s * 6.77, 1.87, 0.097, 0.38, 3.27, 0.32)
    box(iron, s * 6.77, 0.454, 0.131, 0.412, 0.397, 0.317)
    for (const y of [0.68, 3.21]) box(brass, s * 6.77, y, 0.136, 0.403, 0.063, 0.346)
    box(frame, s * 1.14, 1.894, 0.106, 0.142, 3.23, 0.235)
    box(frame, s * 3.98, 0.497, 0.098, 5.62, 0.451, 0.187)
    box(iron, s * 3.98, 0.284, 0.088, 5.62, 0.102, 0.221)
    box(brass, s * 3.98, 0.736, 0.158, 5.65, 0.041, 0.145)
    if (style === 0 || style === 2) {
      for (let i = 0; i < 7; i++)
        box(i % 2 ? oak : ebony, s * (5.42 + i * 0.171), 2.038, 0.194, 0.062, 2.625, 0.148)
      for (let i = 0; i < 5; i++) box(ebony, s * (1.68 + i * 0.82), 3.086, 0.208, 0.039, 0.54, 0.082)
      box(ebony, s * 3.37, 2.838, 0.185, 4.52, 0.092, 0.127)
    }
  }
  if (style === 0) {
    box(ebony, 0, 3.326, 0.26, 5.412, 0.122, 0.213)
    for (const s of [-1, 1]) {
      const x = s * 2.46
      box(iron, x, 3.276, 0.462, 0.046, 0.077, 0.799)
      box(iron, x, 3.098, 0.786, 0.027, 0.384, 0.027)
      const ribs: [number, number, number][] = []
      for (let n = 0; n <= 8; n++) {
        const r = 0.142 + 0.153 * Math.pow(Math.sin((n * Math.PI) / 8), 0.45)
        ribs.push([n * 0.108 - 0.432, r, r])
      }
      add(profile(ribs, 10), 0xff5c27, x, 2.613, 0.786)
      for (const y of [2.17, 3.045])
        add(new T.CylinderGeometry(0.19, 0.19, 0.081, 12), ebony, x, y, 0.786)
    }
  } else if (style === 1) {
    // Vend a row of individual bottles behind the raised bezel.
    box(0xb93427, 5.917, 1.29, 0.483, 1.256, 2.069, 0.83)
    box(0xe6f6ff, 5.917, 1.695, 0.903, 1.157, 1.051, 0.055)
    const palette = [0x258595, 0xe1a845, 0xc13327, 0x487da2, 0xacc75f]
    for (let row = 0; row < 3; row++) {
      const y = 1.308 + 0.328 * row
      box(0x2a4558, 5.917, y - 0.113, 0.957, 1.169, 0.089, 0.092)
      for (let col = 0; col < 8; col++) {
        const x = 5.444 + col * 0.135
        box(palette[(row * 2 + col) % 5], x, y + 0.04, 0.955, 0.093, 0.194, 0.069)
        box(0xfff4da, x, y + 0.038, 0.994, 0.094, 0.061, 0.011)
        box(0x71eeff, x, y - 0.114, 1.008, 0.072, 0.024, 0.014)
      }
    }
    box(iron, 5.911, 0.627, 0.909, 0.915, 0.267, 0.077)
    box(0x0c151b, 5.911, 0.607, 0.956, 0.856, 0.169, 0.019)
    box(iron, 6.267, 1.019, 0.911, 0.284, 0.219, 0.061)
    box(0x93ffe2, 6.267, 1.063, 0.947, 0.222, 0.061, 0.013)
  } else if (style === 2) {
    for (let j = -8; j <= 8; j++) {
      box(j % 2 === 0 ? 0xefdaad : 0x17645c, j * 0.726, 3.267, 0.793, 0.728, 0.082, 1.56, 0)
      box(j % 2 === 0 ? 0xefdaad : 0x17645c, j * 0.726, 3.177, 1.544, 0.728, 0.207, 0.055)
    }
  } else {
    for (const s of [-1, 1]) {
      for (let n = 0; n < 6; n++)
        box(n % 2 ? iron : 0x657680, s * (5.27 + 0.226 * n), 2.036, 0.243, 0.131, 2.683, 0.171)
      box(brass, s * 4.959, 2.056, 0.109, 0.035, 2.654, 0.111)
    }
  }
  const mat = new T.MeshBasicMaterial({ vertexColors: true })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 localFrame; varying vec3 sideFrame;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocalFrame=position;sideFrame=normal;',
      )
    shader.fragmentShader =
      'varying vec3 localFrame; varying vec3 sideFrame;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      float x=abs(localFrame.x);
      float y=localFrame.y;
      float sun=.67+.23*sideFrame.z+.16*sideFrame.y;
      float grain=sin(97.*x+sin(5.*y+12.*x)+3.*sin(13.*x));
      float wear=1.-smoothstep(.024,.12,fwidth(x));
      diffuseColor.rgb*=sun*(.53+.54*smoothstep(.25,1.4,y))*(1.+.105*grain*wear);
      if(abs(x-2.46)<.33 && abs(y-2.612)<.43 && localFrame.z>.45){
        float rib=pow(.5+.5*cos(y*114.),4.)*(1.-smoothstep(.013,.065,fwidth(y)));
        diffuseColor.rgb*=vec3(1.72,2.31,2.21)*(.89+.31*sideFrame.z)*(1.-.37*rib);
      }`,
      )
  }
  return { mat, geometry: finish() }
}

export const fronts = [0, 1, 2, 3].map(frontage)

// Folded indigo noren with hand-set type. Its top edge is fixed to the rail.
function noren() {
  const c = canvas(1024, 256)
  c.fillStyle = '#202d42'
  c.fillRect(0, 0, 1024, 256)
  c.fillStyle = '#ffe4bd'
  c.textAlign = 'center'
  c.font = 'bold 122px serif'
  ;[...'らーめん'].forEach((letter, i) => c.fillText(letter, 128 + i * 256, 172))
  c.fillRect(0, 227, 1024, 4)
  const panels = []
  for (let j = 0; j < 4; j++) {
    const g = new T.PlaneGeometry(0.797, 0.738, 10, 4)
    const uv = g.attributes.uv,
      p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      p.setXYZ(
        i,
        (j - 1.5) * 0.821 + p.getX(i),
        p.getY(i) + 2.929,
        0.351 + 0.048 * Math.sin(u * 11 + j) + 0.035 * (1 - v),
      )
      uv.setX(i, (u + j) / 4)
    }
    g.computeVertexNormals()
    panels.push(g)
  }
  const mat = new T.MeshBasicMaterial({ map: texture(c), side: T.DoubleSide })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.fabricTime = climate.windTime
    shader.vertexShader =
      'uniform float fabricTime; varying float pleat;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      float fold=sin(position.x*6.+fabricTime*2.1+instanceMatrix[3].x);
      transformed.z+=.081*(1.-uv.y)*fold;
      pleat=.83+.15*cos(position.x*13.)+.035*fold;`,
      )
    shader.fragmentShader =
      'varying float pleat;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb*=pleat;',
      )
  }
  return { mat, geometry: mergeGeometries(panels) }
}
export const curtain = noren()
