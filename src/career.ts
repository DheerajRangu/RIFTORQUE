// Existing save slots retain their order. New challenges are appended.
export const challenges = [
  {
    name: 'Midnight Run',
    type: 'Street race',
    description: 'Beat the violet coupe through five city gates. Brake before the corners.',
    silver: 56,
    gold: 46,
  },
  {
    name: 'Speed Trap',
    type: 'Speed challenge',
    description: 'Cross the camera at 240 km/h or faster. Use nitro as the road opens up.',
    silver: 265,
    gold: 290,
  },
  {
    name: 'Hot Pursuit',
    type: 'Police chase',
    description: 'Avoid arrest for 45 seconds. Another cruiser joins every 15 seconds.',
    silver: 45,
    gold: 45,
  },
  {
    name: 'Skyline Relay',
    type: 'Air trial',
    description: 'Fly through six rings in 60 seconds. Climb from 42 to 66 m, then descend to 42 m.',
    silver: 42,
    gold: 29,
  },
  {
    name: 'Beacon Run',
    type: 'Bay sprint',
    description: 'Thread the ten coastal gates in 95 seconds. Release steering for lane assist.',
    silver: 74,
    gold: 56,
  },
  {
    name: 'Air Mail',
    type: 'Air delivery',
    description:
      'Collect a parcel and fly through the rings. Descend to 95 m then climb to 128 m. Landing is automatic.',
    silver: 79,
    gold: 58,
  },
  {
    name: 'Last Express',
    type: 'Station transfer',
    description: 'Collect a stranded passenger in Kasumi and reach the SkyRail entrance before the next express departs.',
    silver: 58,
    gold: 45,
  },
  {
    name: 'Impact Lab',
    type: 'Crash test',
    description:
      'Break all three glass gates and hit the test tower at 190 km/h or faster. Hold boost for a gold run.',
    silver: 230,
    gold: 265,
  },
  {
    name: 'Skybreak',
    type: 'Road + air',
    description:
      'Launch at 150 km/h, climb to 66 m and drop back to 42 m. Cross the last ring at 210 km/h.',
    silver: 36,
    gold: 26,
  },
]
export const tour = [7, 6, 1, 4, 0, 2, 3, 5, 8]
export const faster = (id: number) => id === 1 || id === 7
export function rating(id: number, score: number) {
  if (!score) return 0
  const { gold, silver } = challenges[id]
  if (faster(id)) return score >= gold ? 3 : score >= silver ? 2 : 1
  return score <= gold ? 3 : score <= silver ? 2 : 1
}
export const recordLabel = (id: number, s: number) =>
  s ? (faster(id) ? Math.round(s) + ' km/h' : s.toFixed(2) + ' s') : 'No record'
export const medal = ['', 'Bronze', 'Silver', 'Gold']
export function progress(records: number[]) {
  const wins = records.filter(Boolean).length
  const stars = records.reduce((n, s, i) => n + rating(i, s), 0)
  return {
    wins,
    stars,
    rank:
      wins === 9
        ? 'City champion'
        : stars >= 16
          ? 'Ace'
          : stars >= 8
            ? 'Professional'
            : stars >= 3
              ? 'Challenger'
              : 'Rookie',
  }
}
