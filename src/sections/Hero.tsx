import { useRef } from 'react'
import { gsap, useGSAP, reducedMotion, finePointer } from '@/lib/motion'
import { hero } from '@/lib/content'
import SplitHeading from '@/components/SplitHeading'
import MagneticButton from '@/components/MagneticButton'

/**
 * Hero em camadas: fundo (foto), "edifício"/título e elementos da frente.
 * Cada camada move-se a uma velocidade diferente com o scroll e com o rato.
 * TODO: substituir a foto de fundo por uma fotografia real do edifício do colégio.
 */
export default function Hero() {
  const root = useRef<HTMLElement>(null)
  useGSAP(() => {
    if (reducedMotion()) return
    const q = gsap.utils.selector(root)
    const st = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true }
    gsap.to(q('[data-layer="bg"]'), { yPercent: 18, scale: 1.08, ease: 'none', scrollTrigger: st })
    gsap.to(q('[data-layer="mid"]'), { yPercent: -25, opacity: 0, ease: 'none', scrollTrigger: st })
    q('[data-layer="fg"]').forEach((el, i) => gsap.to(el, { yPercent: -60 - i * 40, ease: 'none', scrollTrigger: st }))
    gsap.from(q('[data-layer="fg"]'), { y: 120, opacity: 0, duration: 1.6, ease: 'expo.out', stagger: 0.15, delay: 0.5 })
    gsap.from(q('[data-fade]'), { y: 20, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.1, delay: 0.9 })

    if (!finePointer()) return
    const layers = q('[data-depth]').map((el) => ({
      d: Number(el.getAttribute('data-depth')),
      x: gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 1.2, ease: 'power3' }),
    }))
    const move = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5
      const ny = e.clientY / window.innerHeight - 0.5
      layers.forEach((l) => { l.x(nx * l.d); l.y(ny * l.d) })
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, { scope: root })

  return (
    <section id="inicio" ref={root} className="sticky top-0 h-[100svh] min-h-[560px] overflow-hidden bg-ink text-paper">
      {/* Camada 1: fundo */}
      <div data-depth="-14" className="absolute -inset-8">
        <img data-layer="bg" src={hero.fundo.src} alt={hero.fundo.alt} fetchPriority="high" className="h-full w-full object-cover opacity-55" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/50 via-ink/10 to-ink/80" />
      </div>

      {/* Camada 2: título */}
      <div data-layer="mid" className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-5 pb-16 md:px-10 md:pb-24">
        <div data-depth="8">
          <p data-fade className="eyebrow !text-paper/70">{hero.sobretitulo}</p>
          <SplitHeading as="h1" immediate delay={0.25} className="mt-5 max-w-4xl text-[2.9rem] leading-[0.98] md:text-[6.5rem]">{hero.titulo}</SplitHeading>
          <div className="mt-8 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <p data-fade className="max-w-md text-base text-paper/75 md:text-lg">{hero.texto}</p>
            <div data-fade className="flex flex-wrap gap-3">
              <MagneticButton to="/niveis" variant="light">Níveis de ensino</MagneticButton>
              <MagneticButton to="/contactos" variant="outline" className="border-paper/40 text-paper hover:border-paper">Contactos</MagneticButton>
            </div>
          </div>
        </div>
      </div>

      {/* Camada 3: elementos da frente */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20 hidden md:block">
        <div data-depth="36" className="absolute right-[8%] top-[14%] w-[17vw] max-w-[260px]">
          <img data-layer="fg" src={hero.camadas[0].src} alt="" className="aspect-[3/4] w-full rounded-sm object-cover shadow-2xl" />
        </div>
        <div data-depth="60" className="absolute right-[24%] top-[36%] w-[11vw] max-w-[170px]">
          <img data-layer="fg" src={hero.camadas[1].src} alt="" className="aspect-square w-full rounded-sm object-cover shadow-2xl" />
        </div>
      </div>
    </section>
  )
}
