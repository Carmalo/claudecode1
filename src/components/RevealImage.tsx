import { useRef } from 'react'
import { gsap, useGSAP, reducedMotion } from '@/lib/motion'
import type { Img } from '@/lib/content'
import { cn } from '@/lib/utils'

type Props = { image: Img; className?: string; from?: 'bottom' | 'left' | 'right'; eager?: boolean; sizes?: string }

const clips = {
  bottom: 'inset(100% 0% 0% 0%)',
  left: 'inset(0% 100% 0% 0%)',
  right: 'inset(0% 0% 0% 100%)',
}

/** Imagem que entra com máscara (clip-path) e faz um zoom lento enquanto se percorre a página. */
export default function RevealImage({ image, className, from = 'bottom', eager, sizes = '(min-width: 1024px) 50vw, 100vw' }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    if (reducedMotion() || !wrap.current) return
    const el = wrap.current
    const img = el.querySelector('img')
    gsap.fromTo(el, { clipPath: clips[from] }, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut',
      scrollTrigger: { trigger: el, start: 'top 88%' },
    })
    gsap.fromTo(img, { scale: 1.25 }, {
      scale: 1, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
    })
  }, { scope: wrap })
  const base = image.src.replace(/-(800|1600)\.webp$/, '')
  return (
    <div ref={wrap} className={cn('relative overflow-hidden bg-line', className)}>
      <img
        src={`${base}-1600.webp`}
        srcSet={`${base}-800.webp 800w, ${base}-1600.webp 1600w`}
        sizes={sizes}
        alt={image.alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover will-change-transform"
      />
    </div>
  )
}
