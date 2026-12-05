import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Magnet from './Magnet'
import { cn } from '@/lib/utils'

type Props = { to?: string; href?: string; children: ReactNode; variant?: 'solid' | 'outline' | 'light'; className?: string }

const styles = {
  solid: 'bg-ink text-paper hover:bg-accent',
  outline: 'border border-ink/25 text-ink hover:border-ink',
  light: 'bg-paper text-ink hover:bg-white',
}

/** Botão magnético (componente Magnet da React Bits). */
export default function MagneticButton({ to, href, children, variant = 'solid', className }: Props) {
  const cls = cn('inline-flex items-center gap-3 rounded-full px-7 py-4 text-sm font-medium tracking-wide transition-colors duration-300', styles[variant], className)
  const inner = to ? <Link to={to} className={cls} data-cursor="link">{children}</Link> : <a href={href} className={cls} data-cursor="link">{children}</a>
  return <Magnet padding={60} magnetStrength={3} maxOffset={14} wrapperClassName="inline-block">{inner}</Magnet>
}
