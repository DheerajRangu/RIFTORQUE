// Count completed game renders. Pauses, loading screens and the first frame
// after resuming are outside a sample. This measures submission, not GPU time.
export function frameRate() {
  const live = document.getElementById('performance')
  let sample = 0,
    count = 0
  let start = 0,
    frames = 0
  const output = document.getElementById('frameRate')!
  return (now: number) => {
    if (!now) {
      sample = count = start = frames = 0
      if (live) live.textContent = ''
      return
    }
    if (!sample) sample = now
    else if (++count && now - sample >= 1000) {
      if (live) live.textContent = Math.round((count * 1000) / (now - sample)) + ' FPS'
      sample = now
      count = 0
    }
    if (!start) {
      start = now
      return
    }
    frames++
    if (now - start < 5000) return
    output.textContent =
      ((frames * 1000) / (now - start)).toFixed(1) +
      ' FPS · ' +
      frames +
      ' frames / ' +
      ((now - start) / 1000).toFixed(1) +
      ' s'
    start = now
    frames = 0
  }
}
