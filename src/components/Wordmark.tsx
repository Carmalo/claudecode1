import { marca } from '@/lib/content'
import { cn } from '@/lib/utils'

/** Marca em texto. TODO: substituir pelo logótipo oficial quando existir (marca.logo). */
export default function Wordmark({ className, light }: { className?: string; light?: boolean }) {
  return (
    <span className={cn('flex flex-col leading-none', className)}>
      {marca.logo ? (
        <img src={marca.logo} alt={marca.nome} className="h-8 w-auto" />
      ) : (
        <span className="font-display text-2xl font-medium">{marca.nome}</span>
      )}
      <span className={cn('mt-1 text-[0.65rem] uppercase tracking-[0.22em]', light ? 'text-paper/60' : 'text-muted')}>{marca.subtitulo}</span>
    </span>
  )
}
