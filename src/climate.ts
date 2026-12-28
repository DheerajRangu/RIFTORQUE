import { squall } from './squall'
import {
  compatible,
  weather,
  air,
  advanceWeather,
  randomWeather,
  preset,
  selectWeather,
  skies,
} from './forecast'
import { skyWrap } from './sky-wrap'
import * as T from 'three'
import sky from './atmosphere.webp?inline'
const atlas = new T.TextureLoader().load(sky)
atlas.colorSpace = T.SRGBColorSpace
export const climate = {
  weatherAtlas: { value: atlas },
  // Sun, twilight, storm front, mist
  conditions: { value: new T.Vector4(0, 1, 0, 0) },
  coat: { value: 0.92 },
  waterLevel: { value: 0.3 },
  reflections: { value: 1 },
  flash: { value: 0 },
  precipitation: { value: 0.42 },
  wetness: { value: 0.94 },
  windTime: { value: 0 },
  rainWind: { value: new T.Vector2() },
  rainDrift: { value: new T.Vector2() },
  solarAxis: { value: new T.Vector3(.48, .07, -.877).normalize() },
  cityDensity: { value: .003 },
  airColor: { value: new T.Color('#687589') },
}

import {hunt} from './hunt-rules.ts'
export const climateName = () => skies[hunt.active?8:weather.id]
export const forecast = () =>
  hunt.active || weather.id !== 12
    ? climateName().toUpperCase()
    : air.rain > 0.72
      ? 'STORM'
      : air.rain > 0.1
        ? 'SHOWERS'
        : air.fog > 0.32
          ? 'MIST'
          : air.cloud > 0.48
            ? 'OVERCAST'
            : 'CLEAR'
export function cycleWeather() {
  selectWeather({...preset((weather.id + 1) % 13, weather.hour),clock:weather.clock})
}
const hours = [6, 12, 18.5, 23]
export const sunPhase = (hour: number) => (hour < 5 || hour >= 20 ? 3 : hour < 8 ? 0 : hour < 17 ? 1 : 2)
export const timeLabel = (hour: number) => ['Dawn', 'Day', 'Dusk', 'Night'][sunPhase(hour)]
export const nextHour = (hour: number) => hours[(sunPhase(hour) + 1) % 4]
const { smoothstep, damp, lerp } = T.MathUtils
const sunFog = new T.Color('#a6c6d9'),
  lowSun = new T.Color('#d7b097'),
  blueHour = new T.Color('#657996'),
  dark = new T.Color('#192438'),
  foggy = new T.Color('#a6b2bc')
export function tickWeather(dt: number, hour: number, shelter: boolean, map = 0, locked = false) {
  const amount = advanceWeather(dt, map, shelter, locked)
  const c = climate.conditions.value,
    light = 12 - Math.abs(hour - 12)
  c.x = smoothstep(light, 5.9, 8)
  c.y = (1 - c.x) * smoothstep(light, 4.1, 5.5)
  c.z = air.cloud * 0.87
  c.w = air.fog
  climate.airColor.value
    .copy(dark)
    .lerp(blueHour, c.y)
    .lerp(sunFog, c.x)
    .lerp(foggy, 0.82 * c.w)
    .multiplyScalar(1 - 0.38 * c.z)
  if (!map) {
    climate.airColor.value.lerp(lowSun, .23*c.y*(1-.91*c.z)*(1-.86*c.w))
    // Night mist scatters local lights, with no daylight feeding it.
    climate.airColor.value.multiplyScalar(1 - (1 - c.x - c.y) * .53 * c.w)
  }
  climate.windTime.value += dt * (0.4 + air.wind * (3.5 + 0.33 * Math.sin(air.time)))
  // Integrate velocity rather than multiplying the current gust by total time.
  const wind=climate.rainWind.value, drift=climate.rainDrift.value
  const response=1-Math.exp(-dt*4.5)
  const gust=(map===0 ? .84 : 0)
  wind.x+=response*(air.wind*(6.2+2.1*Math.sin(air.time*.87))+gust*squall.gustX-wind.x)
  wind.y+=response*(air.wind*(1.9+3.3*Math.cos(air.time*.53))+gust*squall.gustZ-wind.y)
  drift.addScaledVector(wind,dt)
  drift.x%=42
  drift.y%=42
  climate.precipitation.value = amount
  climate.wetness.value = compatible(map) ? air.wet : 0
  climate.coat.value = compatible(map) ? air.coat : 0
  climate.waterLevel.value = air.standing
  climate.reflections.value = weather.reflection
  climate.flash.value *= Math.exp(-dt * 6)
  if (weather.flash === 0) climate.flash.value = 0
  if (air.thunder > 0.08 && amount > 0.12 && (air.nextStrike -= dt) <= 0) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    climate.flash.value = weather.flash === 0 ? 0 : reduced || weather.flash === 1 ? 0.13 : 0.62
    air.nextStrike = (6 + randomWeather() * 12) / air.thunder
    air.thunderAt = (410 + randomWeather() * 720) / 343
  }
  if (air.thunderAt > 0 && (air.thunderAt -= dt) <= 0 && weather.volume > 0) thunder()
  if (hiss && rumble) {
    hiss.gain.setTargetAtTime(
      weather.volume *
        (amount * 1.48 + (shelter ? 0.1 * air.rain : 0) + Math.min(1, air.speedMS / 55) * air.wet * 0.4) *
        (air.interior ? 0.43 : 1),
      hiss.context.currentTime,
      0.14,
    )
    rumble.frequency.value = air.interior ? 1550 : shelter ? 830 : lerp(2500, 7000, amount)
  }
}
// Filtered noise for the continuous rain bed and delayed thunder.
let hiss: GainNode,
  rumble: BiquadFilterNode,
  thunder = () => {}
