// Shape the existing crank wave, firing tone and shared road noise in real time.
// All paths terminate at the game's mute/pause bus.
type DriveSound = {
  car:number, rpm:number, gear:string, speed:number, gas:boolean, boost:boolean, spin:number,
  interior:boolean, tunnel:boolean, damage:number, rate:number, session:number, off:boolean
}
export function motorMix(ctx:BaseAudioContext, bed:AudioBufferSourceNode, master:AudioNode) {
  const crank=ctx.createOscillator(), firing=ctx.createOscillator()
  // One four-stroke cycle spans two revolutions. Weight the near and far
  // exhaust banks differently so the beat survives even at steady throttle.
  function exhaustCycle(banks:number[]){
    const re=new Float32Array(97), im=new Float32Array(97)
    for(let k=1;k<re.length;k++){
      const h=k/banks.length
      const envelope=h/(.23+h*h)*Math.exp(-h*.12)
      banks.forEach((weight,i)=>{
        const phase=2*Math.PI*h*(i+.046*(1-weight))
        re[k]+=weight*envelope*Math.cos(phase)
        im[k]+=weight*envelope*Math.sin(phase)
      })
    }
    return ctx.createPeriodicWave(re,im)
  }
  const cycles={
    6:exhaustCycle([1,.59,.92,.68,.94,.61]),
    8:exhaustCycle([1,.46,.52,.93,.48,.98,.89,.5]),
    12:exhaustCycle([1,.71,.91,.68,.87,.74,.97,.69,.94,.73,.9,.67])
  }
  const profiles:Record<number,6|8|12>={1:6,3:6,5:12,6:6,9:12,12:6,14:12,16:6}
  const original=ctx.createPeriodicWave(new Float32Array(9),
    new Float32Array([0,.69,.28,.49,.36,.12,.21,.05,.07]))
  let cylinders=0
  crank.setPeriodicWave(original)
  firing.type='triangle'
  function gain(input:AudioNode, value=0){
    const g=ctx.createGain()
    g.gain.value=value
    input.connect(g)
    return g
  }
  function filter(input:AudioNode,type:BiquadFilterType,hz:number,q:number){
    const f=ctx.createBiquadFilter()
    f.type=type
    f.frequency.value=hz
    f.Q.value=q
    input.connect(f)
    return f
  }
  const exhaust=gain(crank), pulses=gain(firing)
  const saturation=ctx.createWaveShaper()
  saturation.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh((i-512)/235))
  exhaust.connect(saturation)
  pulses.connect(saturation)
  const bass=filter(saturation,'peaking',133,.85)
  bass.gain.value=3
  const body=filter(bass,'highpass',31,.72)
  const intake=filter(bed,'bandpass',500,1.6)
  const breath=gain(intake)
  // Pressure pulsation follows the firing cycle, including at the rev limit.
  const flutter=gain(breath,1)
  gain(firing,.75).connect(flutter.gain)
  flutter.connect(body)
  const release=gain(filter(bed,'bandpass',2050,1.4))
  release.connect(body)
  const outlet=filter(body,'lowpass',390,.6)
  const bus=gain(outlet)
  bus.connect(master)
  const road=gain(filter(bed,'bandpass',490,.85))
  road.connect(master)
  const walls=gain(filter(bus,'lowpass',1600,.6))
  for(const side of [-1,1]){
    const echo=ctx.createDelay(.1), pan=ctx.createStereoPanner()
    echo.delayTime.value=side<0?.027:.054
    pan.pan.value=side*.74
    walls.connect(echo).connect(pan).connect(master)
  }
  crank.start()
  firing.start()
  let session=-1, gear=0, last=-1, shift=-1, lift=-2, loaded=false, up=false
  function other(a:number,b:number){
    if(cylinders){crank.setPeriodicWave(original);cylinders=0}
    session=-1
    const t=ctx.currentTime
    crank.frequency.setTargetAtTime(a,t,.07)
    firing.frequency.setTargetAtTime(b,t,.06)
    for(const g of [road,walls,breath,release])g.gain.setTargetAtTime(0,t,.03)
    for(const g of [pulses,exhaust])g.gain.setTargetAtTime(.45,t,.04)
    outlet.frequency.setTargetAtTime(390,t,.04)
    bus.gain.setTargetAtTime(1,t,.04)
  }
  function update(d:DriveSound,t=ctx.currentTime){
    const count=profiles[d.car]??8
    if(count!==cylinders){
      crank.setPeriodicWave(cycles[count])
      cylinders=count
      bass.frequency.setTargetAtTime(count===8?112:count===6?167:198,t,.08)
    }
    const n=Number(d.gear)||0
    if(session!==d.session||t-last>.4){
      shift=lift=-2
    }else{
      if(n && gear && n!==gear && t-shift>.22){shift=t;up=n>gear}
      if(loaded&&!d.gas&&d.rpm>3100)lift=t
    }
    session=d.session;last=t;gear=n;loaded=d.gas
    // Lift-off turbulence decays faster than the chassis slows down.
    const overrun=Math.exp(-(t-lift)*4)
    const cut=up&&t-shift<.105, blip=!up&&t-shift<.135
    const speed=Math.abs(d.speed), rev=d.rpm/8000
    const limit=d.spin>.93 && Math.sin(t*55)>.27
    const load=limit||cut?0:blip?.78:d.gas?1:0
    const wobble=(Math.sin(t*13)+.5*Math.sin(t*31))*(.009+.00024*d.damage)
    const rpm=Math.max(d.rpm,load*1950)+(blip?490:0)-(limit?350:0)
    const hz=rpm/60*(1+wobble)*(.57+.43*d.rate)
    crank.frequency.setTargetAtTime(hz*.5,t,cut?.034:.066)
    firing.frequency.setTargetAtTime(hz*count*.5,t,cut?.034:.066)
    exhaust.gain.setTargetAtTime(.46+.65*load+.14*overrun,t,.024)
    pulses.gain.setTargetAtTime(.055+.028*load,t,.027)
    intake.frequency.setTargetAtTime(240+count*12+rev*950,t,.05)
    breath.gain.setTargetAtTime(.21+load*(.88+rev*1.85)+overrun*(.85+.63*Math.sin(67*t+Math.sin(37*t))),t,.025)
    release.gain.setTargetAtTime(1.6*Math.exp(-(t-lift)*9),t,.028)
    outlet.frequency.setTargetAtTime((440+rev*910+load*(700+rev*2200))*(d.interior?.44:1),t,.04)
    bus.gain.setTargetAtTime(d.off?0:(.67+.28*rev+1.42*load+(d.boost?.26:0))*(d.interior?.73:1),t,.023)
    road.gain.setTargetAtTime(d.off?0:Math.min(2.6,(speed/42)**1.55)*(d.interior?.46:1),t,.1)
    walls.gain.setTargetAtTime(d.tunnel?.29:0,t,.12)
  }
  return {update,other}
}
