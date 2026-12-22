import { useLayoutEffect, useRef } from 'react'
import { useAuth } from '../../lib/auth/useAuth'
import { formatRounded } from '../../lib/format'
import { prefersReducedMotion } from '../../lib/motion'

const DURATION = 700

// Lo último que se mostró de cada cifra. Al volver a una pantalla no se cuenta otra
// vez desde cero: solo se mueve si el dinero cambió.
const lastShown = new Map<string, number>()

interface CountUpProps {
  id: string
  value: number
  currency: string
}

// Una cifra importante que corre hasta su valor.
export function CountUp({ id, value, currency }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const { user } = useAuth()
  const key = `${user?.id}:${id}:${currency}`

  useLayoutEffect(() => {
    const show = (amount: number) => {
      lastShown.set(key, amount)
      ref.current!.textContent = formatRounded(amount, currency)
    }
    const from = lastShown.get(key) ?? 0
    if (from === value || prefersReducedMotion()) {
      show(value)
      return
    }

    const start = performance.now()
    let frame = 0
    function step(now: number) {
      const progress = Math.min(Math.max((now - start) / DURATION, 0), 1)
      show(progress === 1 ? value : from + (value - from) * (1 - (1 - progress) ** 4))
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    show(from)
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [key, value, currency])

  return <span ref={ref}>{formatRounded(value, currency)}</span>
}
