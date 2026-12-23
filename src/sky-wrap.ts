// The source photos cover part of a turn. Use exactly one two-unit mirrored
// period per revolution. A periodic correction preserves the forward framing.
export const skyWrap = `
const float INV_HALF_TURN = 0.3183098861837907;
float skyPhase(vec3 d,float offset,float scale){
  float angle=atan(d.x,-d.z);
  return mod(offset+angle*INV_HALF_TURN+(scale-INV_HALF_TURN)*sin(angle),2.);
}
float skyStrip(float phase){
  return 1.-abs(phase-1.);
}
// On the return arc blend the two outer cloud banks, skipping the bright
// center of the photo. Both UVs meet at 0 across the 2 -> 0 boundary.
vec3 singleLightSky(sampler2D tex,float phase,float height){
  float back=max(0.,phase-1.);
  float east=(min(phase,1.)-.36*back)*(1.-smoothstep(1.32,1.98,phase));
  // Finish the transition over open water, before the ridge enters the view.
  float west=min(.56,.70*skyStrip(phase));
  return mix(texture2D(tex,vec2(east,height)).rgb,
             texture2D(tex,vec2(west,height)).rgb,smoothstep(1.14,1.30,phase));
}`
