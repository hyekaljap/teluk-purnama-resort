import { useEffect, useRef } from 'react'
import { createBay } from './scene.js'

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Sea({ phase, view, label }) {
  const ref = useRef()
  const st = useRef({ phase }).current
  st.to = phase; st.view = view

  useEffect(() => {
    const el = ref.current
    let draw, raf = 0, last = 0, seen = true, t = 20, quality = 1, slow = 0, gone = false
    const frame = (now) => {
      raf = 0
      if (!draw) return
      const dt = Math.min((now - (last || now)) / 1000, 0.05); last = now
      const calm = still(), k = calm ? 1 : 1 - Math.exp(-dt * 3.2)
      if (!calm) t += dt
      // On slower devices, draw fewer pixels until it moves smoothly.
      slow = !calm && dt > 0.045 ? slow + 1 : Math.max(0, slow - 1)
      if (slow > 20 && quality > 0.45) { quality *= 0.8; slow = 0 }
      let d = st.to - st.phase; d -= Math.round(d); st.phase = (st.phase + d * k + 1) % 1
      const ratio = Math.min(devicePixelRatio || 1, 1.5) * quality
      const w = Math.round(el.clientWidth * ratio), h = Math.round(el.clientHeight * ratio)
      if (w && h) draw({ w, h, t, dt, calm, phase: st.phase, view: st.view })
      if (seen && !calm) wake()
    }
    const wake = () => { if (!raf && !gone) raf = requestAnimationFrame(frame) }
    st.wake = wake
    createBay(el).then((d) => { draw = d; el.classList.add('ready'); wake() }).catch(() => {}) // without WebGL the plain colours behind it stay
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; if (seen) wake() }); io.observe(el)
    const ro = new ResizeObserver(wake); ro.observe(el)
    return () => { gone = true; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect() }
  }, [])
  useEffect(() => { st.wake?.() }, [phase, view])

  return <canvas ref={ref} className="sea" role="img" aria-label={label} />
}
