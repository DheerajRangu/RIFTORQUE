import * as T from 'three'

// Pack consecutive slices into RG. Interpolation in Z gives continuous 3D noise.
export function cloudVolume() {
  const data = new Uint8Array(256 * 256 * 2)
  let seed = 8113
  for (let i = 0; i < data.length; i += 2) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  for (let j = 0; j < 256; j++)
    for (let i = 0; i < 256; i++)
      data[(j * 256 + i) * 2 + 1] = data[(((j + 89) % 256) * 256 + ((i + 37) % 256)) * 2]
  const tex = new T.DataTexture(data, 256, 256, T.RGFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = tex.minFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

export const cloudShader = `
uniform sampler2D volumeNoise;
uniform float cinematic;
float vapour(vec3 p){
 vec3 f=fract(p);vec3 ip=floor(p);f=f*f*(3.-2.*f);
 vec2 rg=textureLod(volumeNoise,(ip.xy+f.xy+ip.z*vec2(37.,89.)+.5)/256.,0.).rg;
 return mix(rg.x,rg.y,f.z);
}
vec3 weatherSky(vec3 d,vec3 sky){
 float above=smoothstep(.045,.20,d.y);
 if(above<.002)return sky;
 vec3 toSun=solarAxis;
 float sun=max(0.,dot(d,toSun));
 float clear=(1.-conditions.z)*(1.-conditions.w);
 float scatter=pow(sun,32.)*conditions.y*clear;
 sky+=vec3(.96,.86,.69)*conditions.x*clear*(.17*pow(sun,19.)+.42*pow(sun,228.)+smoothstep(.99991,.99998,sun));
 vec3 c=sky+vec3(.16,.064,.013)*scatter;
 // Thin lower scud casts moving shadows even on the mobile preset.
 vec3 low=(cameraPosition+d*((368.-cameraPosition.y)/max(.075,d.y))+vec3(13.,.09,4.5)*windTime)*.005;
 float fleck=.65*vapour(low)+.23*vapour(low*2.56)+.12*vapour(low*6.2);
 // Shear the high layer across the faster, lower storm deck.
 vec3 cirrus=low*vec3(.31,.17,.82)+windTime*vec3(-.029,0.,.008);
 float high=smoothstep(.48,.73,vapour(cirrus)*.7+vapour(cirrus*3.7)*.3);
 c=mix(c,airColor*.84+vec3(.69,.35,.13)*scatter,high*above*.34);
 float veil=smoothstep(.49,.76,fleck+.12*conditions.z);
 float edge=veil*(1.-veil)*4.;
 c+=above*edge*scatter*vec3(.42,.23,.11);
 vec3 tint=airColor*(.37+.28*conditions.x-.22*conditions.z)+vec3(.72,.36,.14)*scatter*(1.-veil);
 c=mix(c,tint+flash*.38,above*veil*(.36+.31*conditions.z));
 if(cinematic<.5)return c;
 // Sample a moving cloud deck at 420 to 670 metres above the road.
 float trans=1.; vec3 lit=vec3(0.);
 vec3 drift=vec3(windTime*9.7,.16*windTime,windTime*3.15);
 for(int i=0;i<5;i++){
  float h=float(i)*.25;
  vec3 samplePos=(cameraPosition+d*((420.+250.*h-cameraPosition.y)/max(.068,d.y))+drift)*.004;
  float n=vapour(samplePos)*.57+vapour(samplePos*2.5)*.29+vapour(samplePos*6.2)*.14;
  float density=smoothstep(.45,.79,n+conditions.z*.15-abs(h-.5)*.17);
  float opacity=density*(.28+.23*conditions.z);
  vec3 body=airColor*(.15+.88*h)*(1.-conditions.z*.52);
  vec3 lining=vec3(1.,.49,.19)*scatter*(1.-density);
  lit+=trans*(body+lining+flash*.44)*opacity;
  trans*=1.-opacity;
 }
 return mix(c,c*trans+lit,above);
}`
