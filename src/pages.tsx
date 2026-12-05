import Hero from '@/sections/Hero'
import Sobre from '@/sections/Sobre'
import Estatisticas from '@/sections/Estatisticas'
import Niveis from '@/sections/Niveis'
import VidaEscolar from '@/sections/VidaEscolar'
import Galeria from '@/sections/Galeria'
import Noticias from '@/sections/Noticias'
import Contactos from '@/sections/Contactos'
import PageHeader from '@/components/PageHeader'

export function Inicio() {
  return (
    <>
      <Hero />
      {/* O conteúdo seguinte desliza por cima do hero fixo */}
      <div className="relative z-10 bg-paper shadow-[0_-30px_60px_rgba(0,0,0,0.25)]">
        <Sobre teaser />
        <Estatisticas />
        <Niveis />
        <VidaEscolar />
        <Galeria limit={4} />
        <Noticias />
        <Contactos />
      </div>
    </>
  )
}

export const SobrePage = () => (<><PageHeader eyebrow="Sobre nós" title="Ribadouro, antigo Colégio do Ave" intro="Desde 2005/2006 em Creixomil, Guimarães. Hoje parte do Grupo Ribadouro." /><Sobre /><Estatisticas /></>)
export const NiveisPage = () => (<><PageHeader eyebrow="Níveis de ensino" title="Do pré-escolar ao secundário" intro="Quatro etapas, um só colégio." /><Niveis showTitle={false} /></>)
export const VidaPage = () => (<><PageHeader eyebrow="Vida escolar" title="Muito além da sala de aula" /><VidaEscolar /></>)
export const GaleriaPage = () => (<><PageHeader eyebrow="Galeria" title="Momentos do dia a dia" /><Galeria showTitle={false} /></>)
export const NoticiasPage = () => (<><PageHeader eyebrow="Notícias" title="O que se passa no colégio" /><Noticias showTitle={false} /></>)
export const ContactosPage = () => (<><PageHeader eyebrow="Contactos" title="Venha conhecer-nos" /><Contactos showTitle={false} /></>)
export const NaoEncontrada = () => <PageHeader eyebrow="Erro 404" title="Página não encontrada" intro="A página que procura não existe ou foi movida." />
