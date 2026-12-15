import { useEffect, useRef } from 'react'

// Rain splashes and traffic move on separate depth layers behind the turntable.
export default function GarageWeather() {
  const surface = useRef()
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const canvas = surface.current
    const c = canvas.getContext('2d')
    const ripples = Array.from({ length: 64 }, () => [
      Math.random(),
      0.45 + 0.55 * Math.random(),
      Math.random(),
      0.6 + Math.random(),
    ])
    let raf,
      last = 0
    function render(t) {
      raf = requestAnimationFrame(render)
      if (t - last < 45) return
      last = t
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      c.clearRect(0, 0, w, h)
      c.globalCompositeOperation = 'lighter'
      for (const [x, y, offset, speed] of ripples) {
        const phase = (t * 0.001 * speed + offset) % 1
        c.strokeStyle = 'rgba(124,190,255,' + 0.43 * (1 - phase) + ')'
        c.beginPath()
        c.ellipse(
          x * w,
          y * h,
          phase * 16 * y,
          phase * 3.7 * y,
          0,
          0,
          Math.PI * 2,
        )
        c.stroke()
      }
      // Align traffic with the vanishing point of the wet highway.
      const scale = Math.max(w / 1672, h / 941)
      const ox = (w - 1672 * scale) * (w > h ? 0.5 : 0.68)
      const oy = (h - 941 * scale) * 0.5
      for (let j = 0; j < 5; j++) {
        const u = ((t * 0.00016 + j * 0.2) % 1) ** 1.65
        const x = ox + (1090 - 1120 * u) * scale
        const y = oy + (315 + 51 * u * u + 14 * u) * scale
        const rgb = j % 2 ? '255,62,99' : '135,222,255'
        const beam = c.createLinearGradient(x, y, x + scale * 145 * u, y)
        beam.addColorStop(0, 'rgba(' + rgb + ',.95)')
        beam.addColorStop(1, 'rgba(' + rgb + ',0)')
        c.fillStyle = beam
        c.fillRect(x, y, scale * 145 * u, scale * (1 + u * 2))
        const glow = c.createRadialGradient(x, y, 0, x, y, scale * (7 + u * 39))
        glow.addColorStop(0, 'rgba(' + rgb + ',.86)')
        glow.addColorStop(1, 'rgba(' + rgb + ',0)')
        c.fillStyle = glow
        c.fillRect(x - 56 * scale, y - 56 * scale, 112 * scale, 112 * scale)
      }
    }
    raf = requestAnimationFrame(render)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={surface} className="splashes" aria-hidden="true" />
}
