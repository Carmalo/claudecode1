import { useEffect, useRef, useState } from 'react'
import { Route, Routes, useLocation, type Location } from 'react-router-dom'
import Lenis from 'lenis'
import { gsap, ScrollTrigger, reducedMotion } from '@/lib/motion'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Cursor from '@/components/Cursor'
import { marca } from '@/lib/content'
import { Inicio, SobrePage, NiveisPage, VidaPage, GaleriaPage, NoticiasPage, ContactosPage, NaoEncontrada } from './pages'

let lenis: Lenis | null = null

export default function App() {
  const location = useLocation()
  const [shown, setShown] = useState<Location>(location)
  const curtain = useRef<HTMLDivElement>(null)

  // Scroll suave (Lenis) ligado ao ScrollTrigger. Desligado se o utilizador preferir menos movimento.
  useEffect(() => {
    if (reducedMotion()) return
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true })
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (t: number) => lenis?.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(tick); lenis?.destroy(); lenis = null }
  }, [])

  // Transição entre páginas: uma cortina tapa o ecrã, troca-se a página e a cortina sai por cima.
  useEffect(() => {
    if (location.pathname === shown.pathname) return
    const swap = () => {
      setShown(location)
      lenis ? lenis.scrollTo(0, { immediate: true }) : window.scrollTo(0, 0)
      requestAnimationFrame(() => ScrollTrigger.refresh())
    }
    if (reducedMotion() || !curtain.current) { swap(); return }
    const tl = gsap.timeline()
    tl.set(curtain.current, { yPercent: 100, display: 'flex' })
      .to(curtain.current, { yPercent: 0, duration: 0.6, ease: 'expo.inOut' })
      .add(swap)
      .to(curtain.current, { yPercent: -100, duration: 0.7, ease: 'expo.inOut', delay: 0.1 })
      .set(curtain.current, { display: 'none' })
    return () => { tl.kill() }
  }, [location, shown.pathname])

  useEffect(() => {
    const titles: Record<string, string> = { '/': 'Início', '/sobre': 'Sobre nós', '/niveis': 'Níveis de ensino', '/vida-escolar': 'Vida escolar', '/galeria': 'Galeria', '/noticias': 'Notícias', '/contactos': 'Contactos' }
    document.title = `${titles[shown.pathname] ?? 'Página não encontrada'} · ${marca.nome}, ${marca.subtitulo}`
  }, [shown.pathname])

  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-paper focus:px-4 focus:py-2">Saltar para o conteúdo</a>
      <Header />
      <main id="conteudo" key={shown.pathname}>
        <Routes location={shown}>
          <Route path="/" element={<Inicio />} />
          <Route path="/sobre" element={<SobrePage />} />
          <Route path="/niveis" element={<NiveisPage />} />
          <Route path="/vida-escolar" element={<VidaPage />} />
          <Route path="/galeria" element={<GaleriaPage />} />
          <Route path="/noticias" element={<NoticiasPage />} />
          <Route path="/contactos" element={<ContactosPage />} />
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </main>
      <Footer />
      <div ref={curtain} aria-hidden className="fixed inset-0 z-[90] hidden items-end bg-ink p-10 text-paper">
        <span className="font-display text-5xl md:text-8xl">{marca.nome}</span>
      </div>
      <Cursor />
    </>
  )
}
