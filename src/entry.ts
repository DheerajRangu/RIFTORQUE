import { yieldStartup } from './startup'
import './style.css'
import './storm.css'
import { startupError } from './lifecycle'
window.addEventListener('hashchange', () => location.reload())
if (location.hash !== '#storm') {
  document.getElementById('coast')!.onclick = () => (location.hash = 'storm')
  // Give the browser a paint opportunity between renderer and gameplay setup.
  import('./scene')
    .then(yieldStartup)
    .then(() => import('./main'))
    .catch(startupError)
} else {
  document.getElementById('hud')!.remove()
  document.getElementById('menu')!.remove()
  document.getElementById('load')!.innerHTML = 'STORMLINE<small>CALDERA COAST</small>'
  import('./storm').catch(startupError)
}
