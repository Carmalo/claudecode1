import { useRef } from 'react'
import { gsap, useGSAP, reducedMotion } from '@/lib/motion'

/** Contador animado. Mostra o valor final sem animação se o utilizador preferir menos movimento. */
export default function Counter({ value, plain }: { value: number; plain?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const fmt = (n: number) => (plain ? String(Math.round(n)) : Math.round(n).toLocaleString('pt-PT'))
  useGSAP(() => {
    if (!ref.current || reducedMotion()) return
    const start = plain ? Math.max(0, value - 60) : 0
    const obj = { n: start }
    ref.current.textContent = fmt(start)
    gsap.to(obj, {
      n: value, duration: 2.2, ease: 'power3.out',
      scrollTrigger: { trigger: ref.current, start: 'top 90%' },
      onUpdate: () => { if (ref.current) ref.current.textContent = fmt(obj.n) },
    })
  }, { dependencies: [value] })
  return <span ref={ref} className="tabular-nums">{fmt(value)}</span>
}
