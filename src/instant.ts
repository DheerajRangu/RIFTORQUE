import { mobile } from './mobile'
import './instant.css'

// Capture only the rendered world. Menus, overlays and audio never enter
// the ring. No world rewind, second physics run, storage or network access.
type Frame = { time: number; image: Blob; speed: number }
const duration = 6000
const interval = 1000 / (mobile ? 15 : 24)
const limit = (mobile ? 6 : 14) * 1024 * 1024
const get = (id: string) => document.getElementById(id)!
export function instantReplay(source: HTMLCanvasElement, resume: () => void) {
  const dialog = get('instant') as HTMLDialogElement
  const seek = get('instantSeek') as HTMLInputElement
  const screen = get('instantScreen') as HTMLCanvasElement
  const buffer = document.createElement('canvas')
  const ctx = buffer.getContext('2d',{alpha:false})
  const display = screen.getContext('2d',{alpha:false})
  const toggle = get('instantSetting'), launch = get('instantOpen')
  const frames: Frame[] = []
  let enabled = true, pending = false, generation = 0, bytes = 0
  let time = 0, due = 0, run = -1
  let playing = false, half = false, cursor = 0, last = 0, raf = 0
  let decoded = -1, decoding = false, requested = -1, session = 0
  try { enabled = localStorage.getItem('rift.instant') !== 'off' } catch {}
  function reset() {
    frames.length = 0
    bytes = time = due = 0
    generation++
    launch.hidden = true
  }
  function settings() {
    toggle.textContent = 'Instant replay / ' + (enabled ? 'On' : 'Off')
    toggle.setAttribute('aria-pressed', String(enabled))
  }
  settings()
  toggle.onclick = () => {
    enabled = !enabled
    reset()
    settings()
    try { localStorage.setItem('rift.instant',enabled ? 'on' : 'off') } catch {}
  }
  function capture(dt:number, speed:number, id:number, allowed:boolean) {
    const sessionId = allowed ? id : -1
    if (run !== sessionId) {
      reset()
      run = sessionId
    }
    if (!allowed || !enabled || !ctx || !display || dialog.open) return
    time += Math.max(0,dt)
    if (pending || time < due-1 || !source.width || !source.height) return
    due = time - due >= interval ? time + interval : due + interval
    const scale = Math.min(1,(mobile ? 640 : 960)/Math.max(source.width,source.height))
    const w = Math.max(1,Math.round(source.width*scale)), h = Math.max(1,Math.round(source.height*scale))
    if (buffer.width !== w || buffer.height !== h) {
      buffer.width = w
      buffer.height = h
    }
    const stamp = time, ticket = generation
    // One outstanding encode at most. Drop a sample under load instead
    // of queueing work that could stall the next steering update.
    pending = true
    try {
      ctx.drawImage(source,0,0,w,h)
      buffer.toBlob(image => {
        pending = false
        if (!image || ticket !== generation || dialog.open) return
        frames.push({time:stamp,image,speed})
        bytes += image.size
        while (frames.length && (stamp-frames[0].time > duration || bytes > limit))
          bytes -= frames.shift()!.image.size
        launch.hidden = frames.length < 2 || stamp-frames[0].time < 400
      },'image/jpeg',mobile ? .74 : .81)
    } catch {
      pending = false
      enabled = false
      reset()
      settings()
    }
  }
  // Coalesce slider moves. Decode one frame at a time and discard late
  // completions if the dialog closed while the bitmap was being decoded.
  async function paint() {
    if (decoding || requested === decoded || !dialog.open) return
    const token = session
    decoding = true
    try {
      while (token === session && requested !== decoded) {
        const index = requested, frame = frames[index]
        const bitmap = await createImageBitmap(frame.image)
        if (token !== session) { bitmap.close(); break }
        if (screen.width !== bitmap.width || screen.height !== bitmap.height) {
          screen.width = bitmap.width
          screen.height = bitmap.height
        }
        display!.drawImage(bitmap,0,0)
        bitmap.close()
        decoded = index
        get('instantSpeed').textContent = Math.round(Math.abs(frame.speed)*3.6)+' KM/H'
      }
    } catch {
      if (token === session) { setPlay(false); get('instantSpeed').textContent = 'Playback unavailable' }
    } finally {
      decoding = false
      if (token !== session && dialog.open) void paint()
    }
  }
  function show(t:number) {
    cursor = Math.min(Number(seek.max),Math.max(0,t))
    seek.value = String(cursor)
    let i = frames.length-1
    while (i>0 && frames[i].time-frames[0].time>cursor) i--
    requested=i
    get('instantTime').textContent = (cursor/1000).toFixed(1)+' / '+(Number(seek.max)/1000).toFixed(1)+' s'
    void paint()
  }
  function step(now:number) {
    if (!playing || !dialog.open) return
    if (document.hidden) { setPlay(false); return }
    show(cursor + Math.max(0,Math.min(100,now-last))*(half ? .5 : 1))
    last=now
    if (cursor >= Number(seek.max)) setPlay(false)
    else raf=requestAnimationFrame(step)
  }
  function setPlay(on:boolean) {
    cancelAnimationFrame(raf)
    playing=on
    if (on) {
      if (cursor >= Number(seek.max)) show(0)
      last=performance.now()
      raf=requestAnimationFrame(step)
    }
    get('instantPlay').textContent = on ? 'Pause' : cursor>=Number(seek.max) ? 'Replay' : 'Play'
  }
  function open() {
    if (launch.hidden || frames.length<2 || dialog.open) return
    generation++
    session++
    decoded=-1
    screen.width=1
    seek.max=String(frames[frames.length-1].time-frames[0].time)
    dialog.showModal()
    show(0)
    setPlay(true)
  }
  launch.onclick=open
  seek.oninput=()=>{ show(Number(seek.value)); setPlay(false) }
  get('instantPlay').onclick=()=>setPlay(!playing)
  get('instantHalf').onclick=()=>{
    half=!half
    get('instantHalf').setAttribute('aria-pressed',String(half))
  }
  get('instantBack').onclick=()=>dialog.close()
  get('instantReturn').onclick=()=>{ dialog.close(); resume() }
  dialog.onclose=()=>{
    if (!dialog.open) { session++; setPlay(false) }
  }
  document.addEventListener('visibilitychange',()=>{
    if (dialog.open && document.hidden) setPlay(false)
  })
  dialog.onkeydown=e=>{
    e.stopPropagation()
    if(e.code==='Space' && e.target===seek){
      e.preventDefault()
      if(!e.repeat)setPlay(!playing)
    }
  }
  return {capture,open,dialog,launch}
}
