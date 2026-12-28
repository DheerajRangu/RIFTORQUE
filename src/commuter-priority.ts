// Retain the nearest candidates per model until the next simulation tick.
// Fixed storage avoids sorting or allocating the whole crowd every frame.
export function priority(slots: number) {
  const visible = new Int16Array(slots).fill(-1)
  const next = visible.slice()
  const score = new Float32Array(slots)
  function advance() {
    visible.set(next)
    next.fill(-1)
    score.fill(Infinity)
  }
  advance()
  return {
    advance,
    consider(id: number, distanceSquared: number) {
      const selected = visible.includes(id)
      // Require a meaningful distance improvement before swapping bodies.
      const rank = distanceSquared * (selected ? .81 : 1)
      let i = slots
      while (i > 0 && rank < score[i-1]) i--
      if (i < slots) {
        next.copyWithin(i+1, i, slots-1)
        score.copyWithin(i+1, i, slots-1)
        score[i] = rank
        next[i] = id
      }
      return selected
    },
  }
}
