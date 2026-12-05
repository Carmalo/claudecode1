import { contactos } from '@/lib/content'
import SplitHeading from '@/components/SplitHeading'
import MagneticButton from '@/components/MagneticButton'

export default function Contactos({ showTitle = true }: { showTitle?: boolean }) {
  const mapa = `https://www.google.com/maps?q=${encodeURIComponent(contactos.mapaQuery)}&output=embed`
  return (
    <section id="contactos" className="relative z-10 bg-paper">
      <div className="mx-auto grid max-w-[1440px] gap-12 px-5 py-24 md:grid-cols-12 md:px-10 md:py-36">
        <div className="md:col-span-5">
          {showTitle && (
            <>
              <p className="eyebrow">Contactos</p>
              <SplitHeading className="mt-6 text-4xl leading-[1.05] md:text-6xl">Venha conhecer-nos</SplitHeading>
            </>
          )}
          <dl className="mt-12 space-y-8">
            <div>
              <dt className="eyebrow">Morada</dt>
              <dd className="mt-2 text-xl">{contactos.morada.map((l) => <span key={l} className="block">{l}</span>)}</dd>
            </div>
            <div>
              <dt className="eyebrow">Telefone</dt>
              <dd className="mt-2 text-xl"><a href={contactos.telefoneHref} className="underline decoration-line underline-offset-4 hover:decoration-ink">{contactos.telefone}</a></dd>
            </div>
            <div>
              <dt className="eyebrow">Email e horário</dt>
              <dd className="mt-3"><span className="todo">TODO: email e horário da secretaria por confirmar</span></dd>
            </div>
          </dl>
          <p className="todo mt-8">TODO: morada e telefone retirados de listagens públicas; confirmar com a secretaria</p>
          <div className="mt-10"><MagneticButton href={contactos.telefoneHref}>Ligar para o colégio</MagneticButton></div>
        </div>
        <div className="md:col-span-7">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] bg-line md:aspect-auto md:h-full md:min-h-[520px]">
            <iframe title="Mapa com a localização do colégio em Creixomil, Guimarães" src={mapa} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="absolute inset-0 h-full w-full border-0 grayscale-[0.4]" />
          </div>
        </div>
      </div>
    </section>
  )
}
