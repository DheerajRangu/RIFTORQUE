// Count completed game renders. Pauses, loading screens and the first frame
// after resuming are outside a sample. This measures submission, not GPU time.
export function frameRate() {
  let start = 0,
    frames = 0
  const output = document.getElementById('frameRate')!
  return (now: number) => {
    if (!now) {
      start = frames = 0
      return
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
