import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { basic, glow, canvas, texture } from './car'

// Fixed pieces with the same finish share one draw call.
export function batch(group: T.Group, indexed = false) {
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  for (const o of [...group.children]) {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material) || o.material.transparent) continue
    o.updateMatrix()
    const g = o.geometry.index && !indexed ? o.geometry.toNonIndexed() : o.geometry.clone()
    // Preserve the loft's shared vertices so a dent does not facet the undamaged paint.
    if (indexed && !g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    g.applyMatrix4(o.matrix)
    if (!(o.material instanceof T.MeshStandardMaterial && o.material.bumpMap)) g.deleteAttribute('uv')
    g.deleteAttribute('tangent')
    if (!g.attributes.normal) g.computeVertexNormals()
    if (!parts.has(o.material)) parts.set(o.material, [])
    parts.get(o.material)!.push(g)
    group.remove(o)
  }
  for (const [m, gs] of parts) group.add(new T.Mesh(mergeGeometries(gs), m))
}
export function kestrel() {
  const root = new T.Group(),
    body = new T.Group(),
    shell = new T.Group()
  root.add(body)
  body.add(shell)
  const paint = new T.MeshPhysicalMaterial({
    color: '#e26227',
    metalness: 0.57,
    roughness: 0.213,
    clearcoat: 1,
    clearcoatRoughness: 0.16,
  })
  const trim = new T.MeshStandardMaterial({ color: '#1c2328', metalness: 0.58, roughness: 0.34 })
  const alloy = new T.MeshStandardMaterial({ color: '#74868b', metalness: 0.83, roughness: 0.24 })
  const windowMat = new T.MeshPhysicalMaterial({
    color: '#0d1a24',
    metalness: 0.67,
    roughness: 0.09,
    clearcoat: 1,
  })
  const air = basic('#06090e'),
    lime = basic('#ffc570'),
    led = basic('#fe2616'),
    core = basic('#ffb696'),
    blue = basic('#b9edff')
  const rubber = new T.MeshStandardMaterial({ color: '#111316', roughness: 0.74 })
  function mesh(g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0, parent = shell) {
    const o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  function box(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.012,
    parent = shell,
  ) {
    return mesh(new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z, parent)
  }
  function spline(m: T.Material, width: number, pts: number[][], parent = shell) {
    return mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 32, width, 8),
      m,
      0,
      0,
      0,
      parent,
    )
  }
  // Longitudinal splines interpolate a series of rounded body cross sections.
  function loft(m: T.Material, rows: number[][], exponent = 0.56) {
    const curves = Array.from({ length: 48 }, (_, k) => {
      const a = (Math.PI * k) / 24
      const pow = (t: number) => Math.sign(t) * Math.pow(Math.abs(t), exponent)
      return new T.CatmullRomCurve3(
        rows.map(
          ([z, x, y, w, h]) => new T.Vector3(x + w * pow(Math.cos(a)), y + h * pow(Math.sin(a)), z),
        ),
        false,
        'catmullrom',
        0.36,
      )
    })
    const v: number[] = [],
      ix: number[] = []
    for (let j = 0; j <= 56; j++)
      for (let k = 0; k < 48; k++) {
        v.push(...curves[k].getPoint(j / 56).toArray())
        const a = j * 48 + k,
          b = j * 48 + ((k + 1) % 48)
        if (j) ix.push(a - 48, b - 48, a, b - 48, b, a)
        if (k > 0 && k < 47) {
          if (j === 0) ix.push(0, b, a)
          if (j === 56) ix.push(j * 48, a, b)
        }
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    g.setIndex(ix)
    g.computeVertexNormals()
    mesh(g, m)
  }
  loft(paint, [
    [-2.54, 0, 0.31, 0.74, 0.13],
    [-2.28, 0, 0.39, 1.01, 0.22],
    [-1.5, 0, 0.47, 1.06, 0.29],
    [-0.6, 0, 0.48, 0.95, 0.31],
    [0.55, 0, 0.48, 0.94, 0.3],
    [1.46, 0, 0.52, 1.07, 0.34],
    [2.08, 0, 0.53, 1.09, 0.32],
    [2.39, 0, 0.59, 0.97, 0.22],
    [2.42, 0, 0.6, 0.87, 0.185],
  ])
  loft(
    windowMat,
    [
      [-1.46, 0, 0.687, 0.67, 0.045],
      [-1, 0, 0.79, 0.81, 0.15],
      [-0.26, 0, 0.925, 0.787, 0.336],
      [0.29, 0, 0.936, 0.75, 0.363],
      [0.79, 0, 0.86, 0.709, 0.344],
      [1.68, 0, 0.825, 0.556, 0.11],
      [1.93, 0, 0.83, 0.38, 0.05],
    ],
    0.76,
  )
  loft(
    trim,
    [
      [1.73, 0, 0.431, 0.92, 0.262],
      [2.26, 0, 0.45, 1.06, 0.28],
      [2.42, 0, 0.475, 1.024, 0.276],
      [2.459, 0, 0.51, 0.93, 0.23],
    ],
    0.51,
  )
  loft(air, [
    [2.42, 0, 0.565, 0.99, 0.203],
    [2.47, 0, 0.565, 0.96, 0.18],
    [2.49, 0, 0.56, 0.91, 0.157],
  ])
  box(trim, 0, 0.224, 0, 1.78, 0.13, 4.55, 0.052)
  box(trim, 0, 0.197, 2.31, 1.64, 0.063, 0.42, 0.03)
  // Kestrel coast package: a low glasshouse, deep ducktail and a stepped rear valance.
  for (let i = -3; i <= 3; i++) box(trim, 0.131 * i, 0.208, 2.36, 0.025, 0.166, 0.43).rotation.x = -0.24
  loft(
    paint,
    [
      [-0.38, 0, 1.227, 0.41, 0.021],
      [-0.13, 0, 1.258, 0.573, 0.052],
      [0.42, 0, 1.261, 0.6, 0.058],
      [0.71, 0, 1.202, 0.61, 0.056],
      [0.91, 0, 1.146, 0.578, 0.033],
    ],
    0.37,
  )
  loft(
    paint,
    [
      [1.57, 0, 0.813, 0.91, 0.107],
      [2.07, 0, 0.834, 1.09, 0.112],
      [2.36, 0, 0.86, 1.087, 0.113],
      [2.49, 0, 0.903, 1.058, 0.065],
      [2.55, 0, 0.944, 1.045, 0.026],
    ],
    0.36,
  )
  box(trim, 0, 0.94, 2.53, 2.118, 0.025, 0.099, 0.01)
  // Subdivide across the width so a corner hit cannot push the entire grille through the lamps.
  mesh(new T.BoxGeometry(2.044, .356, .121, 24, 5, 1), air, 0, .676, 2.482)
  // Local pivots keep loose parts spinning around their own centre of mass.
  const fittings: T.Group[] = []
  function fitting(x: number, y: number, z: number) {
    const group = new T.Group()
    group.position.set(x, y, z)
    body.add(group)
    fittings.push(group)
    return group
  }
  const bumper = fitting(0, 0.39, 2.45)
  box(paint, 0, 0.051, 0.026, 2.08, 0.104, 0.118, 0.032, bumper)
  box(trim, 0, -0.054, -0.017, 1.95, 0.164, 0.18, 0.072, bumper)
  mesh(new T.BoxGeometry(.576, .221, .059, 10, 4, 1), air, 0, .63, 2.529)
  mesh(new T.BoxGeometry(.42, .148, .02, 8, 3, 1), alloy, 0, .64, 2.556)
  for (let i = -3; i <= 3; i++) box(trim, i * 0.094, 0.791, 2.549, 0.055, 0.021, 0.012)
  for (const side of [-1, 1]) {
    box(air, side * 0.784, 0.325, 2.5, 0.411, 0.186, 0.101, 0.045)
    box(alloy, side * 0.784, 0.329, 2.541, 0.348, 0.137, 0.063, 0.041)
    box(air, side * 0.784, 0.329, 2.575, 0.311, 0.102, 0.018, 0.031)
    box(trim, side * 0.784, 0.329, 2.58, 0.013, 0.102, 0.014)
    box(paint, side * 1.012, 0.657, 2.364, 0.17, 0.413, 0.278, 0.081).rotation.z = side * -0.079
    box(alloy, side * 0.778, 0.235, 2.53, 0.31, 0.018, 0.068)
    box(trim, side * 0.944, 0.229, 2.385, 0.137, 0.084, 0.29, 0.036).rotation.z = side * 0.165
    for (let j = 0; j < 3; j++)
      box(alloy, side * (0.491 + 0.032 * j), 0.336, 2.524, 0.011, 0.1, 0.028).rotation.z = -side * 0.19
    box(trim, side * 0.385, 0.626, 2.542, 0.142, 0.204, 0.021)
    for (let i = 0; i < 4; i++) box(air, side * 0.382, 0.555 + i * 0.047, 2.557, 0.149, 0.028, 0.012)
    box(led, side * 0.363, 0.429, 2.541, 0.174, 0.021, 0.016)
  }
  // Recessed diffuser strakes with replaceable alloy skid edges.
  for (const side of [-1,1]) {
    for (let j=0;j<4;j++) {
      const u=side*(.082+j*.134)
      box(trim,u,.173,2.31,.024,.182,.61).rotation.x=-.19
      box(alloy,u,.098,2.423,.027,.012,.358).rotation.x=-.19
    }
    for (const y of [.584,.696])
      box(alloy,side*.189,y,2.571,.016,.016,.012)
  }
  // Under-cut spoiler, finned heat outlets and bolted exhaust surrounds.
  // All pieces participate in the same shell damage and batching pass.
  for (const k of [-1, 1]) {
    box(trim, k * 0.77, 0.98, 2.299, 0.106, 0.146, 0.31, 0.017).rotation.x = -0.24
    box(alloy, k * 0.77, 1.039, 2.306, 0.065, 0.054, 0.248, 0.01)
    box(trim, k * 1.045, 1.047, 2.31, 0.034, 0.127, 0.364, 0.015).rotation.x = -0.092
    for (let j = 0; j < 6; j++) {
      box(alloy, k * (0.651 + j * 0.053), 0.329, 2.589, 0.008, 0.084, 0.015).rotation.z = k * 0.19
      box(trim, k * (0.063 + j * 0.063), 0.273, 2.516, 0.017, 0.121, 0.19).rotation.x = -0.25
    }
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        mesh(
          new T.CylinderGeometry(0.013, 0.013, 0.013, 6),
          alloy,
          k * 0.784 + u * 0.17,
          0.326 + v * 0.074,
          2.586,
        ).rotation.x = Math.PI / 2
      }
    const arc = [
      [k*.07,.81,2.56],[k*.4,.813,2.566],[k*.66,.842,2.57],
      [k*.976,.841,2.571],[k*1.018,.789,2.56],[k*.979,.57,2.562],
      [k*.91,.528,2.569],[k*.715,.505,2.568]
    ]
    spline(led,.017,arc)
    spline(core,.005,arc.map(([x,y,z])=>[x,y,z+.016]))
    // Return lip wraps under the lamp and blends into the rear haunch.
    spline(paint,.046,[[k*.48,.45,2.48],[k*.939,.472,2.498],
      [k*1.042,.529,2.484],[k*1.067,.79,2.458],[k*1.038,.87,2.358]])
    spline(alloy,.012,[[k*.07,.204,2.599],[k*.424,.208,2.599],
      [k*.615,.222,2.58],[k*.94,.224,2.543]])
  }
  box(trim, 0, 1.062, 2.312, 2.09, 0.044, 0.263, 0.019).rotation.x = -0.093
  box(paint, 0, 1.083, 2.397, 2.083, 0.028, 0.091, 0.01).rotation.x = -0.093
  box(led, 0, 1.05, 2.449, 0.59, 0.019, 0.014, 0.006)
  const headlamps = [basic('#d4ffff'), basic('#d4ffff')]
  const nose=fitting(0,.147,-2.435)
  mesh(new T.BoxGeometry(1.49, .178, .134, 18, 4, 1), air, 0, .15, -.076,nose)
  box(trim, 0, 0, 0, 1.936, 0.059, 0.328, 0.012, nose)
  for (let j = -5; j <= 5; j++)
    box(trim, j * 0.122, .153, -.147, 0.021, 0.124, 0.038, .009, nose).rotation.z = j * 0.047
  for (const side of [-1, 1]) {
    const points = [
      [0.34, 0.475, -2.5],
      [0.71, 0.495, -2.438],
      [0.913, 0.526, -2.292],
      [0.974, 0.57, -2.08],
    ]
    spline(
      air,
      0.063,
      points.map(([x, y, z]) => [x * side, y, z]),
    )
    spline(
      headlamps[side < 0 ? 0 : 1],
      0.018,
      points.map(([x, y, z]) => [x * side, y + 0.03, z - 0.057]),
    )
    spline(
      headlamps[side < 0 ? 0 : 1],
      0.01,
      points.map(([x, y, z]) => [x * side, y - 0.009, z - 0.064]),
    )
    // Three recessed projectors per side share the damage-aware lamp circuit.
    for(let i=0;i<3;i++){
      const x=side*(.433+i*.096), z=-2.55+.016*i, y=.453+.005*i
      mesh(new T.TorusGeometry(.031,.005,6,18),alloy,x,y,z)
      mesh(new T.SphereGeometry(.022,12,8),headlamps[side<0?0:1],x,y,z)
    }
    spline(trim, 0.021, [
      [side * 0.46, 0.556, -2.399],
      [side * 0.62, 0.755, -1.543],
      [side * 0.73, 0.802, -1.246],
    ])
    box(trim, side * 0.824, .137, .055, 0.259, 0.136, 0.236, 0.025, nose).rotation.y = -side * 0.49
    box(lime, side * 0.796, .035, -.095, 0.262, 0.015, 0.038, .006, nose)
    for (let i = 0; i < 5; i++)
      box(trim, side * 0.737, 0.76 - i * 0.009, -1.46 - i * 0.067, 0.179, 0.019, 0.04).rotation.x = -0.1
  }
  const signals = [basic('#321c0c'), basic('#321c0c')]
  const calipers: T.Mesh[] = []
  const ceramic = new T.MeshStandardMaterial({color:'#ee481d', roughness:.32,metalness:.28})
  const milled = new T.MeshStandardMaterial({color:'#e6ded2',roughness:.22,metalness:.65})
  const brakeHeat = {value:0}
  let previousSpeed = 0
  const rotor = new T.MeshStandardMaterial({color:'#818386',roughness:.47,metalness:.52})
  // Wheel batching bakes the disc axis along X. Machine the swept annulus in local metres.
  rotor.onBeforeCompile = shader => {
    shader.uniforms.brakeHeat = brakeHeat
    shader.vertexShader = 'varying vec2 disc;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n disc=position.yz;')
    shader.fragmentShader = 'uniform float brakeHeat; varying vec2 disc;\n'+shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float radius=length(disc);
        float track=smoothstep(.132,.15,radius)*(1.-smoothstep(.221,.236,radius));
        float grooves=sin(radius*1570.)*(1.-smoothstep(.001,.004,fwidth(radius)));
        float slot=abs(sin(6.*atan(disc.y,disc.x)+radius*11.));
        float edge=max(.025,fwidth(slot));
        float swept=track*smoothstep(.015,.015+edge,slot);
        diffuseColor.rgb*=.48+swept*(.65+.16*grooves);
        roughnessFactor-=swept*(.18+.05*grooves);
        float hot=smoothstep(.24,1.,brakeHeat)*swept*(.79+.21*grooves);
        totalEmissiveRadiance+=vec3(2.8*hot,.48*hot*hot,.033*hot*hot*hot);
      `)
  }

  // Revolve the shoulders and remap the tread to axial distance so the
  // existing grooves keep their width through the sidewall transition.
  const profile = [[.283,-.18],[.319,-.187],[.35,-.18],[.368,-.159],
    [.373,-.127],[.373,.127],[.368,.159],[.35,.18],[.319,.187],[.283,.18]]
  const tyre = new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),56)
  for(let i=0;i<tyre.attributes.uv.count;i++)
    tyre.attributes.uv.setY(i,.5+profile[i%profile.length][1]/.374)
  tyre.rotateZ(Math.PI/2)
  const tread = canvas(1024,256)
  tread.fillStyle='#c8c8c8'
  tread.fillRect(0,0,1024,256)
  for (let i=-1;i<=64;i++) for (const hand of [-1,1]) {
    tread.strokeStyle='#242424'
    tread.lineWidth=i%2?3:4
    tread.beginPath()
    tread.moveTo(i*16,128+hand*14)
    tread.lineTo(i*16+7,128+hand*75)
    tread.lineTo(i*16-4,128+hand*128)
    tread.stroke()
  }
  const compound = rubber.clone()
  compound.bumpMap=new T.CanvasTexture(tread.canvas)
  compound.bumpMap.wrapS=T.RepeatWrapping
  compound.bumpMap.anisotropy=4
  compound.bumpScale=.0035
  // The moulded lettering follows the rubber, including a deflating sidewall.
  const stamp = canvas(512,512)
  stamp.translate(256,256)
  stamp.textAlign='center'
  stamp.fillStyle='#75787a'
  for (const [i,text] of ['R I F T O R Q U E','ZR  21','S P O R T   R','XL  104'].entries()) {
    stamp.save()
    stamp.rotate(i*Math.PI/2-text.length*.039)
    stamp.font='900 17px sans-serif'
    for(const c of text){
      stamp.fillText(c,0,-232)
      stamp.rotate(.078)
    }
    stamp.restore()
  }
  const stampMat=new T.MeshBasicMaterial({map:texture(stamp),transparent:true,depthWrite:false})
  const stampGeo=[-1,1].map(s=>new T.RingGeometry(.311,.344,64).rotateY(s*Math.PI/2))
  const wheels: T.Group[] = [],
    wings: T.Group[] = [],
    thrusters: T.Sprite[] = [],
    lamps: T.Sprite[] = [],
    fans: T.Group[] = []
  for (const s of [-1, 1]) {
    loft(paint, [
      [0.07, s * 0.79, 0.668, 0.145, 0.088],
      [0.84, s * 0.851, 0.711, 0.202, 0.182],
      [1.54, s * 0.885, 0.768, 0.255, 0.237],
      [2.07, s * 0.887, 0.77, 0.251, 0.193],
      [2.4, s * 0.77, 0.796, 0.295, 0.092],
      [2.49, s * 0.72, 0.82, 0.242, 0.046],
    ])
    spline(paint, 0.057, [
      [s * 0.79, 0.75, -1.18],
      [s * 0.61, 1.19, -0.255],
      [s * 0.55, 1.222, 0.465],
      [s * 0.58, 0.941, 1.64],
      [s * 0.71, 0.864, 2.37],
    ])
    spline(trim, 0.014, [
      [s * 0.83, 0.743, -1.18],
      [s * 0.651, 1.14, -0.255],
      [s * 0.59, 1.18, 0.465],
      [s * 0.64, 0.932, 1.61],
    ])
    // Shoulder blade, rocker and a return border around the recessed intake.
    spline(paint, .036, [
      [s*.998,.653,-1.04],[s*.928,.684,-.49],[s*.922,.689,.02],
      [s*.982,.746,.48],[s*1.061,.813,.945],
    ])
    spline(trim,.018,[[s*1.029,.344,.31],[s*1.048,.575,.394],[s*1.053,.735,.57],[s*1.056,.744,.941]])
    spline(trim,.038,[[s*1.069,.185,-1.09],[s*.992,.173,-.48],[s*.997,.182,.42],[s*1.115,.253,1.083]])
    box(trim,s*.867,.792,-.291,.036,.049,1.12,.012).rotation.y=-s*.064
    // Wheel-arch lips follow suspension clearance, with a recessed liner.
    for(const hub of [-1.47,1.53]){
      const arc=Array.from({length:11},(_,i)=>{
        const a=i*Math.PI/10
        return [s*(hub>0?1.13:1.066),.344+.446*Math.sin(a),hub+.45*Math.cos(a)]
      })
      // Sweep a continuous wheel housing from the arch lip into the shoulder.
      const verts:number[]=[], triangles:number[]=[]
      for(let i=0;i<=24;i++){
        const a=i*Math.PI/24, ny=Math.sin(a), nz=Math.cos(a)
        const outer=hub>0?1.13:1.066
        for(let j=0;j<=5;j++){
          const t=j/5
          const x=outer+.011-.225*t*t
          const radius=.445+.125*t-.205*t*t*t
          verts.push(s*x,.344+ny*radius,hub+nz*radius)
          if(i && j){
            const k=i*6+j
            if(s>0) triangles.push(k-7,k-1,k,k-7,k,k-6)
            else triangles.push(k-7,k,k-1,k-7,k-6,k)
          }
        }
      }
      const housing=new T.BufferGeometry()
      housing.setAttribute('position',new T.Float32BufferAttribute(verts,3))
      housing.setIndex(triangles)
      housing.computeVertexNormals()
      mesh(housing,paint)
      spline(trim,.029,arc)
      spline(paint,.016,arc.map(([x,y,z])=>[x+s*.013,y+.022,z]))
    }
    spline(alloy, 0.016, [
      [s * 1.01, 0.238, -1.47],
      [s * 0.987, 0.212, 0.3],
      [s * 1.054, 0.289, 1.32],
    ])
    box(air, s * 0.998, 0.51, 0.69, 0.071, 0.419, 0.663, 0.035).rotation.x = 0.36
    for (let i = 0; i < 4; i++)
      box(trim, s * 1.039, 0.346 + i * 0.088, 0.622 + i * 0.033, 0.018, 0.022, 0.526, 0.008).rotation.y =
        s * 0.032
    spline(trim, 0.009, [
      [s * 1.01, 0.742, -0.886],
      [s * 0.994, 0.561, -0.78],
      [s * 0.973, 0.283, -0.59],
      [s * 0.979, 0.263, 0.23],
      [s * 1.006, 0.73, 0.484],
    ])
    box(alloy, s * 0.983, 0.727, 0.27, 0.044, 0.028, 0.157, 0.008)
    const mirror = fitting(s * 1.089, 0.956, -0.732)
    box(alloy, s * 0.006, -0.003, 0.082, 0.203, 0.053, 0.016, 0.008, mirror).rotation.y = -s * 0.25
    box(paint, 0, 0, 0, 0.265, 0.086, 0.156, 0.041, mirror).rotation.y = -s * 0.25
    spline(trim, 0.027, [
      [s * 0.79, 0.85, -0.796],
      [s * 1.103, 0.951, -0.72],
    ])
    box(trim, s * 0.887, 0.954, 1.928, 0.244, 0.022, 0.534).rotation.x = 0.16
    for (let j = 0; j < 5; j++)
      box(alloy, s * 0.887, 0.993 - j * 0.013, 1.78 + j * 0.079, 0.194, 0.019, 0.027).rotation.x = 0.28
    for (const z of [-1.47, 1.53]) {
      const wheel = new T.Group()
      wheel.position.set(s * 0.957, 0.373, z)
      root.add(wheel)
      wheel.userData.axleZ=z
      wheels.push(wheel)
      const letters=mesh(stampGeo[s>0?1:0],stampMat,0,0,0,wheel)
      letters.position.x=s*.189
      letters.userData.rubber=true
      mesh(tyre,compound,0,0,0,wheel)
      function ring(m:T.Material,r:number,t:number,x:number) {
        mesh(new T.TorusGeometry(r,t,6,52),m,s*x,0,0,wheel).rotation.y=Math.PI/2
      }
      function disk(m:T.Material,r:number,x:number,depth:number) {
        mesh(new T.CylinderGeometry(r,r,depth,44),m,s*x,0,0,wheel).rotation.z=Math.PI/2
      }
      for (let j=-2;j<=2;j++) ring(air,.369,.006,j*.06)
      ring(compound,.336,.002,.185)
      ring(compound,.315,.002,.187)
      disk(trim,.294,.127,.056)
      disk(rotor,.237,.161,.011)
      disk(trim,.116,.177,.024)
      ring(alloy,.283,.017,.18)
      ring(milled,.291,.004,.197)
      ring(alloy,.228,.002,.166)
      for(let j=0;j<18;j++) for(let k=0;k<3;k++){
        const a=j*Math.PI/9+.065*k,r=.165+.024*k
        mesh(new T.CircleGeometry(.006,6),trim,s*.167,r*Math.cos(a),r*Math.sin(a),wheel)
          .rotation.y=s*Math.PI/2
      }
      // Forked spokes, milled outer edges and recessed hex hardware.
      for(let j=0;j<5;j++){
        const a=j*Math.PI*.4
        for(const hand of [-1,1]){
          const b=a+hand*.19
          const y=.28*Math.cos(b),z=.28*Math.sin(b)
          const u=.05*Math.cos(a),v=.05*Math.sin(a)
          const angle=Math.atan2(z-v,y-u),len=Math.hypot(y-u,z-v)
          box(alloy,s*.216,(y+u)/2,(z+v)/2,.037,len,.031,.006,wheel).rotation.x=angle
          mesh(new T.BoxGeometry(.003,len,.012),milled,s*.235,(y+u)/2,(z+v)/2,wheel).rotation.x=angle
        }
        mesh(new T.CylinderGeometry(.012,.012,.014,6),milled,s*.243,
          .059*Math.cos(a),.059*Math.sin(a),wheel).rotation.z=Math.PI/2
      }
      disk(trim,.082,.219,.038)
      ring(milled,.036,.004,.239)
      disk(ceramic,.023,.24,.005)
      const caliper=box(ceramic,s*.957,.373,z,.035,.19,.083,.014,root)
      // Curve the caliper around the outer track of the disc.
      const vertices=caliper.geometry.attributes.position
      for(let n=0;n<vertices.count;n++){
        const angle=vertices.getY(n)/.193,r=.193+(z<0 ? 1 : -1)*vertices.getZ(n)
        vertices.setXYZ(n,vertices.getX(n),r*Math.sin(angle),(z<0 ? 1 : -1)*r*Math.cos(angle))
      }
      caliper.geometry.computeVertexNormals()
      caliper.geometry.translate(s*.187,0,0)
      calipers.push(caliper)
      batch(wheel)
      for (const part of wheel.children)
        if (part instanceof T.Mesh && (part.material === compound || part.material === air))
          part.userData.rubber = true
    }
    const blinker = signals[s > 0 ? 1 : 0]
    box(blinker, s * 0.766, 0.834, 2.553, 0.496, 0.031, 0.029, 0.01)
    box(blinker, s * 0.953, 0.586, -2.36, 0.16, 0.04, 0.07)
    box(blinker, s * 1.12, 0.947, -0.815, 0.17, 0.019, 0.044)
    for (let k = 0; k < 5; k++)
      box(trim, s * (0.51 + k * 0.081), 0.85, 2.034, 0.027, 0.052, 0.38, 0.01).rotation.x = -0.12
    // Deep separate light wells with slanted light blades and a side repeater.
    for (let i = 0; i < 4; i++) {
      const x = s * (0.532 + i * 0.124)
      const y = 0.683 + i * 0.005
      box(trim, x, y, 2.546, 0.118, 0.238, 0.039, 0.016).rotation.z = -s * 0.24
      box(led, x, y, 2.567, 0.064, 0.11 + i * 0.033, 0.026, 0.013).rotation.z = -s * 0.24
      box(core, x + s * 0.01, y, 2.583, 0.014, 0.088 + i * 0.033, 0.009, 0.004).rotation.z = -s * 0.24
    }
    box(lime, s * 1.096, 0.76, 2.287, 0.024, 0.04, 0.226)
    box(trim, s * 1.072, 0.967, 2.342, 0.036, 0.09, 0.382).rotation.x = -0.11
    spline(paint, 0.079, [
      [s * 0.51, 1.21, 0.72],
      [s * 0.558, 1.094, 1.178],
      [s * 0.658, 0.946, 1.86],
    ])
    for (let n = 0; n < 5; n++)
      box(air, s * 0.81, 0.964, 1.89 + 0.075 * n, 0.196, 0.02, 0.038, 0.006).rotation.x = -0.07
    const lamp = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: '#ff1526',
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    lamps.push(lamp)
    lamp.scale.set(0.94, 0.53, 1)
    lamp.position.set(s * 0.74, 0.683, 2.62)
    body.add(lamp)
    const wing = new T.Group()
    wing.name = 'wing'
    wings.push(wing)
    body.add(wing)
    wing.position.set(s * 0.74, 0.699, 0.13)
    // Cranked gull wing with a recessed inboard lift fan and a swept, split tip.
    const shape = new T.Shape()
    const outline = [
      [0, -0.69],
      [1.38, -0.34],
      [2.09, 0.11],
      [3.53, 0.64],
      [3.63, 1.21],
      [2.8, 1.15],
      [2.36, 1.46],
      [1.31, 1.48],
      [0, 1.03],
    ]
    outline.forEach(([x, z], j) => (j ? shape.lineTo(s * x, z) : shape.moveTo(s * x, z)))
    shape.closePath()
    mesh(
      new T.ExtrudeGeometry(shape, {
        depth: 0.073,
        bevelThickness: 0.014,
        bevelSize: 0.022,
        bevelSegments: 2,
      }),
      paint,
      0,
      0,
      0,
      wing,
    ).rotation.x = Math.PI / 2
    for (const [j, k] of [
      [0, 1],
      [1, 2],
      [2, 3],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 8],
    ]) {
      const [x, z] = outline[j],
        [u, v] = outline[k]
      box(
        trim,
        (s * (x + u)) / 2,
        0,
        (z + v) / 2,
        Math.hypot(u - x, v - z),
        0.08,
        0.07,
        0.01,
        wing,
      ).rotation.y = -s * Math.atan2(v - z, u - x)
    }
    box(trim, s * 2.13, 0.021, 0.796, 0.024, 0.019, 1.346, 0.008, wing)
    box(trim, s * 2.37, 0.022, 0.83, 0.16, 0.028, 1.19, 0.006, wing)
    box(blue, s * 2.25, 0.024, 0.787, 0.051, 0.02, 1.25, 0.004, wing)
    box(trim, s * 3.56, 0.107, 0.922, 0.074, 0.315, 0.632, 0.018, wing).rotation.z = -s * 0.36
    box(s > 0 ? blue : led, s * 3.61, 0.259, 0.93, 0.077, 0.045, 0.548, 0.008, wing).rotation.z =
      -s * 0.36
    for (const [r, h, mat] of [
      [0.744, 0.021, trim],
      [0.652, 0.036, alloy],
      [0.592, 0.043, air],
      [0.166, 0.075, trim],
      [0.103, 0.09, lime],
    ] as const) {
      mesh(new T.CylinderGeometry(r, r, 0.041, 40), mat, s * 0.998, h, 0.545, wing)
    }
    const fan = new T.Group()
    wing.add(fan)
    fans.push(fan)
    fan.position.set(s * 0.998, 0.076, 0.545)
    for (let j = 0; j < 15; j++) {
      const a = (j * 2 * Math.PI) / 15
      box(
        alloy,
        0.367 * Math.sin(a),
        0,
        0.367 * Math.cos(a),
        0.06,
        0.015,
        0.425,
        0.005,
        fan,
      ).rotation.set(0.19, a + 0.29, 0)
    }
    batch(fan)
    batch(wing)
    const jet = lamp.clone()
    jet.material = lamp.material.clone()
    jet.material.color.set('#79daff')
    jet.position.set(s * 0.784, 0.329, 2.64)
    thrusters.push(jet)
    body.add(jet)
  }
  // Twin intake plenums under a smoked polycarbonate rear hatch.
  // Everything except the cover is merged into the deformable shell.
  const deckY=(z:number)=>1.195-(z-.94)*.276
  const deckPart=(m:T.Material,x:number,z:number,w:number,h:number,d:number,rise=0)=>
    box(m,x,deckY(z)+rise,z,w,h,d,.008).rotation.x=.269
  deckPart(trim,0,1.39,.98,.022,.921)
  deckPart(air,0,1.39,.208,.032,.879,.008)
  for(const side of [-1,1]){
    deckPart(paint,side*.306,1.39,.195,.049,.712,.025)
    deckPart(alloy,side*.386,1.39,.014,.015,.652,.055)
    deckPart(trim,side*.47,1.39,.067,.055,.931,.029)
    for(let k=0;k<6;k++){
      const z=1.105+k*.113
      // Bent alloy runners keep a small air gap beneath the glass.
      const runner = new T.CatmullRomCurve3([
        new T.Vector3(side*.025,deckY(z)+.02,z),
        new T.Vector3(side*.073,deckY(z)+.049,z),
        new T.Vector3(side*.165,deckY(z)+.049,z+.016),
        new T.Vector3(side*.228,deckY(z)+.017,z+.019),
      ])
      mesh(new T.TubeGeometry(runner,9,.021,7),alloy,0,0,0)
      deckPart(trim,side*.166,z+.015,.019,.044,.048,.048)
      deckPart(trim,side*.294,z,.116,.012,.027,.051)
    }
    for(const z of [1.04,1.72])
      deckPart(alloy,side*.47,z,.032,.015,.026,.064)
  }
  const canopy = new T.MeshPhysicalMaterial({
    color:0x405466,roughness:.15,metalness:.31,clearcoat:1,
    transparent:true,opacity:.38,depthWrite:false
  })
  // Crash deformation runs in shell space, including the transparent hatch.
  mesh(new T.PlaneGeometry(.914,.93,10,12)
    .rotateX(-Math.PI/2+.269).translate(0,deckY(1.39)+.074,1.39),canopy)
  for(const z of [1,1.79]) deckPart(trim,0,z,.99,.032,.054,.064)
  box(led, 0, 1.193, 0.943, 0.62, 0.021, 0.04, 0.006)
  batch(shell, true)
  const badge = canvas(480, 150)
  badge.fillStyle = '#eee6c9'
  badge.fillRect(0, 0, 480, 150)
  badge.fillStyle = '#23292b'
  badge.fillRect(0, 0, 52, 150)
  badge.fillStyle = '#ba4c22'
  badge.fillRect(55, 0, 12, 150)
  badge.font = '900 98px monospace'
  badge.textAlign = 'center'
  badge.fillStyle = '#0b1014'
  badge.fillText('RT·017', 268, 109)
  mesh(
    new T.PlaneGeometry(0.401, 0.139, 8, 3).translate(0, 0.639, 2.57),
    new T.MeshBasicMaterial({ map: texture(badge) }),
  )
  // Active aerofoil pivots into the airflow while braking and stows before flight.
  const aero = new T.Group(),
    foil = new T.Group()
  body.add(aero)
  aero.add(foil)
  aero.position.set(0, 0.77, 2.208)
  for (const s of [-1, 1]) {
    box(trim, s * 0.462, -0.126, 0, 0.044, 0.27, 0.085, 0.009, aero)
    box(alloy, s * 0.462, -0.132, 0.048, 0.027, 0.265, 0.016, 0.004, aero)
    box(trim, s * 0.942, 0, 0.019, 0.025, 0.112, 0.312, 0.012, foil)
  }
  box(trim, 0, 0, 0, 1.891, 0.052, 0.271, 0.023, foil)
  box(alloy, 0, 0.024, -0.069, 1.848, 0.01, 0.08, 0.004, foil)
  box(led, 0, 0.009, 0.136, 0.922, 0.013, 0.011, 0.003, foil)
  batch(foil)
  batch(aero)
  const wingPaint = paint.clone()
  // Shell paint reads per-vertex damage. Removable and rotating parts do not.
  for (const group of [...fittings, ...calipers])
    group.traverse((o) => {
      if (o instanceof T.Mesh && o.material === paint) o.material = wingPaint
    })
  for (const wing of wings)
    for (const piece of wing.children)
      if (piece instanceof T.Mesh && piece.material === paint) piece.material = wingPaint
  return {
    wings,
    wheels,
    root,
    body,
    shell,
    fittings, lamps, headlamps, aero, signals, led, calipers, thrusters,
    windowMat, wingPaint,
    resetBrakes(){ previousSpeed=brakeHeat.value=0 },
    paint,
    pose(
      speed: number,
      steer: number,
      lift: number,
      boost: boolean,
      t: number,
      dt: number,
      brake = false,
      rearSlip = 0,
    ) {
      // Integrate lost kinetic energy only while the driver applies the brakes.
      const forward=Math.max(0,speed)
      const work=brake && lift<.05 ? Math.max(0,previousSpeed**2-forward**2) : 0
      brakeHeat.value=Math.min(1,brakeHeat.value*Math.exp(-dt*(.079+.002*forward))+
        Math.min(work,dt*55*previousSpeed)/3450)
      previousSpeed=forward
      wingPaint.color.copy(paint.color)
      const deployed = (1 - lift) * T.MathUtils.smoothstep(speed, 18, 36)
      aero.position.y = T.MathUtils.damp(aero.position.y, body.userData.concept ? 1.15 + .15 * deployed : 0.765 + 0.445 * deployed, 6, dt)
      foil.rotation.x = T.MathUtils.damp(foil.rotation.x, -deployed * (brake ? 0.8 : 0.095), 9, dt)
      aero.visible = body.userData.concept ? lift < .1 : aero.position.y > 0.865
      signals.forEach((m, i) =>
        m.color.set(
          Math.abs(steer) > 0.45 && Number(steer > 0) === i && Math.sin(t * 8) > 0
            ? '#ffac24'
            : '#36170b',
        ),
      )
      led.color.set(brake ? '#ff6444' : '#fa180d')
      core.color.set(brake ? '#fff3bb' : '#ff8955')
      for (const lamp of lamps) lamp.material.opacity = brake ? 0.96 : 0.38
      wheels.forEach((w,i) => {
        w.position.y =
          0.373 * (w.userData.radius ?? 1) + Math.abs(w.rotation.z) * .11 +
          Math.min(0.033, Math.abs(body.rotation.z) * 0.36) *
            Math.sign(w.position.x * body.rotation.z) *
            0.32
        w.rotation.order = 'YXZ'
        // Inner tyre follows a shorter arc. A collapsed control arm pulls
        // the hub back and toes the wheel out, even with the rack centred.
        const rack=-steer*.38*(1-lift)
        const side=Math.sign(w.position.x)
        const tangent=Math.tan(rack)
        const bend=Math.abs(w.rotation.z)
        const axle=w.userData.axleZ
        w.position.z=axle-Math.sign(axle)*Math.min(.145,bend*.32)
        w.rotation.y=(axle<0 ? Math.atan(tangent/(1+side*.319*tangent)) : 0)-side*bend*.24
        calipers[i].position.copy(w.position)
        calipers[i].rotation.set(0, w.rotation.y, w.rotation.z, 'YXZ')
        w.rotation.x -= ((speed + (axle>0 ? 32*rearSlip : 0)) * dt) / (0.373 * (w.userData.radius ?? 1))
      })
      wings.forEach((w, i) => {
        fans[i].rotation.y += (i ? 1 : -1) * dt * lift * (8 + Math.abs(speed) * 0.15)
        w.visible = lift > 0.008
        // Sweep the hinges aft while the telescoping sections retract.
        w.rotation.y = (i ? -1 : 1) * (0.81 * (1 - lift))
        w.scale.x = Math.max(0.001, lift)
        w.scale.z = 0.35 + 0.65 * lift
        w.rotation.z = (i ? 1 : -1) * (0.094 - 0.17 * steer * (i ? 1 : -1))
      })
      for (const jet of thrusters) {
        jet.visible = boost || lift > 0.1
        jet.scale.setScalar((boost ? 1.26 : 0.56) * (1 + 0.105 * Math.sin(t * 41)))
      }
      body.rotation.z = -steer * (0.044 + lift * 0.32)
    },
  }
}