export function weatherSound(ctx: AudioContext, output: GainNode) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.loop = true
  hiss = ctx.createGain()
  hiss.gain.value = 0
  rumble = ctx.createBiquadFilter()
  rumble.type = 'lowpass'
  src.connect(rumble).connect(hiss).connect(output)
  src.start()
  thunder = () => {
    const t = ctx.currentTime,
      gain = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    filter.frequency.value = 180
    filter.Q.value = 3
    gain.gain.setValueAtTime(0.001, t)
    gain.gain.linearRampToValueAtTime(Math.max(0.001, 7 * weather.volume), t + 0.13)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 3.7)
    const roll = ctx.createBufferSource()
    roll.buffer = buffer
    roll.connect(filter).connect(gain).connect(output)
    roll.start()
  }
}
export const skyShader = `
${skyWrap}
uniform sampler2D weatherAtlas;
uniform float flash,windTime;
uniform vec4 conditions;
uniform vec3 airColor,solarAxis;
uniform float cityDensity;
vec3 baySky(sampler2D pano,vec3 d){
 float a=skyPhase(d,.422,1./2.75);
 float elev=asin(clamp(d.y,-1.,1.));
 // Wind above the ridgeline, including its reflection in the bay.
 float high=smoothstep(.072,.35,d.y);
 float flow=windTime*.0031;
 float phase=mod(a+flow,2.);
 // Keep the bright part of the dusk panorama facing the actual key light.
 float az=atan(solarAxis.x,-solarAxis.z)-.501;
 vec2 turn=vec2(cos(az),sin(az));
 vec3 evening=vec3(dot(d.xz,turn),d.y,d.z*turn.x-d.x*turn.y);
 float duskPhase=skyPhase(evening,.422,1./2.75);
 vec3 sunset=mix(singleLightSky(pano,duskPhase,.268+elev*.94),
                 singleLightSky(pano,mod(duskPhase+flow,2.),.268+elev*.94),high);
 float u=skyStrip(phase);
 float h=clamp(.38*elev,-.038,.268);
 vec3 sunny=texture2D(weatherAtlas,vec2(u,.715+h)).rgb;
 vec3 night=mix(singleLightSky(weatherAtlas,a,.048+h),singleLightSky(weatherAtlas,phase,.048+h),high);
 vec3 grey=texture2D(weatherAtlas,vec2(u,.378+h)).rgb;
 vec3 col=mix(night,sunset,conditions.y);
 col=mix(col,sunny,conditions.x);
 col=mix(col,grey*(.17+.78*conditions.x+.48*conditions.y),conditions.z*.92);
 col+=vec3(.65,.78,1.)*flash*(.16+grey);
 float haze=clamp(.17*(1.-smoothstep(-.12,.015,d.y))+conditions.w*.95*(1.-smoothstep(.04,.7,d.y)),0.,1.);
 // Match the long path through the street haze without hiding the bay.
 float horizon=(1.-smoothstep(.005,.26,d.y))*smoothstep(.002,.009,cityDensity);
 return mix(col,airColor,max(haze,horizon));
}`
