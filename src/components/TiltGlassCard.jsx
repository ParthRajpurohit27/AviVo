import { useRef, useState } from 'react'

// Mouse-reactive 3D glass card with moving violet specular sheen.
// Automatically skips heavy tilt on touch screens so mobile scrolling never stutters.
export default function TiltGlassCard({
  children,
  className = '',
  maxTilt = 8,
  lite = false,
  onClick,
}) {
  const cardRef = useRef(null)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })

  const canTilt =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const handleMouseMove = (e) => {
    if (!canTilt || !cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const ry = (px - 0.5) * maxTilt * 2
    const rx = (0.5 - py) * maxTilt * 2
    setTilt({ rx, ry, gx: px * 100, gy: py * 100, active: true })
  }

  const handleMouseLeave = () => {
    if (!canTilt) return
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false })
  }

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={
        canTilt
          ? {
              transform: `perspective(1000px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
              transition: tilt.active
                ? 'transform 0.08s ease-out'
                : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
            }
          : undefined
      }
      className={`relative overflow-hidden rounded-2xl ${lite ? 'obsidian-card-lite' : 'obsidian-glass'} ${className}`}
    >
      {canTilt && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(320px circle at ${tilt.gx}% ${tilt.gy}%, rgba(167, 139, 250, 0.18), transparent 65%)`,
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  )
}
