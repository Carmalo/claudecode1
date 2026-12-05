import { useRef } from 'react'
import { gsap, useGSAP, reducedMotion } from '@/lib/motion'
import { vidaEscolar } from '@/lib/content'
import SplitHeading from '@/components/SplitHeading'

/** Galeria horizontal: a secção fica fixa e as imagens deslizam para o lado com o scroll. */
export default function VidaEscolar() {
  const root = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)
  useGSAP(() => {
    if (reducedMotion() || !track.current) return
    const t = track.current
    const dist = () => t.scrollWidth - window.innerWidth
    gsap.to(t, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: root.current, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
    })
    gsap.utils.toArray<HTMLElement>('[data-slide] img', t).forEach((img) => {
      gsap.fromTo(img, { xPercent: -8 }, { xPercent: 8, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: () => `+=${dist()}`, scrub: true, invalidateOnRefresh: true } })
    })
  }, { scope: root })

  return (
    <section id="vidaescolar" ref={root} className="relative z-10 overflow-hidden bg-[#ebe6dc] motion-reduce:overflow-x-auto">
      <div className="flex min-h-[100svh] flex-col justify-center py-20">
        <div className="mx-auto w-full max-w-[1440px] px-5 md:px-10">
          <p className="eyebrow">Vida escolar e atividades</p>
          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SplitHeading className="max-w-2xl text-4xl leading-[1.05] md:text-6xl">{vidaEscolar.titulo}</SplitHeading>
            <p className="max-w-sm text-muted">{vidaEscolar.texto}</p>
          </div>
        </div>
        <div ref={track} className="mt-12 flex w-max gap-4 px-5 will-change-transform md:mt-16 md:gap-6 md:px-10">
          {vidaEscolar.itens.map((it, i) => (
            <figure key={it.titulo} data-slide className={i % 2 ? 'w-[72vw] md:w-[30vw] md:pt-16' : 'w-[82vw] md:w-[38vw]'}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] bg-line">
                <img src={it.imagem.src.replace('-1600', '-800')} srcSet={`${it.imagem.src.replace('-1600', '-800')} 800w, ${it.imagem.src} 1600w`} sizes="(min-width:768px) 38vw, 82vw" alt={it.imagem.alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-[116%] -left-[8%] max-w-none object-cover" />
              </div>
              <figcaption className="mt-4 flex items-baseline justify-between gap-4">
                <span className="font-display text-2xl">{it.titulo}</span>
                <span className="text-sm text-muted">{it.texto}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <p className="todo mx-5 mt-10 self-start md:mx-10">TODO: substituir por atividades e clubes reais do colégio</p>
      </div>
    </section>
  )
}
