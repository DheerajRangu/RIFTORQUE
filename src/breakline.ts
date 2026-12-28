// Free-roam only. Credits remain at risk until pursuit.finish banks the escape.
export class EscapeChain {
  count=0
  bonus=0
  left=0
  label=''
  notice=0
  private cooldown=new Map<string,number>()
  private clock=0
  step(dt:number){
    this.clock+=dt
    this.left=Math.max(0,this.left-dt)
    this.notice=Math.max(0,this.notice-dt)
    if(!this.left)this.count=0
  }
  award(label:string,speed:number){
    if(speed<24 || (this.cooldown.get(label)??0)>this.clock)return
    this.cooldown.set(label,this.clock+3)
    this.count=Math.min(5,this.count+1)
    this.bonus+=this.count*25
    this.left=9
    this.label=label
    this.notice=1.65
  }
  reset(){
    this.cooldown.clear()
    this.count=this.bonus=this.left=this.notice=this.clock=0
    this.label=''
  }
}

export const chain=new EscapeChain()
export const block={active:false,ns:true,sign:1,side:1,axis:0,road:0,lead:-1,tail:-1}

// Oriented footprint test, then closing speed along the least-penetrated
// axis. Parallel cars moving together must never trigger a pileup.
export function crashSpeed(dx:number,dz:number,a:number,b:number,vx:number,vz:number){
  if(dx*dx+dz*dz>27)return 0
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b)
  const parallel=Math.abs(ca*cb+sa*sb),cross=Math.abs(ca*sb-sa*cb)
  const width=.99*(1+parallel)+2.26*cross
  const length=2.26*(1+parallel)+.99*cross
  let depth=Infinity,closing=0
  for(let axis=0;axis<4;axis++){
    const c=axis<2?ca:cb,s=axis<2?sa:sb
    const x=axis%2?s:c,z=axis%2?c:-s
    const d=x*dx+z*dz
    const overlap=(axis%2?length:width)-Math.abs(d)
    if(overlap<0)return 0
    if(overlap<depth){
      depth=overlap
      closing=-Math.sign(d)*(vx*x+vz*z)
    }
  }
  return Math.max(0,closing)
}
