import { estatisticas } from '@/lib/content'
import Counter from '@/components/Counter'

export default function Estatisticas() {
  return (
    <section id="estatisticas" className="border-y border-line">
      <div className="mx-auto grid max-w-[1440px] px-5 md:grid-cols-4 md:px-10">
        {estatisticas.map((s) => (
          <div key={s.label} className="border-b border-line py-10 md:border-b-0 md:border-r md:px-8 md:py-16 md:first:pl-0">
            <p className="font-display text-6xl md:text-7xl"><Counter value={s.valor} plain={s.semSeparador} />{s.sufixo}</p>
            <p className="mt-3 text-sm text-muted">{s.label}</p>
          </div>
        ))}
        <div className="flex items-center py-10 md:px-8">
          <p className="todo">TODO: número de alunos e professores por confirmar</p>
        </div>
      </div>
    </section>
  )
}
