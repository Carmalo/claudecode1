/**
 * Todo o texto e imagens do site estão aqui.
 * Para trocar uma foto: coloque o ficheiro em public/images e altere `src`.
 *
 * Itens marcados com TODO não foram confirmados em fonte oficial
 * e devem ser revistos pela escola antes da publicação.
 */

export type Img = { src: string; alt: string }

const img = (name: string, alt: string): Img => ({ src: `/images/${name}`, alt })

/** Primeiro ano letivo: 2005/2006 (fonte: listagem pública do Colégio do Ave). */
export const ANO_INICIO = 2005

/** Número de anos letivos desde 2005/06, incluindo o atual (o ano letivo começa em setembro). */
export function anosLetivos(hoje = new Date()) {
  const anoLetivoAtual = hoje.getMonth() >= 8 ? hoje.getFullYear() : hoje.getFullYear() - 1
  return anoLetivoAtual - ANO_INICIO + 1
}

export const marca = {
  // TODO: confirmar a designação oficial atual junto do Grupo Ribadouro.
  nome: 'Ribadouro',
  subtitulo: 'antigo Colégio do Ave',
  grupo: 'Grupo Ribadouro',
  // TODO: substituir pelo logótipo oficial (SVG) quando for fornecido pela escola.
  logo: null as string | null,
}

export const contactos = {
  // Morada e telefone de listagens públicas (coverflex.com, empresite). TODO: confirmar com a secretaria.
  morada: ['Rua Alto da Bandeira', 'Creixomil', '4835-014 Guimarães'],
  telefone: '253 421 580',
  telefoneHref: 'tel:+351253421580',
  // TODO: email oficial não confirmado.
  email: null as string | null,
  // TODO: horário da secretaria não confirmado.
  horario: null as string | null,
  mapaQuery: 'Rua Alto da Bandeira, 4835-014 Creixomil, Guimarães',
}

export const navegacao = [
  { label: 'Início', to: '/' },
  { label: 'Sobre nós', to: '/sobre' },
  { label: 'Níveis de ensino', to: '/niveis' },
  { label: 'Vida escolar', to: '/vida-escolar' },
  { label: 'Galeria', to: '/galeria' },
  { label: 'Notícias', to: '/noticias' },
  { label: 'Contactos', to: '/contactos' },
]

export const hero = {
  sobretitulo: 'Creixomil, Guimarães',
  titulo: 'Crescer, aprender e ir mais longe',
  texto:
    'Do pré-escolar ao ensino secundário, um percurso completo num só colégio, agora parte do Grupo Ribadouro.',
  fundo: img('hero-sala-1600.webp', 'Sala de aula vazia e luminosa, com fileiras de mesas e um quadro ao fundo'),
  camadas: [
    img('biblioteca-800.webp', 'Aluno de costas a caminhar entre estantes de uma biblioteca'),
    img('leitura-800.webp', 'Silhueta de uma criança a ler um livro ao pôr do sol'),
  ],
}

export const sobre = {
  titulo: 'Um colégio com história em Guimarães',
  paragrafos: [
    'O Colégio do Ave abriu portas em Creixomil, Guimarães, no ano letivo de 2005/2006, com uma oferta que vai da educação pré-escolar ao ensino secundário.',
    'Hoje integra o Grupo Ribadouro e continua a acompanhar cada aluno ao longo de todo o seu percurso escolar, no mesmo espaço e com a mesma comunidade.',
  ],
  // TODO: missão, valores e projeto educativo oficiais a fornecer pela escola.
  todo: 'Missão, valores e projeto educativo por confirmar com a direção.',
  imagem: img('aprender-1600.webp', 'Muro exterior com um lápis pintado e a frase em inglês Love to learn'),
}

