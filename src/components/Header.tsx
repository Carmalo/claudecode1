import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { navegacao } from '@/lib/content'
import Wordmark from './Wordmark'
import { cn } from '@/lib/utils'

export default function Header() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const dark = pathname === '/' && !scrolled && !open

  return (
    <header className={cn('fixed inset-x-0 top-0 z-50 transition-colors duration-500', scrolled || open ? 'bg-paper/90 backdrop-blur-md' : 'bg-transparent', dark ? 'text-paper' : 'text-ink')}>
      <div className="mx-auto flex max-w-[1440px] items-center justify-between px-5 py-4 md:px-10">
        <Link to="/" aria-label="Início"><Wordmark light={dark} /></Link>
        <nav aria-label="Principal" className="hidden lg:block">
          <ul className="flex gap-7 text-sm">
            {navegacao.slice(1).map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} className={({ isActive }) => cn('relative py-1 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 hover:after:scale-x-100', isActive && 'after:scale-x-100')}>{l.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <button className="lg:hidden text-sm uppercase tracking-[0.18em] py-2" aria-expanded={open} aria-controls="menu-movel" onClick={() => setOpen((o) => !o)}>
          {open ? 'Fechar' : 'Menu'}
        </button>
      </div>
      <nav id="menu-movel" aria-label="Menu" className={cn('lg:hidden overflow-hidden transition-[max-height] duration-500 ease-out', open ? 'max-h-[80svh]' : 'max-h-0')}>
        <ul className="px-5 pb-8 pt-2">
          {navegacao.map((l) => (
            <li key={l.to} className="border-t border-line">
              <NavLink to={l.to} className="block py-4 font-display text-3xl">{l.label}</NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
