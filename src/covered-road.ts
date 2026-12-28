// Shared by the glass panels, ribs and fixed flight colliders.
// Peak stays below the transverse train deck at 10.325 m.
export const eave=6.64, halfSpan=11.45, halfRun=45
export function roofY(x:number){return eave+2.62*(1-(x/halfSpan)**2)}
export const roofPanels=Array.from({length:10},(_,i)=>{
  const dx=halfSpan/5,x0=(i-5)*dx,x1=x0+dx
  const y0=roofY(x0),y1=roofY(x1)
  return {x:(x0+x1)/2,y:(y0+y1)/2,length:Math.hypot(dx,y1-y0),roll:Math.atan2(y1-y0,dx)}
})
