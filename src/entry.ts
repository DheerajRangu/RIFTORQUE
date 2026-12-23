import './style.css'
import './storm.css'
window.addEventListener('hashchange', () => location.reload())
if (location.hash !== '#storm') {
  document.getElementById('coast')!.onclick = () => (location.hash = 'storm')
  import('./main')
} else {
  document.getElementById('hud')!.remove()
  document.getElementById('menu')!.remove()
  document.getElementById('load')!.innerHTML = 'STORMLINE<small>CALDERA COAST</small>'
  import('./storm').catch((e) => {
    console.error(e)
    document.getElementById('load')!.innerHTML =
      'STORMLINE<small>Unable to start. Check WebGL2 and reload.</small>'
  })
}
