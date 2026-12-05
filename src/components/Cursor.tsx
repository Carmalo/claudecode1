import { useEffect, useRef } from 'react'
import { gsap, finePointer, reducedMotion } from '@/lib/motion'

/** Cursor personalizado, apenas em computadores com rato. */
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!finePointer() || reducedMotion() || !dot.current || !ring.current) return
    document.documentElement.classList.add('has-cursor')
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.12 })
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.12 })
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.45, ease: 'power3' })
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.45, ease: 'power3' })
    let shown = false
    const move = (e: PointerEvent) => {
      if (!shown) { shown = true; gsap.set([dot.current, ring.current], { x: e.clientX, y: e.clientY }); gsap.to([dot.current, ring.current], { opacity: 1, duration: 0.3 }) }
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY) }
    const over = (e: PointerEvent) => {
      const hit = (e.target as HTMLElement).closest('a, button, [data-cursor]')
      gsap.to(ring.current, { scale: hit ? 1.8 : 1, duration: 0.35, ease: 'power3' })
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerover', over)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', over)
      document.documentElement.classList.remove('has-cursor')
    }
  }, [])
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100] hidden md:block">
      <div ref={dot} className="absolute -ml-1 -mt-1 h-2 w-2 rounded-full bg-accent opacity-0 mix-blend-multiply" />
      <div ref={ring} className="absolute -ml-5 -mt-5 h-10 w-10 rounded-full border border-ink/40 opacity-0" />
    </div>
  )
}
