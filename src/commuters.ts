import { windows } from './window-light'
import { receivesSun } from './lighting'
import { priority } from './commuter-priority'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import url from './kasumi-assets/commuter.glb?url&inline'
import knit from './kasumi-assets/knit.glb?url&inline'
import office from './kasumi-assets/office.glb?url&inline'
import { mobile } from './mobile'

const local = new T.Vector3(),
  axis = new T.Vector3(),
  delta = new T.Quaternion(),
  inverse = new T.Quaternion(),
  parentRotation = new T.Quaternion()
// Rotate a joint in its parent's coordinate frame, keeping the exported rest pose.
function aim(bone: T.Object3D, child: T.Object3D, goal: T.Vector3) {
  bone.getWorldPosition(local)
  child.getWorldPosition(axis).sub(local).normalize()
  delta.setFromUnitVectors(axis, local.sub(goal).negate().normalize())
  bone.parent!.getWorldQuaternion(parentRotation)
  bone.quaternion.premultiply(
    delta.premultiply(inverse.copy(parentRotation).invert()).multiply(parentRotation),
  )
}
// Solve the elbow on the circle shared by both limb segments. The pole
// biases it down and away from the torso without stretching the skeleton.
const shoulder = new T.Vector3(), direction = new T.Vector3(), joint = new T.Vector3()
function reachGrip(arm:T.Object3D, elbow:T.Object3D, hand:T.Object3D, goal:T.Vector3, pole:T.Vector3) {
  arm.getWorldPosition(shoulder)
  elbow.getWorldPosition(joint)
  const a = shoulder.distanceTo(joint), b = hand.getWorldPosition(local).distanceTo(joint)
  direction.subVectors(goal, shoulder)
  const length = direction.length()
  if (length < .001 || Math.min(a,b) < .001) return
  direction.divideScalar(length)
  const d = T.MathUtils.clamp(length, Math.abs(a-b)+.0001, a+b-.0001)
  const along = (a*a-b*b+d*d)/(2*d)
  joint.subVectors(pole,shoulder)
  joint.addScaledVector(direction,-joint.dot(direction)).normalize()
  joint.multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).add(shoulder).addScaledVector(direction,along)
  aim(arm,elbow,joint)
  aim(elbow,hand,goal)
}
const models = [
  { name: 'tee', url, slots: mobile ? 1 : 6, height: 1.78, sole: 0.096 },
  { name: 'knit', url: knit, slots: mobile ? 1 : 6, height: 1.65, sole: 0.088 },
  { name: 'office', url: office, slots: mobile ? 2 : 6, height: 1.7, sole: 0.098 },
] as const
function actor(
  scene: T.Scene,
  source: T.Group,
  clips: T.AnimationClip[],
  model: (typeof models)[number],
) {
  const sweater = model.name === 'knit'
  const suit = model.name === 'office'
  const root = clone(source)
  root.name = 'Kasumi commuter'
  root.visible = false
  scene.add(root)
  const mesh = root.getObjectByName('char1') as T.SkinnedMesh
  mesh.frustumCulled = false
  const base = mesh.material as T.MeshStandardMaterial
  mesh.material = base.clone()
  const fabric = new T.Color()
  const palette = suit
    ? [0x9fb8cf, 0xc9b6b5, 0xc6c8ca, 0x94b6ae, 0xa597b8]
    : sweater
      ? [0xa35757, 0x667366, 0xc3b08f, 0x72729a, 0x457382]
      : [0x486886, 0x935843, 0x344242, 0xa1947c, 0x67617f]
  const head = root.getObjectByName('Head')!
  const rest = new T.Quaternion()
  const chest = root.getObjectByName('Spine2') || root.getObjectByName('Spine')
  const chestRest = chest?.quaternion.clone()
  root.userData.style = model.name
  const shape = new T.Vector4(),
    motion = new T.Vector4()
  const shopKey=new T.Vector3(), shopEnergy=new T.Vector3()
  const material = mesh.material as T.MeshStandardMaterial
  receivesSun(material)
  const sunlight = material.onBeforeCompile
  material.onBeforeCompile = (s, renderer) => {
    sunlight.call(material,s,renderer)
    s.uniforms.shopKey={value:shopKey}
    s.uniforms.shopEnergy={value:shopEnergy}
    s.uniforms.heightFactor = { value: 1.78 / model.height }
    s.uniforms.officeStyle = { value: Number(suit) }
    s.uniforms.knitStyle = { value: Number(sweater) }
    s.uniforms.fabric = { value: fabric }
    s.uniforms.shapeDNA = { value: shape }
    s.uniforms.motion = { value: motion }
    const common = `
      uniform float knitStyle, officeStyle, heightFactor;
      uniform vec4 shapeDNA, motion;
      varying vec3 vZones, vBind;
    `
    s.fragmentShader =
      common +
      'uniform vec3 fabric, shopKey, shopEnergy;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
      float neutral=1.-smoothstep(.04,.13,abs(diffuseColor.r-diffuseColor.b));
      // The warm knit and blue denim overlap at the hem.
      float wool=smoothstep(.28,.58,(diffuseColor.r-diffuseColor.b)/max(diffuseColor.r,.01));
      // Keep the blouse and hands out of the charcoal jacket dye.
      float jacket=1.-smoothstep(.08,.28,diffuseColor.r);
      float cloth=vZones.x*mix(mix(neutral,wool,knitStyle),jacket,officeStyle);
      vec3 dye=mix(fabric*1.7,fabric*vec3(2.1,3.6,6.0),knitStyle);
      diffuseColor.rgb *= mix(vec3(1.),dye*(1.-.19*motion.w),cloth);
      // Suppress the weave beyond its pixel footprint to prevent crawling.
      vec2 yarn=vBind.xy*vec2(640.,850.);
      float detail=1.-smoothstep(.6,3.,max(fwidth(yarn.x),fwidth(yarn.y)));
      float weave=sin(yarn.x+sin(yarn.y))*cos(yarn.y);
      diffuseColor.rgb*=1.+cloth*detail*weave*mix(.065,.16,knitStyle);
      float hair=vZones.z*(1.-smoothstep(.075,.32,diffuseColor.r));
      vec3 strand=mix(vec3(.48,.55,.72),vec3(1.95,2.05,1.86),shapeDNA.w);
      diffuseColor.rgb *= mix(vec3(1.),strand,hair);
      diffuseColor.rgb *= mix(vec3(1.),vec3(1.)+vec3(1.,1.13,1.23)*shapeDNA.z,vZones.y*(1.-hair));
      `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
        // Rain catches shoulder ridges first. Fix the absorption pattern to the garment.
        float ridge=.5+.25*sin(vBind.y*55.+vBind.x*18.)+.25*cos(vBind.z*41.-vBind.x*33.);
        float soaked=motion.w*clamp(.36+.52*ridge+.33*smoothstep(1.21,1.43,vBind.y*heightFactor),0.,1.);
        diffuseColor.rgb*=1.-.25*soaked*cloth;
        roughnessFactor=mix(roughnessFactor,.84-.43*soaked+.04*detail*weave,cloth);
        roughnessFactor=mix(roughnessFactor,.60-.1*motion.w,vZones.y*(1.-hair));
        roughnessFactor=mix(roughnessFactor,.56-.19*motion.w,hair);
      `,
        )
        .replace('#include <opaque_fragment>', `
          // View-space normals include the skinning and fabric normal map.
          vec3 windowDir=mat3(viewMatrix)*shopKey;
          float facing=dot(normal,windowDir);
          float wrapLight=clamp(.43+.57*facing,0.,1.);
          float skin=vZones.y*(1.-hair);
          vec3 bounce=diffuseColor.rgb*(.12+.82*wrapLight);
          bounce+=diffuseColor.rgb*vec3(.33,.135,.085)*skin*(1.-abs(facing));
          float gloss=pow(max(0.,dot(reflect(-windowDir,normal),normalize(vViewPosition))),19.);
          outgoingLight+=shopEnergy*(bounce+gloss*(.022+.09*hair+.07*soaked*cloth));
          float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          outgoingLight+=reflectedLight.indirectDiffuse*grazing*cloth*(.55+.48*knitStyle)*(1.-soaked);
          #include <opaque_fragment>
        `)
    // Use bind-space coordinates so the masks stay attached during animation.
    s.vertexShader =
      common +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      vBind=position;
      float h=position.y*heightFactor;
      float head=smoothstep(1.45,1.52,h);
      float hair=head*max(smoothstep(1.63,1.74,h),1.-smoothstep(-.065,.033,position.z));
      float top=smoothstep(.84,.98,h)*(1.-smoothstep(1.38,1.47,h));
      float torso=1.-smoothstep(.145,.22,abs(position.x));
      // Hands begin at 0.367 m from centre in the knit bind pose.
      float sweaterMask=(1.-smoothstep(.344,.367,abs(position.x)))*smoothstep(.65,.72,h)*(1.-smoothstep(1.39,1.46,h));
      float jacketMask=top*(1.-smoothstep(.35,.39,abs(position.x)));
      vZones=vec3(mix(mix(top*torso,sweaterMask,knitStyle),jacketMask,officeStyle),head,hair);
      float jaw=head*(1.-smoothstep(1.52,1.65,h));
      transformed.x *= 1.+shapeDNA.x*jaw+.45*shapeDNA.y*hair;
      transformed.z += shapeDNA.y*.07*head*smoothstep(.035,.11,position.z);
      transformed.y += shapeDNA.y*.14*smoothstep(1.64,1.78,h);
      float loose=top*torso*(1.-smoothstep(.98,1.22,h));
      float fold=sin(position.x*36.+position.y*13.+motion.x);
      transformed.z += loose*motion.y*fold;
      transformed.x += loose*motion.z;
      transformed.y += loose*motion.y*.35*fold;
      `,
      )
  }
  const mixer = new T.AnimationMixer(root)
  const action = clips.map((c) => mixer.clipAction(c).play())
  // Crossfade poses instead of interpolating across the wrap of a stride.
  const idle = mixer.clipAction(clips.find((c) => c.name === 'walk')!.clone()).play()
  const opposite = mixer.clipAction(idle.getClip().clone()).play()
  const bone = (id: string) => root.getObjectByName(id)!
  const hip = bone('Hips'),
    arm = bone('LeftArm'),
    elbow = bone('LeftForeArm'),
    hand = bone('LeftHand'),
    rightArm = bone('RightArm'),
    rightElbow = bone('RightForeArm'),
    rightHand = bone('RightHand')
  const wristRest = hand.quaternion.clone()
  const foot = [bone('LeftFoot'), bone('RightFoot')]
  const grip = new T.Vector3(),
    bend = new T.Vector3()
  return {
    root,
    pose(
      id: number,
      basis: T.Object3D,
      phase: number,
      weight: number,
      run: boolean,
      shade: boolean,
      time: number,
      y: number,
      turn: number,
      wet: number,
      nod: number,
      reach: boolean,
      hx: number,
      hy: number,
      hz: number,
      shaft: number,
    ) {
      const variant = (id * 47 + Math.floor(id / 7)) % 101
      if (root.userData.walker !== id) {
        root.userData.walker = id
        shape.set(
          ((variant % 7) - 3) * 0.039,
          ((variant % 9) - 4) * 0.027,
          ((variant % 5) - 2) * 0.105,
          (variant % 11) / 10,
        )
        fabric.setHex(palette[variant % palette.length])
      }
      root.visible = true
      windows.sample(basis.position,shopKey,shopEnergy)
      root.position.copy(basis.position)
      root.quaternion.copy(basis.quaternion)
      root.scale.copy(basis.scale)
      root.scale.x *= 0.94 + 0.035 * (variant % 4)
      const breath = Math.sin(time * (1.62 + 0.09 * (variant % 6)) + variant)
      const moving = T.MathUtils.smoothstep(weight, 0.04, 0.82)
      const stride = phase * Math.PI * 2
      const rain = T.MathUtils.clamp(wet, 0, 1)
      motion.set(
        variant + time * 1.35 + Math.sin(stride) * moving,
        (0.0025 + moving * (run ? 0.011 : 0.006)) * (1 - 0.38 * rain),
        0.009 * moving * Math.sin(stride - 0.65),
        rain,
      )
      for (const a of action) {
        const c = a.getClip()
        a.setEffectiveWeight((c.name === 'run') === run ? moving : 0)
        a.time = (phase % 1) * c.duration
      }
      // Average opposite steps to bring both feet underneath a standing body.
      idle.setEffectiveWeight(0.5 * (1 - moving))
      opposite.setEffectiveWeight(0.5 * (1 - moving))
      opposite.time = (0.7 - 0.012 * breath) * opposite.getClip().duration
      idle.time = (0.2 + 0.012 * breath) * idle.getClip().duration
      // Restore the unmodified head pose even when the mixer skips a constant track.
      if (root.userData.posed) head.quaternion.copy(rest)
      if (chest && chestRest) chest.quaternion.copy(chestRest)
      hand.quaternion.copy(wristRest)
      mixer.update(0)
      if (chest && chestRest) {
        chestRest.copy(chest.quaternion)
        chest.parent!.getWorldQuaternion(parentRotation).invert()
        axis.set(1,0,0).applyQuaternion(root.quaternion).applyQuaternion(parentRotation)
        const lean = .012*breath + .056*rain + (run ? .075*moving : 0)
        chest.quaternion.premultiply(delta.setFromAxisAngle(axis,lean))
        axis.set(0,1,0).applyQuaternion(parentRotation)
        chest.quaternion.premultiply(delta.setFromAxisAngle(axis,.18*turn+.023*moving*Math.sin(stride)))
      }
      rest.copy(head.quaternion)
      root.userData.posed = true
      // Both rigs have different local head axes. Turn about world up.
      head.parent!.getWorldQuaternion(parentRotation)
      axis.set(0, 1, 0).applyQuaternion(parentRotation.invert())
      head.quaternion.premultiply(delta.setFromAxisAngle(axis, turn * 0.84))
      axis.set(1, 0, 0).applyQuaternion(root.quaternion).applyQuaternion(parentRotation)
      const tuck = rain * (shade ? 0.035 : 0.16)
      head.quaternion.premultiply(delta.setFromAxisAngle(axis, 0.024 * breath + tuck + nod))
      hip.position.x = hip.position.z = 0
      const sole = Math.min(foot[0].getWorldPosition(local).y, foot[1].getWorldPosition(local).y)
      root.position.y += basis.position.y + model.sole * basis.scale.y - sole
      if (reach) {
        grip.set(hx, hy, hz).applyMatrix4(basis.matrix)
        // Raise the elbow with a protective forearm or phone at the ear.
        const lift = T.MathUtils.smoothstep(hy-y, .39, .54)
        bend.set(-.28, y+.19+.22*lift, .075+.21*lift).applyMatrix4(basis.matrix)
        reachGrip(rightArm,rightElbow,rightHand,grip,bend)
      }
      if (shade) {
        grip.set(0.18, y + 0.24, shaft-.045).applyMatrix4(basis.matrix)
        bend.set(0.27, y + 0.06, -0.16).applyMatrix4(basis.matrix)
        reachGrip(arm,elbow,hand,grip,bend)
        // The imported hands have one wrist bone, without articulated fingers.
        // Roll the palm around the forearm, leaving the solved wrist in place.
        axis.copy(hand.position).normalize()
        hand.quaternion.premultiply(delta.setFromAxisAngle(axis,1.24))
      }
    },
  }
}
export function commuters(scene: T.Scene) {
  const ranks = models.map(m=>priority(m.slots))
  const pools: ReturnType<typeof actor>[][] = models.map(() => [])
  const loader = new GLTFLoader()
  let started = false
  async function load() {
    for (const [style, model] of models.entries()) {
      try {
        const { scene: source, animations } = await loader.loadAsync(model.url)
        for (let n = 0; n < model.slots; n++)
          pools[style].push(actor(scene, source, animations, model))
      } catch (error) {
        console.warn('Commuter unavailable', error)
      }
    }
  }
  return {
    rangeSquared: mobile ? 15 ** 2 : 38 ** 2,
    reset() {
      for (const rank of ranks) rank.advance()
      for (const pool of pools) for (const a of pool) a.root.visible = false
    },
    begin() {
      if (started) return
      started = true
      void load()
    },
    draw(distanceSquared:number, ...args: Parameters<ReturnType<typeof actor>['pose']>) {
      // Identity follows the simulation slot, independent of camera or draw order.
      const id = args[0]
      const style = id % 3 === 2 ? 2 : (id ^ (id >> 2) ^ (id >> 5)) & 1
      if (!ranks[style].consider(id,distanceSquared)) return false
      const pool = pools[style]
      for (const a of pool)
        if (!a.root.visible) {
          a.pose(...args)
          return true
        }
      return false
    },
  }
}
