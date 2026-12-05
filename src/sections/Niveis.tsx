import { useRef } from 'react'
import { gsap, useGSAP, reducedMotion } from '@/lib/motion'
import { niveis } from '@/lib/content'
import SplitHeading from '@/components/SplitHeading'

/**
 * Cartões empilhados: cada nível fica fixo (sticky) e o seguinte desliza por cima.
 * O cartão de baixo encolhe e escurece à medida que é tapado.
 */
export default function Niveis({ showTitle = true }: { showTitle?: boolean }) {
  const root = useRef<HTMLElement>(null)
  useGSAP(() => {
    if (reducedMotion()) return
    const cards = gsap.utils.toArray<HTMLElement>('[data-card]', root.current)
    cards.forEach((card, i) => {
      const next = cards[i + 1]
      if (!next) return
      gsap.to(card.querySelector('[data-inner]'), {
        scale: 0.94, filter: 'brightness(0.75)', ease: 'none',
        scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 12%', scrub: true },
      })
    })
    gsap.utils.toArray<HTMLElement>('[data-card] img', root.current).forEach((img) => {
      gsap.fromTo(img, { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } })
    })
  }, { scope: root })

  return (
    <section id="niveis" ref={root} className="relative bg-paper py-24 md:py-36">
      {showTitle && (
        <div className="mx-auto mb-14 max-w-[1440px] px-5 md:mb-20 md:px-10">
          <p className="eyebrow">Níveis de ensino</p>
          <SplitHeading className="mt-6 max-w-3xl text-4xl leading-[1.05] md:text-6xl">Um percurso completo, do primeiro dia ao secundário</SplitHeading>
        </div>
      )}
      <ol className="mx-auto max-w-[1440px] px-3 md:px-10">
        {niveis.map((n, i) => (
          <li key={n.nome} data-card className="sticky mb-6 md:mb-10" style={{ top: `calc(10vh + ${i * 18}px)`, zIndex: i + 1 }}>
            <div data-inner className="relative grid h-[78svh] origin-top overflow-hidden rounded-[6px] bg-ink text-paper md:grid-cols-2">
              <div className="relative order-2 flex flex-col justify-between p-7 md:order-1 md:p-14">
                <span className="font-display text-xl text-paper/50">0{i + 1}</span>
                <div>
                  <h3 className="font-display text-4xl leading-none md:text-7xl">{n.nome}</h3>
                  <p className="mt-6 max-w-sm text-paper/70 md:text-lg">{n.texto}</p>
                </div>
              </div>
              <div className="relative order-1 overflow-hidden md:order-2">
                <img src={n.imagem.src.replace('-1600', '-800')} srcSet={`${n.imagem.src.replace('-1600', '-800')} 800w, ${n.imagem.src} 1600w`} sizes="(min-width:768px) 50vw, 100vw" alt={n.imagem.alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              </div>
            </div>
          </li>
        ))}
      </ol>
      <p className="todo mx-5 md:mx-10">TODO: confirmar os cursos disponíveis no ensino secundário</p>
    </section>
  )
}
