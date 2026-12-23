export const cooldown = [9, 0.85, 6]
export const labels = ['Shield', 'Cannon', 'Mine']
export const shieldDuration = 3
export function loadout() {
  return { ready: [0, 0, 0], armour: [2, 2], shield: 0, mine: 0, wave: 0 }
}
export function deploy(c: ReturnType<typeof loadout>, slot: number, t: number) {
  if (slot < 0 || slot >= cooldown.length || !Number.isInteger(slot) || t < c.ready[slot]) return false
  c.ready[slot] = t + cooldown[slot]
  if (slot === 0) c.shield = t + shieldDuration
  if (slot === 1) c.wave = t + 0.32
  if (slot === 2) c.mine = t + 5.5
  return true
}
export function inCone(dx: number, forward: number) {
  return forward >= 0 && forward <= 120 && Math.abs(dx) < 3.5 + forward * 0.09
}
export function mineContact(dx: number, dz: number, height: number, radius = 6) {
  return Math.abs(height) < 3 && dx * dx + dz * dz <= radius * radius
}
