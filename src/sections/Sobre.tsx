import { sobre } from '@/lib/content'
import SplitHeading from '@/components/SplitHeading'
import RevealImage from '@/components/RevealImage'
import MagneticButton from '@/components/MagneticButton'

export default function Sobre({ teaser }: { teaser?: boolean }) {
  return (
    <section id="sobre" className="mx-auto grid max-w-[1440px] gap-12 px-5 py-24 md:grid-cols-12 md:gap-10 md:px-10 md:py-40">
      <div className="md:col-span-5">
        <p className="eyebrow">Sobre nós</p>
        <SplitHeading className="mt-6 text-4xl leading-[1.05] md:text-6xl">{sobre.titulo}</SplitHeading>
        <div className="mt-10 space-y-5 text-lg text-muted">
          {sobre.paragrafos.map((p) => <p key={p}>{p}</p>)}
        </div>
        {!teaser && <p className="todo mt-8">TODO: {sobre.todo}</p>}
        {teaser && <div className="mt-10"><MagneticButton to="/sobre" variant="outline">Conhecer o colégio</MagneticButton></div>}
      </div>
      <div className="md:col-span-6 md:col-start-7">
        <RevealImage image={sobre.imagem} className="aspect-[4/5] md:aspect-[5/6]" />
      </div>
    </section>
  )
}
