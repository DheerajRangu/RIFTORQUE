// Shared simulation clock keeps the doors, shoppers and companions in sync.
export function martPhase(seconds: number, second = false) {
  return (((seconds + (second ? 24 : 0)) % 48) + 48) % 48
}
export function visitorNearDoor(seconds: number) {
  const t = martPhase(seconds) % 24
  return t >= 7.5 && t < 23.5
}
export function visit(t: number) {
  const depth = Math.max(0, Math.min(1, (t - 8) / 3, (22 - t) / 3))
  const z =
    t < 8
      ? 27 + 1.525 * t
      : t < 22
        ? 39.2
        : t < 35
          ? 39.2 + (t - 22) * 0.91
          : 51.03 - (t - 35) * (24.03 / 13)
  return {
    x: -13.1 - 4.25 * depth,
    z,
    waiting: t >= 11 && t < 19,
    yaw:
      t < 8
        ? 0
        : t < 11
          ? -Math.PI / 2
          : t < 19
            ? -0.36
            : t < 22
              ? Math.PI / 2
              : t < 35
                ? 0
                : Math.PI,
    bag: t >= 17 && t < 46,
    indoors: depth > 0.56,
  }
}
export function companions(seconds: number, outer: boolean) {
  const t = seconds % 42
  const waiting = t < 7 || (t >= 21 && t < 28)
  const z = t < 7 ? 26 : t < 21 ? 26 + (t - 7) * 1.38 : t < 28 ? 45.32 : 45.32 - (t - 28) * 1.38
  const beat = seconds % 4
  const speaking = waiting && beat < 2 !== outer
  return {
    x: outer ? 14.55 : 13.35,
    z,
    waiting,
    speaking,
    yaw: waiting ? ((outer ? -1 : 1) * Math.PI) / 2 : t < 21 ? 0 : Math.PI,
    gesture: speaking ? 0.5 + 0.5 * Math.sin(beat * 2 * Math.PI) : 0,
  }
}
export function witness(age: number, distance: number, id: number) {
  const t = age - 0.12 - (id % 5) * 0.058 - distance * 0.009
  if (t < 0 || t > 3.2 || distance > 27) return 0
  return distance < 14 && t > 0.35 && t < 1.52 ? 2 : 1
}

// Once a walker breaks into a run, finish on the same marked route. Wait
// on the destination kerb until the normal signal clock catches up.
export function clearCrossing(previous: number, scheduled: number, urgent: boolean,
  dt: number, metres: number, id: number) {
  if (scheduled <= 0 || scheduled >= 1) return scheduled
  if (!urgent && previous <= scheduled) return scheduled
  return Math.min(1, Math.max(scheduled, previous + dt * (3.7 + .17 * (id % 6)) / metres))
}
