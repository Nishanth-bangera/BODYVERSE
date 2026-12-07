import { useEffect, useRef, useState } from 'react'

interface AnimatedNumberProps {
  value: number
  durationMs?: number
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export function AnimatedNumber({ value, durationMs = 260 }: AnimatedNumberProps) {
  const safeTarget = Number.isFinite(value) ? Math.round(value) : 0
  const [displayed, setDisplayed] = useState(safeTarget)
  const currentRef = useRef(safeTarget)

  useEffect(() => {
    const start = currentRef.current
    if (start === safeTarget) return

    if (prefersReducedMotion()) {
      currentRef.current = safeTarget
      setDisplayed(safeTarget)
      return
    }

    let frameId = 0
    const startTime = performance.now()

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs)
      const eased = 1 - Math.pow(1 - progress, 3)
      const next = Math.round(start + (safeTarget - start) * eased)
      currentRef.current = next
      setDisplayed(next)

      if (progress < 1) {
        frameId = requestAnimationFrame(tick)
      } else {
        currentRef.current = safeTarget
        setDisplayed(safeTarget)
      }
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [safeTarget, durationMs])

  return <>{Number.isFinite(value) ? displayed : '—'}</>
}
