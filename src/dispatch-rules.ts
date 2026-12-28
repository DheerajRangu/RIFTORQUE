// Local +Z points upstream. All units travel along -Z, with the curb on +X.
export function siteFor(x: number, z: number) {
  if (Math.max(Math.abs(x), Math.abs(z)) > 110) return
  const horizontal = Math.abs(z) < Math.abs(x)
  const side = Math.sign(horizontal ? z : x) || 1
  const dir = horizontal ? side : -side
  const at = horizontal ? x : z
  // Leave the pedestrian scramble clear of parked units.
  const origin = -dir * at
  const start = origin < 12 && origin > -39 ? 13 : origin
  return {
    horizontal,
    dir,
    side,
    start,
    yaw: horizontal ? (-dir * Math.PI) / 2 : dir === 1 ? Math.PI : 0,
  }
}
export type Site = NonNullable<ReturnType<typeof siteFor>>
export function travel(t: number) {
  if (t < 0) return 96
  if (t < 4) return 96 - 16 * t
  if (t < 8) return (8 - t) ** 2 * 2
  if (t <= 24) return 0
  const u = t - 24
  return u < 4 ? -2 * u * u : -32 - 16 * (u - 4)
}
export function bypass(
  site: Site,
  h: boolean,
  d: number,
  street: number,
  along: number,
  across: number,
) {
  if (street !== 0 || site.horizontal !== h || site.dir !== d || Math.abs(across) < 6) return across
  const z = -d * along - site.start
  const u = Math.min(1, Math.max(0, (z + 32) / 26), Math.max(0, (72 - z) / 33))
  return across + (site.side * 2.5 - across) * u * u * (3 - 2 * u)
}

// The patrol unit departs 1.36 seconds after the ambulance. Slide the
// diversion downstream with it until the last bumper clears the work zone.
export function responseLane(site: Site, age: number, horizontal: boolean, dir: number,
  street: number, along: number, across: number) {
  const offset = Math.min(0, travel(age - 1.36))
  if (offset <= -52) return across
  const lane = bypass(site, horizontal, dir, street, along + dir * offset, across)
  const fade = Math.max(0, (-offset - 29) / 23)
  return lane + (across - lane) * fade * fade * (3 - 2 * fade)
}

export function deployment(t: number) {
  const u = Math.min(1, Math.max(0, Math.min(t - 9, 23 - t) / 5))
  return u * u * (3 - 2 * u)
}
