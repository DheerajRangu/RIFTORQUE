// Rear slip is independent of chassis velocity. Braking from speed takes
// priority over wheelspin, including when both buttons are held.
export function rearDrive(){
  let held=0,spin=0,launch=0,lock=false
  let yawRate=0
  return {
    get spin(){return spin},
    get locked(){return lock},
    get launch(){return launch},
    reset(){held=spin=launch=yawRate=0; lock=false},
    // Rear thrust overcomes lateral grip progressively. The front contact
    // patches resist rotation, and countersteer arrests the swing faster.
    swing(dt:number,steer:number,grip:number){
      const traction=Math.max(.55,Math.min(1.4,grip))
      const slip=Math.max(0,(spin-.24)/.76)
      const target=lock ? steer*slip*Math.min(1.78,1.42/Math.sqrt(traction)) : 0
      const settling=target*yawRate<0 || Math.abs(target)<Math.abs(yawRate)
      const response=lock ? (settling ? 9 : 3.6) : launch ? 5 : 11
      yawRate+=(target-yawRate)*(1-Math.exp(-response*traction*dt))
      if(Math.abs(yawRate)<.002)yawRate=0
      return yawRate
    },
    step(dt:number,enabled:boolean,speed:number,gas:boolean,brake:boolean){
      if(!enabled){this.reset();return}
      const previous=lock
      if(!lock && !spin && !launch)yawRate=0
      lock=gas && brake && speed<(previous?3:1.65)
      if(lock){
        held+=dt
        launch=0
        if(held>.12)spin+=(1-spin)*(1-Math.exp(-4.1*dt))
      }else{
        held=0
        if(previous && gas && !brake && spin>.48)launch=spin
        launch=gas&&!brake?Math.max(0,launch-dt*1.5):0
        spin*=Math.exp(-dt*(launch?2.5:8))
        if(spin<.005)spin=0
      }
    }
  }
}
export const burnout=rearDrive()
