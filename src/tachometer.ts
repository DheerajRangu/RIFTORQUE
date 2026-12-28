// The same six ratios drive the induction pitch, gear readout and tachometer.
export function drivetrain(kmh: number, reverse: boolean, flying: boolean, slip=0) {
  const gear = reverse ? 1 : Math.min(6, 1 + Math.floor(kmh / 48))
  const limit = [48, 96, 144, 192, 240, 340][gear - 1]
  const rpm = Math.min(8000, Math.round(850 + (6650 * kmh) / limit))
  if(!flying && slip>.01)return {gear:'1',rpm:Math.round(Math.max(rpm,850+6300*slip))}
  return {
    gear: flying ? 'F' : kmh === 0 ? 'N' : reverse ? 'R' : String(gear),
    rpm: flying ? 0 : rpm,
  }
}
