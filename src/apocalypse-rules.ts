export const shelter = 652 + 820
export const attacks = [-230, 55, 385, 680, 985, 1270]
export function convoyState() {
  return { distance: -450, health: 100, attack: 0, lock: 0, saves: 0, shock: 0, cover: 0 }
}
export const convoy = convoyState()
export const pace = (d: number) => (d >= shelter ? 0 : d < 635 ? 31 : 24)
export function targetSpeed(gap: number) {
  return Math.max(0, Math.min(55, pace(convoy.distance) + (gap - 12) * 0.85))
}
export function moveConvoy(dt: number, gap: number) {
  const c = convoy
  c.distance = Math.min(shelter, c.distance + dt * pace(c.distance))
  c.cover = Math.max(0, c.cover - dt)
  if (gap > 105) c.health = Math.max(0, c.health - 3 * dt)
  if (c.distance >= attacks[c.attack] && !c.lock) c.lock = 4
  if (c.lock) {
    c.lock = Math.max(0, c.lock - dt)
    if (!c.lock) {
      c.attack++
      c.health = Math.max(0, c.health - 24)
      return true
    }
  }
  return false
}
export function interceptDrone(distance: number) {
  if (!convoy.lock || distance > 39) return false
  convoy.saves++
  convoy.attack++
  convoy.lock = 0
  convoy.cover = 1.4
  return true
}
export const escortPay = (health: number, saves: number) => 3200 + Math.ceil(health) * 30 + saves * 450
