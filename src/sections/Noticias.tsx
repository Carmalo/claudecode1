import { noticias } from '@/lib/content'
import RevealImage from '@/components/RevealImage'
import SplitHeading from '@/components/SplitHeading'

export default function Noticias({ showTitle = true }: { showTitle?: boolean }) {
  return (
    <section id="noticias" className="relative z-10 border-t border-line bg-paper">
      <div className="mx-auto max-w-[1440px] px-5 py-24 md:px-10 md:py-36">
        {showTitle && (
          <>
            <p className="eyebrow">Notícias</p>
            <SplitHeading className="mt-6 text-4xl leading-[1.05] md:text-6xl">O que se passa no colégio</SplitHeading>
          </>
        )}
        <p className="todo mt-8">TODO: notícias reais por fornecer. Os cartões abaixo são marcadores de posição.</p>
        <ul className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {noticias.map((n, i) => (
            <li key={i} className="group">
              <RevealImage image={n.imagem} className="aspect-[4/3]" sizes="(min-width:768px) 33vw, 100vw" />
              <p className="mt-5 text-xs uppercase tracking-[0.18em] text-muted">{n.data}</p>
              <h3 className="mt-2 font-display text-2xl">{n.titulo}</h3>
              <p className="mt-2 text-muted">{n.resumo}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