export const niveis = [
  {
    nome: 'Pré-escolar',
    texto: 'Os primeiros passos na escola, com tempo para brincar, explorar e ganhar autonomia.',
    imagem: img('pre-escolar-1600.webp', 'Livros, uma maçã e cubos com as letras A, B e C sobre uma mesa'),
  },
  {
    nome: '1.º ciclo',
    texto: 'A leitura, a escrita e o cálculo ganham forma, com acompanhamento próximo de cada criança.',
    imagem: img('escrita-1600.webp', 'Criança a escrever num caderno com um lápis'),
  },
  {
    nome: '2.º e 3.º ciclos',
    texto: 'Mais disciplinas, mais autonomia e um acompanhamento atento numa fase de grandes mudanças.',
    imagem: img('sala-aula-1600.webp', 'Alunos sentados numa sala de aula, vistos de trás, com o professor ao fundo'),
  },
  {
    nome: 'Ensino secundário',
    texto: 'A preparação para o ensino superior e para as escolhas que vêm a seguir.',
    imagem: img('matematica-1600.webp', 'Mão a escrever uma fórmula matemática num quadro branco'),
  },
]
// TODO: confirmar os cursos científico-humanísticos disponíveis no secundário.

export const estatisticas = [
  { valor: ANO_INICIO, sufixo: '', label: 'Ano de abertura', semSeparador: true },
  { valor: anosLetivos(), sufixo: '', label: 'Anos letivos de atividade' },
  { valor: 4, sufixo: '', label: 'Níveis de ensino' },
  // TODO: número de alunos, professores e turmas não confirmados; não foram inventados.
]

export const vidaEscolar = {
  titulo: 'Vida escolar',
  texto: 'Aulas, projetos, leitura e tempo ao ar livre. O dia a dia do colégio vai muito além da sala de aula.',
  // TODO: substituir pelas atividades e clubes reais do colégio.
  itens: [
    { titulo: 'Biblioteca', texto: 'Espaço de estudo e de leitura.', imagem: img('biblioteca-1600.webp', 'Aluno de costas a caminhar entre estantes de uma biblioteca') },
    { titulo: 'Trabalho em grupo', texto: 'Aprender com os colegas.', imagem: img('trabalho-grupo-1600.webp', 'Crianças a trabalhar em conjunto numa mesa com folhas e livros') },
    { titulo: 'Ar livre', texto: 'Jogos e atividades no exterior.', imagem: img('ar-livre-1600.webp', 'Grupo de crianças, ao longe, a levantar um paraquedas colorido num campo verde') },
    { titulo: 'Leitura', texto: 'O gosto pelos livros desde cedo.', imagem: img('livros-1600.webp', 'Pilha de livros coloridos') },
    { titulo: 'Em sala de aula', texto: 'Participar, perguntar, descobrir.', imagem: img('sala-aula-1600.webp', 'Alunos sentados numa sala de aula, vistos de trás') },
    { titulo: 'Concentração', texto: 'Tempo para pensar com calma.', imagem: img('escrita-1600.webp', 'Criança a escrever num caderno com um lápis') },
  ],
}

export const galeria: Img[] = [
  img('sala-aula-1600.webp', 'Alunos numa sala de aula, vistos de trás'),
  img('biblioteca-1600.webp', 'Corredor de uma biblioteca com estantes cheias de livros'),
  img('ar-livre-1600.webp', 'Crianças a brincar com um paraquedas colorido ao ar livre'),
  img('livros-1600.webp', 'Pilha de livros coloridos'),
  img('hero-sala-1600.webp', 'Sala de aula vazia e luminosa'),
  img('escrita-1600.webp', 'Criança a escrever num caderno'),
  img('matematica-1600.webp', 'Fórmula matemática escrita num quadro branco'),
  img('leitura-1600.webp', 'Silhueta de uma criança a ler ao pôr do sol'),
]
// TODO: substituir por fotografias reais do colégio (com autorização dos encarregados de educação).

export const noticias = [
  // TODO: notícias reais por fornecer. Estes cartões são marcadores de posição e não devem ser publicados.
  { data: 'TODO', titulo: 'Notícia por publicar', resumo: 'Espaço reservado para uma notícia do colégio.', imagem: img('trabalho-grupo-800.webp', 'Crianças a trabalhar numa mesa') },
  { data: 'TODO', titulo: 'Notícia por publicar', resumo: 'Espaço reservado para uma notícia do colégio.', imagem: img('livros-800.webp', 'Pilha de livros coloridos') },
  { data: 'TODO', titulo: 'Notícia por publicar', resumo: 'Espaço reservado para uma notícia do colégio.', imagem: img('ar-livre-800.webp', 'Crianças a brincar ao ar livre') },
]
