import { garage, earn } from './garage'

declare global {
  interface Window {
    NeonRewards?: {
      watch(id: number): void
      cancel(id: number): void
      privacy(): void
      privacyRequired(): boolean
      testing(): boolean
    }
    neonReward?: (id: number, status: 'earned' | 'closed' | 'unavailable') => void
    neonPrivacy?: (success: boolean) => void
  }
}

// The base award is already banked. Keep the largest pending bonus until claimed.
export function rewards(update: () => void) {
  const bridge = window.NeonRewards
  if (!bridge) return () => {}
  const panel = document.getElementById('sponsor')!
  const watch = document.getElementById('watchReward') as HTMLButtonElement
  const privacy = document.getElementById('privacy') as HTMLButtonElement
  const status = document.getElementById('adStatus')!
  let sequence = 0,
    request = 0,
    amount = 0
  function refresh() {
    privacy.hidden = !bridge!.privacyRequired()
    panel.hidden = !garage.bonus && !status.textContent
    watch.hidden = !garage.bonus
    watch.disabled = privacy.disabled = !!request
    watch.textContent =
      (bridge!.testing() ? 'Watch test ad' : 'Watch ad') + '  ·  +' + garage.bonus + ' CR'
  }
  document.getElementById('menu')!.addEventListener('close', () => {
    if (request) bridge.cancel(request)
  })
  privacy.onclick = () => bridge.privacy()
  window.neonPrivacy = (ok) => {
    status.textContent = ok
      ? 'Privacy settings updated'
      : 'Privacy settings unavailable. Try again later.'
    refresh()
  }
  watch.onclick = () => {
    if (request || !garage.bonus) return
    amount = garage.bonus
    request = ++sequence
    if (!document.getElementById('menu')!.matches('[open]')) {
      request = 0
      return
    }
    status.textContent = 'Loading ad…'
    refresh()
    bridge.watch(request)
  }
  window.neonReward = (id, result) => {
    if (!request || id !== request) return
    if (result === 'earned') {
      if (!amount) return
      if (garage.bonus === amount) garage.bonus = 0
      earn(amount)
      status.textContent = '+' + amount + ' CR added to your garage'
      amount = 0
      update()
    } else {
      if (amount)
        status.textContent =
          result === 'closed'
            ? 'Skipped. Your base credits are safe.'
            : 'No ad available. Try again later.'
      request = 0
    }
    refresh()
  }
  return () => {
    if (!request)
      status.textContent = garage.bonus
        ? 'Optional · Watch one ad for the bonus. Keep your base credits either way.'
        : ''
    refresh()
  }
}
