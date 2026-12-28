import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { batch } from './vehicle'
import { cars } from './garage'

// Interchangeable body panels share the chassis, glass, wheels and wing hinges.
export function coachwork(body: T.Group) {
  const groups = cars.map(() => new T.Group())
  const carbon = new T.MeshStandardMaterial({ color: '#101522', roughness: 0.31, metalness: 0.62 })
  const steel = new T.MeshStandardMaterial({ color: '#8192a1', roughness: 0.22, metalness: 0.86 })
  const darkGlass = new T.MeshPhysicalMaterial({
    color: '#081320',
    metalness: 0.72,
    roughness: 0.08,
    clearcoat: 1,
  })
  const paints = cars.map(
    (c) => new T.MeshPhysicalMaterial({ color: c.color, metalness: 0.52, roughness: 0.26, clearcoat: 1 }),
  )
  const leds = cars.map((c) => new T.MeshBasicMaterial({ color: c.accent }))
  const fins: T.Group[] = []
  function build(id: number) {
    const root = groups[id],
      paint = paints[id],
      led = leds[id]
    function panel(
      mat: T.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      angle = 0,
      yaw = 0,
      roll = 0,
    ) {
      const part = new T.Mesh(
        new RoundedBoxGeometry(w, h, d, 1, Math.min(0.056, w * 0.3, h * 0.3, d * 0.3)),
        mat,
      )
      part.position.set(x, y, z)
      part.rotation.set(angle, yaw, roll)
      root.add(part)
    }
    function port(x: number, y: number, z: number, r: number) {
      for (const [mat, scale, width] of [
        [steel, 1, 0.023],
        [led, 0.77, 0.016],
        [carbon, 0.88, 0.015],
      ] as const) {
        const hoop = new T.Mesh(new T.TorusGeometry(r * scale, width, 6, 25), mat)
        hoop.position.set(x, y, z)
        root.add(hoop)
      }
      const vent = new T.Mesh(new T.CircleGeometry(r, 25), carbon)
      vent.position.set(x, y, z - 0.02)
      root.add(vent)
    }
    if (id === 1) {
      // High twin-plane spoiler, intake scoop and finned rear diffuser.
      panel(paint, 0, 1.305, 0.66, 0.49, 0.21, 1.1, 0.17)
      panel(carbon, 0, 1.389, 0.11, 0.39, 0.116, 0.092)
      panel(carbon, 0, 1.28, 2.13, 2.39, 0.082, 0.43, -0.16)
      panel(paint, 0, 1.39, 2.25, 2.35, 0.049, 0.16, -0.12)
      panel(led, 0, 1.403, 2.335, 2.25, 0.018, 0.024)
      for (let n = -5; n <= 5; n++) panel(carbon, n * 0.168, 0.14, 2.19, 0.035, 0.2, 0.8, -0.18)
    } else if (id === 2) {
      // Raised armoured fastback with louvred rear glazing and a crash bar.
      panel(paint, 0, 1.08, 0.46, 1.62, 0.79, 2.46, 0)
      panel(darkGlass, 0, 1.09, -0.88, 1.57, 0.137, 1.2, -0.68)
      panel(darkGlass, 0, 1.18, 1.78, 1.62, 0.71, 0.16, 0.22)
      for (let j = 0; j < 5; j++)
        panel(carbon, 0, 0.98 + 0.113 * j, 1.94 - j * 0.024, 1.67, 0.051, 0.14, 0.17)
      panel(carbon, 0, 0.38, -2.52, 2.12, 0.38, 0.26)
      panel(steel, 0, 0.48, -2.66, 1.88, 0.07, 0.096)
      panel(carbon, 0, 0.18, 2.48, 2.23, 0.23, 0.28)
      panel(led, 0, 1.506, -0.31, 1.18, 0.058, 0.12)
    } else if (id === 3) {
      panel(carbon, 0, 0.92, 1.62, 1.58, 0.12, 1.12, 0.18)
      for (let j = 0; j < 7; j++)
        panel(led, 0, 1.042 - 0.022 * j, 1.29 + 0.126 * j, 1.23 - 0.095 * j, 0.014, 0.023, 0.15)
      panel(carbon, 0, 0.43, -2.28, 1.9, 0.18, 0.41)
      panel(led, 0, 0.5, -2.48, 1.77, 0.03, 0.05)
    }
    for (const k of [-1, 1]) {
      panel(carbon, k * 1.034, 0.18, 0.08, 0.22, 0.15, 2.4)
      panel(led, k * 1.145, 0.2, 0.09, 0.021, 0.04, 1.98)
      if (id === 1) {
        panel(carbon, k * 0.68, 1.03, 1.98, 0.075, 0.58, 0.22, 0.35)
        panel(paint, k * 1.177, 1.31, 2.16, 0.065, 0.39, 0.62, -0.22)
        panel(led, k * 1.214, 1.36, 2.16, 0.022, 0.03, 0.51, -0.22)
        panel(paint, k * 0.88, 0.77, 1.32, 0.32, 0.29, 1.29, -0.06, k * 0.058)
        panel(carbon, k * 0.87, 0.88, 1.32, 0.23, 0.1, 0.88)
        panel(paint, k * 0.93, 0.53, -2.22, 0.29, 0.18, 0.74, -0.26, k * 0.18)
        port(k * 0.72, 0.375, 2.51, 0.137)
      } else if (id === 2) {
        panel(carbon, k * 0.821, 1.13, 0.414, 0.065, 0.56, 2.31)
        panel(darkGlass, k * 0.862, 1.16, 0.265, 0.035, 0.425, 1.86)
        for (const z of [-0.62, 0.29, 1.13]) panel(steel, k * 0.89, 1.139, z, 0.072, 0.536, 0.085)
        panel(carbon, k * 0.56, 1.54, 0.48, 0.12, 0.12, 2)
        panel(steel, k * 0.58, 0.54, -2.62, 0.114, 0.83, 0.17, -0.24)
        panel(steel, k * 0.92, 0.46, 2.53, 0.116, 0.67, 0.15)
        for (const z of [-1.49, 1.49]) {
          panel(carbon, k * 1.026, 0.71, z, 0.39, 0.255, 1.35)
          panel(paint, k * 1.026, 0.85, z, 0.37, 0.11, 1.17)
          for (let j = -2; j <= 2; j++) panel(steel, k * 1.226, 0.718, z + j * 0.237, 0.025, 0.044, 0.066)
        }
        panel(paint, k * 0.96, 0.53, 0.06, 0.27, 0.67, 1.4)
        panel(carbon, k * 1.107, 0.48, 0.06, 0.06, 0.26, 1.25)
        for (const z of [-0.6, 0.6]) panel(led, k * 0.96, 0.79, z, 0.27, 0.04, 0.048)
      } else if (id === 3) {
        panel(paint, k * 0.902, 0.84, 1.27, 0.43, 0.53, 1.98, 0.075, -k * 0.043)
        panel(carbon, k * 0.914, 0.955, 1.82, 0.35, 0.37, 1.03, 0.07)
        panel(paint, k * 0.935, 1.17, 1.88, 0.081, 0.52, 0.93, 0.49, 0, -k * 0.33)
        panel(led, k * 1.02, 1.375, 1.917, 0.042, 0.053, 0.87, 0.49)
        panel(led, k * 1.13, 0.96, 1.42, 0.038, 0.049, 1.55, 0.09)
        port(k * 0.92, 0.963, 2.352, 0.173)
        panel(paint, k * 0.958, 0.75, -1.26, 0.23, 0.27, 1.76, -0.18, k * 0.094)
      } else if (id === 4) {
        // Swept stealth fins and stepped rear shutters.
        panel(carbon, k * 0.91, 1.05, 1.49, 0.12, 0.71, 1.56, 0.37, 0, -k * 0.52)
        panel(led, k * 1.09, 1.36, 1.65, 0.035, 0.038, 1.44, 0.37)
        for (let i = 0; i < 5; i++)
          panel(paint, k * 0.4, 1.19 - i * 0.065, 0.9 + i * 0.23, 0.84, 0.065, 0.34, 0.22, k * 0.23)
      } else if (id === 5) {
        panel(steel, k * 0.54, 0.5, -2.59, 1.14, 0.68, 0.27, -0.22, k * 0.17)
        panel(carbon, k * 0.57, 0.51, 2.51, 1.15, 0.43, 0.32)
        for (const z of [-1.52, 1.52]) {
          panel(paint, k * 1.01, 0.85, z, 0.54, 0.39, 1.52)
          for (let j = -2; j <= 2; j++)
            panel(steel, k * 1.279, 0.86, z + j * 0.25, 0.04, 0.23, 0.075, 0.24)
        }
        panel(carbon, k * 0.65, 1.22, 0.55, 0.17, 0.21, 2.15, 0.15)
        panel(paint, k * 0.38, 1.41, 0.19, 0.8, 0.14, 0.39)
        for (let i = 0; i < 4; i++) panel(led, k * (0.11 + i * 0.18), 1.42, -0.02, 0.12, 0.09, 0.05)
      } else if (id === 6) {
        for (let i = 0; i < 3; i++) {
          panel(paint, k * 0.86, 1.02 + i * 0.07, 1.13 + i * 0.36, 0.51, 0.29, 0.29, 0.22, 0, k * 0.6)
          panel(led, k * 0.86, 1.15 + i * 0.07, 1.15 + i * 0.36, 0.53, 0.05, 0.08, 0, 0, k * 0.6)
        }
        port(k * 0.77, 0.54, 2.54, 0.3)
      } else if (id === 7) {
        panel(paint, k * 0.74, 1, 1.58, 0.77, 0.39, 1.5, 0.18)
        port(k * 0.74, 0.95, 2.38, 0.39)
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4
          panel(
            steel,
            k * 0.74 + 0.19 * Math.cos(a),
            0.95 + 0.19 * Math.sin(a),
            2.39,
            0.21,
            0.05,
            0.03,
            0,
            0,
            a + 0.6,
          )
        }
      } else if (id === 8) {
        panel(carbon, k * 0.76, 1.06, 1.83, 0.09, 0.68, 0.32, 0.35)
        panel(paint, k * 0.58, 1.39, 2.05, 1.26, 0.09, 0.46, -0.16, k * 0.19)
        for (let i = 0; i < 4; i++) {
          panel(carbon, k * (0.42 + i * 0.22), 0.33, 2.36, 0.07, 0.46, 0.84, -0.19)
          panel(led, k * (0.42 + i * 0.22), 0.4, 2.76, 0.045, 0.33, 0.04, -0.19)
        }
      } else if (id === 9) {
        const engine = new T.Mesh(
          new T.LatheGeometry(
            [
              [0.04, -1.18],
              [0.21, -1.02],
              [0.29, -0.54],
              [0.295, 0.89],
              [0.25, 1.18],
            ].map(([r, z]) => new T.Vector2(r, z)),
            24,
          ),
          paint,
        )
        engine.rotation.x = Math.PI / 2
        engine.position.set(k * 0.91, 1.02, 1.24)
        root.add(engine)
        for (let j = 0; j < 4; j++) {
          const collar = new T.Mesh(
            new T.TorusGeometry(0.271 - j * 0.009, 0.025, 6, 24),
            j === 2 ? led : steel,
          )
          collar.position.set(k * 0.91, 1.02, 2.24 + j * 0.056)
          root.add(collar)
        }
        port(k * 0.91, 1.02, 2.46, 0.23)
        panel(carbon, k * 1.07, 1.48, 1.61, 0.075, 0.83, 0.92, 0.49, 0, -k * 0.39)
        panel(led, k * 1.22, 1.83, 1.77, 0.08, 0.045, 0.88, 0.49)
      } else if (id === 10) {
        panel(darkGlass, k * 0.43, 1.07, 1.33, 0.88, 0.18, 1.54, 0.26)
        for (let i = 0; i < 6; i++) {
          const a = (k * (i + 0.5) * Math.PI) / 6
          panel(
            led,
            0.5 * Math.sin(a),
            1.22 + 0.126 * Math.cos(a),
            1.27 - 0.5 * Math.cos(a),
            0.064,
            0.042,
            0.16,
            0.25,
            -a,
          )
        }
        port(k * 0.83, 0.52, 2.54, 0.25)
        port(k * 0.83, 0.52, 2.55, 0.14)
      } else if (id === 11) {
        panel(paint, k * 1.05, 0.72, 0.21, 0.46, 0.54, 3.93)
        panel(steel, k * 1.05, 0.72, 2.17, 0.46, 0.45, 0.49)
        port(k * 1.05, 0.72, 2.45, 0.218)
        panel(darkGlass, k * 0.42, 1.1, 0.32, 0.84, 0.42, 1.91, 0.11)
        for (let i = 0; i < 4; i++) panel(led, k * 1.29, 0.73, -0.8 + i * 0.44, 0.028, 0.11, 0.27)
      }
      if (id === 12) {
        panel(carbon, k * 0.63, 1.06, 1.97, 0.07, 0.68, 0.21, 0.3)
        panel(paint, k * 0.65, 1.4, 2.13, 1.34, 0.09, 0.44, -0.11, 0.17 * k)
        panel(led, k * 1.22, 1.52, 2.04, 0.06, 0.35, 0.5, -0.18, 0, -k * 0.37)
        port(k * 0.75, 0.39, 2.52, 0.19)
      } else if (id === 13) {
        for (const z of [-1.52, 1.52]) {
          panel(paint, k * 1.01, 0.83, z, 0.53, 0.4, 1.53)
          for (let n = -1; n <= 1; n++)
            panel(steel, k * 1.27, 0.88, z + n * 0.27, 0.035, 0.22, 0.09, 0.35)
        }
        panel(carbon, k * 0.58, 0.36, 2.51, 1.1, 0.29, 0.29)
        panel(paint, k * 0.46, 1.12, 1.31, 0.93, 0.46, 1.57, 0.2)
        for (let n = 0; n < 5; n++)
          panel(carbon, k * 0.47, 1.34 - n * 0.055, 0.97 + n * 0.24, 1, 0.055, 0.13, 0.2)
        panel(led, k * 0.66, 0.47, 2.66, 0.74, 0.055, 0.05)
      } else if (id === 14) {
        panel(steel, k * 0.9, 0.99, 1.48, 0.47, 0.48, 1.67, 0.08)
        for (let n = 0; n < 3; n++) port(k * 0.9, 0.95, 2.35 + n * 0.07, 0.26 - n * 0.05)
        panel(paint, k * 0.85, 1.32, 1.54, 0.1, 0.78, 1.24, 0.45, 0, k * 0.33)
        panel(led, k * 0.73, 1.63, 1.7, 0.11, 0.04, 1.14, 0.45)
      } else if (id === 16) {
        panel(carbon,k*.71,1.1,1.82,.065,.53,.17,.29)
        panel(paint,k*.58,1.39,1.95,1.16,.067,.34,-.13)
        panel(carbon,k*1.13,1.4,1.93,.04,.25,.5,-.11)
        panel(led,k*.58,1.405,2.125,1.14,.027,.03)
        panel(carbon,k*1.059,.25,0,.15,.15,2.36)
        panel(led,k*1.138,.28,0,.02,.028,2.18)
        for (let n=0;n<3;n++) panel(steel,k*1.03,.67,.61+n*.14,.11,.29,.049,.32)
        port(k*.69,.34,2.32,.16)
      } else if (id === 15) {
        panel(darkGlass, k * 0.46, 1.04, 1.4, 0.97, 0.24, 1.54, 0.27)
        for (let n = 0; n < 4; n++)
          panel(led, k * 0.48, 1.24 - n * 0.073, 1.12 + n * 0.26, 0.93, 0.035, 0.047, 0.2, k * 0.23)
        panel(paint, k * 1.02, 1, 1.9, 0.26, 0.56, 0.86, 0.42, 0, -0.37 * k)
        for (let n = 0; n < 2; n++) port(k * (0.62 + 0.31 * n), 0.38, 2.54, 0.14)
      }
    }
    batch(root)
    if (id === 11)
      for (const sign of [-1, 1]) {
        const fin = new T.Group()
        fin.position.set(sign * 1.08, 0.68, 0.72)
        const blade = new T.Mesh(new RoundedBoxGeometry(1.48, 0.085, 0.65, 1, 0.04), paint)
        blade.position.x = sign * 0.72
        const edge = new T.Mesh(new T.BoxGeometry(1.43, 0.048, 0.04), led)
        edge.position.set(sign * 0.72, 0, 0.33)
        fin.add(blade, edge)
        fin.rotation.y = -sign * 0.32
        fin.scale.x = 0.01
        root.add(fin)
        fins.push(fin)
      }
    body.add(root)
    root.visible = false
  }
  const field = new T.Mesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  field.scale.set(1.46, 1.09, 2.99)
  field.position.y = 0.71
  field.visible = false
  body.add(field)
  return {
    fit(id: number, color: T.Color) {
      if (id && !groups[id].children.length) build(id)
      groups.forEach((g, i) => (g.visible = id === i))
      paints[id].color.copy(color)
    },
    effect(id: number, active: boolean, t: number) {
      if (id === 11)
        for (const fin of fins) fin.scale.x = T.MathUtils.lerp(fin.scale.x, active ? 1 : 0.01, 0.14)
      field.visible = active && id > 1 && id !== 11
      field.material.color.copy(leds[id].color)
      field.material.opacity = 0.19 + 0.08 * Math.sin(t * 7)
      leds[id].color.set(cars[id].accent).multiplyScalar(active ? 2 + 0.9 * Math.sin(t * 20) : 1)
    },
  }
}
