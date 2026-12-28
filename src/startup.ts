// Keep progress tied to completed stages, including the initial draw.
export function stage(done: number, label: string) {
  const bar = document.querySelector<HTMLProgressElement>('#load progress')
  const text = document.getElementById('loadingText')
  if (!bar || !text) return
  bar.value = done
  text.textContent = label + ' · ' + done + '/' + bar.max
}

// A microtask alone doesn't give the browser a chance to paint the overlay.
export function yieldStartup() {
  return new Promise<void>((resolve) => setTimeout(resolve, 0))
}
