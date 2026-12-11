import { useEffect, useRef } from 'react'

const COLORS = ['#A78BFA', '#6366F1', '#FBBF24', '#34D399', '#F472B6', '#E0E7FF']

export default function ParticleBurstCanvas({ active }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Cap DPR at 2 so budget Android phones stay smooth
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = window.innerWidth
    const height = window.innerHeight
    canvas.width = width * dpr
    canvas.height = height * dpr
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const isSmallScreen = width < 640
    const count = isSmallScreen ? 56 : 92
    const originX = width * 0.5
    const originY = height * 0.42

    const particles = Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4
      const speed = (isSmallScreen ? 3.5 : 4.5) + Math.random() * 6.5
      return {
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.2,
        size: 4 + Math.random() * 5,
        color: COLORS[i % COLORS.length],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.22,
        alpha: 1,
        isCircle: i % 3 === 0,
      }
    })

    let frameId = null
    let tick = 0

    const render = () => {
      tick += 1
      ctx.clearRect(0, 0, width, height)

      let alive = false
      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.16
        p.vx *= 0.988
        p.rot += p.vRot
        if (tick > 45) p.alpha -= 0.018

        if (p.alpha > 0.02 && p.y < height + 30) {
          alive = true
          ctx.save()
          ctx.globalAlpha = Math.max(0, p.alpha)
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rot)
          ctx.fillStyle = p.color
          if (p.isCircle) {
            ctx.beginPath()
            ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2)
            ctx.fill()
          } else {
            ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6)
          }
          ctx.restore()
        }
      }

      if (alive && tick < 160) {
        frameId = requestAnimationFrame(render)
      } else {
        ctx.clearRect(0, 0, width, height)
      }
    }

    frameId = requestAnimationFrame(render)
    return () => {
      if (frameId) cancelAnimationFrame(frameId)
    }
  }, [active])

  if (!active) return null

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-50"
      aria-hidden="true"
    />
  )
}
