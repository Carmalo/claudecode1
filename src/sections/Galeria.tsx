import { galeria } from '@/lib/content'
import RevealImage from '@/components/RevealImage'
import SplitHeading from '@/components/SplitHeading'
import MagneticButton from '@/components/MagneticButton'

const spans = ['md:col-span-7 aspect-[4/3]', 'md:col-span-5 aspect-[4/5]', 'md:col-span-4 aspect-square', 'md:col-span-8 aspect-[16/10]', 'md:col-span-6 aspect-[4/3]', 'md:col-span-6 aspect-[4/3]', 'md:col-span-5 aspect-[4/5]', 'md:col-span-7 aspect-[4/3]']

export default function Galeria({ limit, showTitle = true }: { limit?: number; showTitle?: boolean }) {
  const items = limit ? galeria.slice(0, limit) : galeria
  return (
    <section id="galeria" className="relative z-10 mx-auto max-w-[1440px] bg-paper px-5 py-24 md:px-10 md:py-36">
      {showTitle && (
        <div className="mb-14 flex flex-col gap-6 md:mb-20 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">Galeria</p>
            <SplitHeading className="mt-6 text-4xl leading-[1.05] md:text-6xl">Momentos do dia a dia</SplitHeading>
          </div>
          {limit && <MagneticButton to="/galeria" variant="outline">Ver galeria</MagneticButton>}
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-6">
        {items.map((img, i) => <RevealImage key={img.src + i} image={img} from={i % 3 === 1 ? 'left' : i % 3 === 2 ? 'right' : 'bottom'} className={spans[i % spans.length]} />)}
      </div>
      <p className="todo mt-10">TODO: substituir por fotografias reais do colégio</p>
    </section>
  )
}
