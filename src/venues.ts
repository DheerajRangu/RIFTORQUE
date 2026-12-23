import * as T from 'three'
import { SetPiece } from './streetscape'
import { venues, type Solid } from './local-life'
import { mobile } from './mobile'
import { canvas, texture } from './car'

const dark = 0x20262b,
  walnut = 0x724632,
  stone = 0x948c7d,
  linen = 0xf5e8cf,
  metal = 0x535b64
const glass = new T.MeshPhysicalMaterial({
  transparent: true,
  opacity: 0.24,
  color: 0x8ac9d5,
  roughness: 0.15,
  depthWrite: false,
})
const bulb = new T.MeshBasicMaterial()
const warm = new T.MeshStandardMaterial({ roughness: 0.69 })
const sphere = new T.SphereGeometry(0.5, 12, 9),
  cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 20)
const pane = new T.BoxGeometry()
// Fixed areas share the same mesh batches as the city. Only the active
// venue owns instances and sign textures. The door leaves move separately.
export function buildVenue(i: number) {
  const room = new T.Scene(),
    g = new SetPiece(),
    v = venues[i],
    a = v.accent
  const wood = i === 7 ? 0xa37043 : i === 5 ? 0x925c3c : walnut
  const industrial = i === 4 || i === 3 || i === 6
  const food = i === 1 || i === 7,
    cafe = food || i === 2 || i === 5
  const solids: Solid[] = []
  function block(c: number, x: number, z: number, w: number, h: number, d: number) {
    solids.push({ x, z, w, d })
    g.box(c, x, h / 2, z, w, h, d)
  }
  function post(c: number, x: number, y: number, z: number, w: number, h: number, d = w) {
    g.addPart(cylinder, warm, c, x, y, z, w, h, d)
  }
  function oval(c: number, x: number, y: number, z: number, w: number, h: number, d = w, lit = false) {
    g.addPart(sphere, lit ? bulb : warm, c, x, y, z, w, h, d)
  }
  function plant(x: number, z: number) {
    post(stone, x, 0.28, z, 0.57, 0.56)
    post(dark, x, 0.55, z, 0.51, 0.04)
    for (let j = 0; j < 15; j++) {
      const angle = j * 2.4
      g.addPart(
        sphere,
        warm,
        [0x315b32, 0x52783b, 0x668442][j % 3],
        x + 0.19 * Math.sin(angle),
        0.84 + (j % 4) * 0.17,
        z + 0.19 * Math.cos(angle),
        0.19,
        1.06,
        0.083,
        angle,
        0,
        0.39 + (j % 4) * 0.16,
      )
    }
  }
  const walls = industrial ? 0x424e5b : i === 1 ? 0x4e342a : i === 5 ? wood : 0xb5a78b
  room.add(g, new T.HemisphereLight(0xfff0dc, 0xbc9e91, 1.14))
  room.background = new T.Color(0x1d2126)
  for (const s of [-1, 1]) {
    const lamp = new T.PointLight(industrial ? 0xc1e7ff : 0xffd59f, 42, 12, 2)
    lamp.position.set(s * 2.48, 3.45, -1.05)
    room.add(lamp)
    g.box(walls, s * 6, 2, 0, 0.18, 4.15, 12)
    g.box(dark, s * 5.87, 0.13, 0, 0.06, 0.26, 12)
    g.box(industrial ? dark : wood, s * 5.89, 2.78, -1, 0.08, 0.22, 10)
    g.box(dark, s * 4.65, 1.98, 2.7, 2.72, 4, 0.22)
    g.box(dark, s * 1.34, 1.67, 2.7, 0.1, 3.35, 0.14)
    g.box(metal, s * 3.3, 1.67, 2.7, 0.1, 3.35, 0.14)
    g.addPart(pane, glass, 0xffffff, s * 2.31, 1.62, 2.7, 1.9, 3.22, 0.08)
    g.lit(a, s * 2.32, 1.05, 2.76, 1.87, 0.036, 0.035)
    g.tile(i === 4 ? 3 : food ? 5 : 12, s * 4.7, 1.63, 2.85, 2.4, 3.1, 0.06)
    g.lit(a, s * 4.65, 3.26, 2.85, 2.63, 0.061, 0.13)
    plant(s * 3.58, 3.55)
    plant(s * 5.12, -4.9)
    g.box(dark, s * 3.9, 1.9, 6, 4.2, 3.8, 0.18)
    g.tile(industrial ? 11 : 8, s * 3.9, 1.95, 5.87, 4.1, 3.79, 0.09)
    for (let n = 0; n < 5; n++) {
      const z = 1.8 - 1.64 * n
      const x = s * (food ? 3.74 : 3.1)
      if (industrial) {
        g.box(metal, x, 3.88, z, 3.63, 0.12, 0.35)
        g.lit(0xe1f4ff, x, 3.78, z, 3.41, 0.06, 0.24)
      } else {
        post(dark, x, 3.59, z, 0.023, 0.78)
        post(dark, x, 3.28, z, 0.24, 0.14)
        oval(i === 1 ? 0xff9560 : 0xffde9a, x, 3, z, 0.5, 0.55, 0.5, true)
        post(dark, x, 2.74, z, 0.25, 0.07)
      }
      g.box(dark, s * 5.84, 1.97, z, 0.11, 3.93, 0.13)
    }
  }
  g.box(dark, 0, 2, 6, 3.69, 4, 0.17)
  g.sign('←   EXIT     /    出口', '#123f33', '#dfffdb', 0, 2.7, 5.83, 2, 0.55, 0.08, Math.PI)
  g.box(industrial ? metal : dark, 0, 4.1, 0, 12.1, 0.24, 12)
  for (let j = -11; j <= 11; j++)
    g.box(industrial ? 0x242b32 : wood, j * 0.52, 3.945, 0, 0.105, 0.18, 12)
  g.box(walls, 0, 2, -6, 12, 4.1, 0.18)
  for (let k = 0; k < 44; k++)
    g.box(industrial ? metal : wood, -5.8 + k * 0.27, 1.94, -5.85, 0.115, 3.88, 0.12)
  g.box(dark, 0, 3.62, 2.7, 11.98, 0.77, 0.36)
  const hex = '#' + a.toString(16).padStart(6, '0')
  g.sign(v.sign, '#121c23', hex, 0, 3.55, 2.92, 4.12, 0.76, 0.08)
  g.lit(a, 0, 3.205, 2.85, 6.5, 0.043, 0.14)
  g.sign(v.sign, '#192125', hex, 0, 2.89, -5.64, 4.86, 1.05, 0.16)
  g.lit(a, 0, 0.02, 2.7, 2.65, 0.024, 0.085)
  const door = [-1, 1].map((s) => {
    const panel = new SetPiece()
    panel.addPart(pane, glass, 0xffffff, 0, 1.6, 0, 1.29, 3.2, 0.063)
    for (const k of [-1, 1]) panel.box(dark, k * 0.622, 1.61, 0, 0.049, 3.19, 0.1)
    panel.lit(a, 0, 1.05, 0, 1.22, 0.036, 0.071)
    panel.box(metal, -s * 0.51, 1.18, 0.07, 0.042, 0.55, 0.041)
    panel.build()
    room.add(panel)
    return panel
  })
  // Service counter with ribbed veneer, indirect toe lighting and a card reader.
  block(industrial ? metal : wood, 0, -3.65, 5.7, 1.02, 1.02)
  for (let j = -20; j <= 20; j++)
    g.box(industrial ? dark : 0x573a25, j * 0.138, 0.51, -3.12, 0.064, 0.9, 0.073)
  g.box(industrial ? 0xa1a8b0 : linen, 0, 1.07, -3.65, 5.94, 0.116, 1.21)
  g.lit(a, 0, 0.13, -3.056, 5.62, 0.032, 0.031)
  g.lit(a, 0, 0.027, -2.21, 1.44, 0.02, 0.048)
  g.box(dark, 1.59, 1.22, -3.49, 0.28, 0.19, 0.32)
  g.box(dark, 1.59, 1.41, -3.49, 0.62, 0.36, 0.052)
  g.lit(a, 1.59, 1.41, -3.458, 0.54, 0.26, 0.016)
  for (const s of [-1, 1]) {
    if (cafe) {
      for (let j = 0; j < 2; j++) {
        const z = 0.81 - j * 2.72,
          x = s * 3.93
        block(wood, x, z, 1.62, 0.13, 1.3)
        post(metal, x, 0.38, z, 0.14, 0.74)
        g.box(wood, x, 0.78, z, 1.7, 0.09, 1.35)
        for (const k of [-1, 1]) {
          const cx = x + k * 1.04
          block(wood, cx, z, 0.46, 0.42, 0.91)
          g.box(i === 1 ? 0x782e24 : 0x335355, cx, 0.45, z, 0.57, 0.13, 0.96)
          g.box(wood, cx + k * 0.27, 0.72, z, 0.09, 0.69, 0.92)
          post(linen, x + k * 0.5, 0.85, z, 0.41, 0.032)
          post(a, x + k * 0.49, 0.94, z + 0.22, 0.105, 0.19)
          if (i === 1 || i === 7)
            oval(i === 1 ? 0xb05b2a : 0xdf9c4b, x + k * 0.5, 0.9, z, 0.24, 0.105, 0.17)
        }
        post(dark, x, 0.95, z, 0.16, 0.24)
        oval(0x568448, x, 1.15, z, 0.32, 0.29)
      }
      g.tile(
        i === 7 ? 5 : i === 5 ? 15 : i === 2 ? 12 : 0,
        5.8 * s,
        1.67,
        -0.59,
        6,
        2.8,
        0.06,
        (-s * Math.PI) / 2,
      )
    } else if (i === 4) {
      block(0x89342b, s * 4.95, -0.43, 1.62, 1.1, 5.3)
      g.box(metal, s * 4.95, 1.15, -0.43, 1.71, 0.13, 5.38)
      for (let j = -2; j <= 2; j++) {
        post(dark, s * 4.89, 1.4, j - 0.45, 0.89, 0.39)
        post(metal, s * 4.89, 1.6, j - 0.45, 0.51, 0.044)
      }
      g.tile(3, 5.84 * s, 2.55, -0.44, 5.31, 2.42, 0.09, (-s * Math.PI) / 2)
    } else {
      for (const z of [1, -1.32]) {
        block(i === 0 ? 0x275957 : dark, s * 4, z, 2.43, 0.48, 0.91)
        g.box(i === 0 ? 0x275957 : metal, s * 4, 0.77, z - 0.39, 2.43, 0.65, 0.21)
        for (const k of [-1, 0, 1])
          g.box(i === 0 ? 0x356c69 : 0x315371, s * 4 + k * 0.79, 0.55, z, 0.77, 0.17, 0.73)
      }
      if (i === 0) {
        g.box(metal, 5.81 * s, 1.5, -0.65, 0.13, 3, 3.21)
        g.box(dark, 5.72 * s, 1.5, -0.65, 0.11, 3, 0.043)
        g.lit(a, 5.73 * s, 3.14, -0.65, 0.12, 0.09, 1.35)
      } else {
        const ctx = canvas(768, 288)
        ctx.fillStyle = '#101b22'
        ctx.fillRect(0, 0, 768, 288)
        ctx.font = 'bold 30px sans-serif'
        ctx.fillStyle = '#ffcb75'
        ctx.fillText(i === 3 ? 'EXPRESS    /    急行' : 'FLIGHTS    /    出発', 28, 49)
        ;['Kasumi', 'Royal Marina', 'Mountain Heights', 'Old Town'].forEach((stop, j) => {
          ctx.fillStyle = j === 0 ? '#82f3eb' : '#c6d3de'
          ctx.fillText('0' + (j + 1) + '     ' + stop, 28, 109 + 51 * j)
          ctx.fillText(j ? j * 6 + 2 + ' MIN' : 'BOARDING', 550, 109 + 51 * j)
        })
        g.addPart(
          pane,
          new T.MeshBasicMaterial({ map: texture(ctx) }),
          0xffffff,
          5.81 * s,
          2.31,
          -0.56,
          5.3,
          2,
          0.099,
          (-s * Math.PI) / 2,
        )
      }
    }
  }
  if (food) {
    for (const s of [-1, 1]) {
      g.tile(5, s * 3.75, 1.59, -5.68, 2.41, 2.87, 0.11)
      for (let n = 0; n < 5; n++) {
        post(linen, s * (0.42 + 0.19 * n), 1.17, -3.62, 0.14, 0.08)
        oval(i === 7 ? 0xe09643 : 0x874819, s * (0.42 + 0.19 * n), 1.23, -3.62, 0.116, 0.089)
      }
    }
  } else
    for (const s of [-1, 1]) {
      if (i === 0 || i === 2) {
        for (let k = 0; k < 3; k++) {
          const y = 0.94 + k * 0.74
          g.box(dark, s * 3.84, y, -5.59, 1.76, 0.094, 0.39)
          g.lit(a, s * 3.84, y - 0.055, -5.55, 1.71, 0.022, 0.23)
          for (let j = 0; j < 7; j++) {
            const x = s * (3.14 + j * 0.22)
            post(j % 2 ? 0x3f4a42 : 0x67402c, x, y + 0.24, -5.55, 0.128, 0.38)
            post(0x332b28, x, y + 0.498, -5.55, 0.068, 0.168)
            post(j % 3 ? linen : a, x, y + 0.27, -5.55, 0.132, 0.135)
          }
        }
      } else g.tile(i === 4 ? 9 : i === 5 ? 15 : 1, s * 3.82, 1.31, -5.68, 1.51, 2.58, 0.17)
    }
  // Staff and guests share the room batches but face the counter from opposite sides.
  function person(x: number, z: number, turn: number, shirt: number) {
    const npc = new SetPiece()
    const skin = 0xd59b78
    function body(
      c: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      rx = 0,
      rz = 0,
    ) {
      npc.addPart(sphere, warm, c, x, y, z, w, h, d, 0, rz, rx)
    }
    for (const s of [-1, 1]) {
      body(dark, 0.101 * s, 0.657, 0.014, 0.189, 0.594, 0.216, 0.105)
      body(dark, 0.11 * s, 0.265, 0.003, 0.144, 0.487, 0.162, -0.089)
      body(shirt, 0.226 * s, 1.277, 0.038, 0.154, 0.411, 0.174, -0.28, s * 0.128)
      body(shirt, 0.235 * s, 1.109, 0.215, 0.108, 0.376, 0.128, 1.43, 0.1)
      body(skin, 0.236 * s, 1.126, 0.388, 0.088, 0.102, 0.145)
      body(0x18191c, 0.111 * s, 0.062, 0.056, 0.159, 0.139, 0.302)
      body(skin, s * 0.106, 1.586, 0.011, 0.034, 0.064, 0.034)
    }
    body(shirt, 0, 1.158, 0, 0.427, 0.685, 0.322)
    body(shirt, 0, 1.365, 0, 0.502, 0.219, 0.278)
    body(dark, 0, 0.886, 0, 0.391, 0.27, 0.271)
    body(skin, 0, 1.48, 0.024, 0.131, 0.186, 0.14)
    body(skin, 0, 1.594, 0.021, 0.218, 0.292, 0.24)
    body(0x31231e, 0, 1.689, -0.012, 0.246, 0.16, 0.256)
    body(0x31231e, 0, 1.622, -0.051, 0.241, 0.23, 0.177)
    body(skin, 0, 1.577, 0.14, 0.041, 0.048, 0.033)
    if (turn) {
      body(0x31343c, 0, 1.183, -0.172, 0.349, 0.439, 0.16)
      body(0x504737, 0, 1.132, -0.22, 0.317, 0.181, 0.117)
      for (const s of [-1, 1]) body(dark, 0.155 * s, 1.388, -0.103, 0.061, 0.295, 0.061, 0.43)
    } else {
      body(linen, 0, 1.391, 0.131, 0.115, 0.139, 0.036)
      npc.box(a, 0.12, 1.34, 0.134, 0.097, 0.048, 0.015)
    }
    for (const s of [-1, 1]) npc.box(dark, 0.051 * s, 1.601, 0.129, 0.031, 0.009, 0.012)
    npc.build()
    npc.position.set(x, 0, z)
    npc.rotation.y = turn
    room.add(npc)
    return npc
  }
  const staff = person(0.68, -4.58, 0, i === 4 ? 0x415b76 : 0x243337)
  const guest = person(-2.05, -2.49, Math.PI, 0x695445)
  solids.push({ x: -2.05, z: -2.49, w: 0.58, d: 0.48 })
  g.build()
  // Bake contact shadows once per visit. Mirror the room across its floor,
  // disturbing the reflected samples at the grout and across the stone grain.
  const size = 512,
    ctx = canvas(size, size)
  ctx.fillStyle = industrial ? '#61676e' : food ? '#916345' : '#817876'
  ctx.fillRect(0, 0, size, size)
  const img = ctx.getImageData(0, 0, size, size)
  for (let j = 0; j < img.data.length; j += 4) {
    const x = (j / 4) % size,
      y = Math.floor(j / (4 * size))
    const v =
      6 * Math.sin(x * 0.16 + Math.sin(y * 0.05)) +
      Math.random() * 15 -
      7 -
      (x % 64 === 0 || y % 64 === 0 ? 32 : 0)
    for (let k = 0; k < 3; k++) img.data[j + k] += v
  }
  ctx.putImageData(img, 0, 0)
  ctx.filter = 'blur(9px)'
  ctx.fillStyle = '#090603c7'
  for (const b of solids)
    ctx.fillRect(
      ((6 + b.x - b.w / 2) * size) / 12,
      ((6 + b.z - b.d / 2) * size) / 12,
      (b.w * size) / 12,
      (b.d * size) / 12,
    )
  const stoneMap = texture(ctx)
  const target = new T.WebGLRenderTarget(mobile ? 288 : 640, mobile ? 162 : 360)
  const material = new T.ShaderMaterial({
    uniforms: { floorMap: { value: stoneMap }, mirror: { value: target.texture } },
    vertexShader: `varying vec2 st;varying vec4 screen;void main(){st=uv;screen=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=screen;}`,
    fragmentShader: `uniform sampler2D floorMap,mirror;varying vec2 st;varying vec4 screen;
  void main(){
   vec3 grain=texture2D(floorMap,st).rgb;
   vec2 uv=screen.xy/screen.w*.5+.5;
   uv.y=1.-uv.y;
   uv.y+=(grain.r-.2)*.032;
   vec3 reflected=texture2D(mirror,uv).rgb*.5+texture2D(mirror,uv+vec2(0.,.006)).rgb*.25+texture2D(mirror,uv-vec2(0.,.006)).rgb*.25;
   gl_FragColor=vec4(grain*(.44+.56*sin(st.x*3.14))+.21*reflected,1.);
   #include <colorspace_fragment>
  }`,
  })
  const floor = new T.Mesh(new T.PlaneGeometry(12, 12), material)
  floor.rotation.x = -Math.PI / 2
  room.add(floor)
  const eye = new T.PerspectiveCamera(66, 1, 0.035, 80),
    mirror = eye.clone()
  return {
    solids,
    eye,
    draw(renderer: T.WebGLRenderer, opening: number, t: number) {
      door.forEach((o, k) => o.position.set((k ? 1 : -1) * (0.65 + 1.28 * opening), 0, 2.78))
      staff.rotation.y =
        Math.atan2(eye.position.x - 0.68, eye.position.z + 4.58) * 0.64 + Math.sin(t * 0.83) * 0.08
      staff.scale.y = 1 + 0.005 * Math.sin(t * 2.8)
      guest.rotation.y = Math.PI + 0.29 * Math.sin(t * 0.61)
      mirror.copy(eye)
      mirror.position.y *= -1
      mirror.rotation.x *= -1
      floor.visible = false
      renderer.setRenderTarget(target)
      renderer.render(room, mirror)
      floor.visible = true
      renderer.setRenderTarget(null)
      renderer.render(room, eye)
    },
    dispose() {
      target.dispose()
      material.dispose()
      stoneMap.dispose()
      floor.geometry.dispose()
      room.traverse((o) => {
        if (o instanceof T.InstancedMesh) {
          o.dispose()
          const m = o.material
          if (m instanceof T.MeshBasicMaterial && m.map instanceof T.CanvasTexture) {
            m.map.dispose()
            m.dispose()
          }
        }
      })
    },
  }
}
