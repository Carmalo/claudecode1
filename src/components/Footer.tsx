import { Link } from 'react-router-dom'
import { contactos, marca, navegacao } from '@/lib/content'
import Wordmark from './Wordmark'

export default function Footer() {
  return (
    <footer className="relative z-10 bg-ink text-paper">
      <div className="mx-auto max-w-[1440px] px-5 pb-10 pt-20 md:px-10 md:pt-28">
        <div className="grid gap-14 md:grid-cols-12">
          <div className="md:col-span-5">
            <Wordmark light className="[&>span:first-child]:text-5xl md:[&>span:first-child]:text-6xl" />
            <p className="mt-8 max-w-sm text-paper/70">Do pré-escolar ao ensino secundário, em Creixomil, Guimarães.</p>
          </div>
          <nav aria-label="Rodapé" className="md:col-span-3">
            <p className="eyebrow !text-paper/50">Navegação</p>
            <ul className="mt-5 space-y-2">
              {navegacao.map((l) => <li key={l.to}><Link to={l.to} className="text-paper/80 hover:text-paper">{l.label}</Link></li>)}
            </ul>
          </nav>
          <address className="not-italic md:col-span-4">
            <p className="eyebrow !text-paper/50">Contactos</p>
            <p className="mt-5 text-paper/80">{contactos.morada.map((l) => <span key={l} className="block">{l}</span>)}</p>
            <a href={contactos.telefoneHref} className="mt-3 block text-paper/80 hover:text-paper">{contactos.telefone}</a>
          </address>
        </div>
        <div className="mt-20 flex flex-col gap-3 border-t border-paper/15 pt-6 text-xs text-paper/50 md:flex-row md:justify-between">
          <p>{marca.nome}, {marca.subtitulo}. Parte do {marca.grupo}.</p>
          <p>© {new Date().getFullYear()} {marca.grupo}</p>
        </div>
      </div>
    </footer>
  )
}
