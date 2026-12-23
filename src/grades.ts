// Cross-valley sections in metres. Leave the starting straight, sky goals,
// sea-level courses and Ember's authored river banks in their original frame.
const rise = [0, 0, 0, 3.9, 0, 6.4, 5.8, 3.6, 0, 4.7, 6.7, 0, 0, 3.7, 0]
export function elevation(id: number, x: number) {
  const amp = rise[id]
  if (!amp) return 0
  const t = Math.max(0, Math.min(1, (Math.abs(x) - 45) / (x > 0 ? 285 : 350)))
  return amp * (x > 0 ? 1 : 0.78) * t * t * (3 - 2 * t)
}
export function slope(id: number, x: number) {
  return (elevation(id, x + 1) - elevation(id, x - 1)) * 0.5
}
