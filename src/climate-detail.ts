// Angular value noise with wrapped lattice indices keeps both ends of the ring welded.
function octave(angle: number, segments: number, seed: number) {
  const x = (angle / (2 * Math.PI)) * segments
  const i = Math.floor(x),
    t = x - i
  function sample(k: number) {
    const n = Math.sin((k % segments) * 78.233 + seed * 17.913) * 43758.5453
    return n - Math.floor(n)
  }
  return sample(i) + (sample(i + 1) - sample(i)) * t * t * (3 - 2 * t)
}

export function ridgeHeight(id: number, a: number, layer: number) {
  const seed = id * 19 + layer * 131
  const mass = octave(a, 11, seed) * 0.62 + octave(a, 27, seed + 1) * 0.38
  const detail = octave(a, 68, seed + 2) * 0.7 + octave(a, 169, seed + 3) * 0.3
  const serration = 1 - Math.abs(2 * octave(a, 34, seed + 4) - 1)
  const depth = layer * 76
  switch (id) {
    case 1:
    case 10: {
      // Resistant cap rock with terraced scarps
      const step = mass * 4
      return 67 + depth + 36 * (Math.floor(step) + Math.min(1, (step % 1) * 3)) + detail * 27
    }
    case 2:
      return 68 + depth + mass * 223 + serration * 72 + detail * 34
    case 9:
      return 51 + layer * 27 + mass * 56 + detail * 14 + Math.pow(serration, 3) * 10
    case 6:
    case 7:
      return 52 + depth + mass * 99 + Math.pow(serration, id === 6 ? 3 : 6) * 125 + detail * 31
    case 4:
    case 12:
      return 52 + depth + mass * 73 + detail * 18
    case 3:
    case 5:
    case 13:
      return 64 + depth + mass * 152 + detail * 16
    default:
      return 65 + depth + mass * 123 + serration * 24 + detail * 38
  }
}

// Only the selected world's snippet is compiled. Reuse terrain and pavement samples
// already in the material. Keep small details away from the horizon to prevent shimmer.
export function roadClimate(id: number) {
  if ([1, 2, 9, 10].includes(id)) {
    const tint =
      id === 2
        ? 'vec3(.72,.81,.92)'
        : id === 9
          ? 'vec3(.32,.31,.3)'
          : id === 10
            ? 'vec3(.54,.185,.069)'
            : 'vec3(.45,.255,.126)'
    return `
    float drift=grain.r*.46+grain.b*.31+grit.g*.26+.09*sin(landPos.x*.33+landPos.z*.19+grain.g*7.);
    float rut=abs(abs(fract(across*3.)-.5)-.176);
    float trafficPath=1.-smoothstep(.025,.089+fwidth(rut),rut+grit.g*.013);
    float cover=smoothstep(${id === 2 ? '.06,.56' : '.15,.68'},across*.55+drift);
    vec3 deposit=${tint}*(.54+.75*roadGrain.r+.42*relief);
    diffuseColor.rgb=mix(diffuseColor.rgb,deposit,cover*(.93-.69*trafficPath));
    diffuseColor.rgb*=1.-trafficPath*.24*closeUp;
    `
  }
  if ([8, 11, 14].includes(id)) {
    return `
    vec2 plateUv=vec2(across*5.,vMapUv.y*2.2);
    vec2 joint=abs(fract(plateUv+.5)-.5);
    vec2 seamAA=fwidth(plateUv);
    float gasket=1.-smoothstep(.002,.009+seamAA.y,joint.y);
    float drainage=1.-smoothstep(.025,.047+seamAA.x,abs(joint.x-.059));
    float ribs=smoothstep(.28,.41,abs(fract(plateUv.y*36.)-.5));
    float metal=drainage*step(.76,across);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.136,.15)*(.55+roadGrain.r),metal*closeUp);
    diffuseColor.rgb*=1.-closeUp*max(gasket*.67,metal*ribs*.79);
    `
  }
  if (id === 6)
    return `
    float split=abs(grain.b+.16*grain.g+grit.r*.035);
    float fissure=1.-smoothstep(.001,.012+fwidth(split),split);
    diffuseColor.rgb+=vec3(1.35,.137,.009)*fissure*smoothstep(.24,.84,across+grain.r)*(.72+.23*sin(tide+landPos.x));
  `
  if (id === 4 || id === 12 || id === 7)
    return `
    vec2 ripple=landPos.xz*.89+grit.rg+grain.gb*3.;
    float sparkle=sin(ripple.x+tide*.71)+cos(ripple.y-tide*.54);
    diffuseColor.rgb+=vec3(.041,.112,.145)*smoothstep(1.4,1.97,abs(sparkle))*closeUp*(.5+pools);
  `
  return `
    vec2 scatter=landPos.xz*3.6;
    vec2 cell=floor(scatter);
    float rollSeed=fract(52.982*fract(dot(cell,vec2(.06711,.005838))));
    vec2 leaf=fract(scatter)-.5+.48*(fract(rollSeed*vec2(23.,47.))-.5);
    float shape=length(vec2(leaf.x+leaf.y*(rollSeed-.5)*2.,leaf.y*${id === 5 ? '3.8' : '1.56'}));
    float litter=(1.-smoothstep(.083,.14+fwidth(shape),shape))*step(.69,rollSeed)*smoothstep(.21,.88,across+grain.b*1.31);
    diffuseColor.rgb=mix(diffuseColor.rgb,${id === 3 ? 'vec3(.94,.54,.57)' : id === 5 ? 'vec3(.41,.172,.048)' : 'vec3(.61,.73,.24)'}*rollSeed,litter*closeUp);
  `
}
