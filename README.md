# Ribadouro · antigo Colégio do Ave

Site do colégio em Creixomil, Guimarães. Feito com React, Vite, Tailwind, shadcn, GSAP
(ScrollTrigger e SplitText), Lenis e React Bits (botões magnéticos).

## Como correr

Precisa do Node.js 20 ou mais recente.

```bash
npm install
npm run dev       # desenvolvimento em http://localhost:5173
npm run build     # gera a versão final na pasta dist/
npm run preview   # pré-visualiza a pasta dist/
```

A pasta `dist/` já vem gerada. Para a publicar, envie o conteúdo dessa pasta para qualquer alojamento
de sites estáticos. As páginas usam rotas (`/sobre`, `/contactos`...), por isso o alojamento tem de
reencaminhar todos os caminhos para `index.html`.

## Onde trocar texto e imagens

- **Todo o texto, contactos e listas de imagens:** `src/lib/content.ts`.
- **Fotografias:** coloque os ficheiros em `public/images/` e altere o caminho em `content.ts`.
  Cada imagem usa duas larguras, `nome-800.webp` e `nome-1600.webp`. Se só tiver uma, use o mesmo
  ficheiro com os dois nomes. Escreva sempre um texto alternativo (`alt`) em português.
- **Cores da marca:** variáveis `--accent` e `--accent-2` no topo de `src/index.css`.
- **Logótipo:** coloque o SVG em `public/` e preencha `marca.logo` em `content.ts`.
- **Créditos das fotos:** `CREDITS.md`.

## O que falta confirmar (TODO)

Procure por `TODO` no código. Os pontos principais:

- Designação oficial, logótipo e cores do Grupo Ribadouro (não foram encontrados em fonte oficial;
  as cores atuais são provisórias).
- Morada e telefone (vêm de listagens públicas e não do site oficial), email e horário.
- Missão e projeto educativo, cursos do secundário, número de alunos e professores.
- Atividades e clubes reais, notícias e fotografias reais do colégio.

No site, os pontos por confirmar aparecem em caixas amarelas com a palavra TODO. Retire-as antes de publicar.

## Movimento e acessibilidade

- Com "reduzir movimento" ativo no sistema, as animações, o scroll suave e o cursor ficam desligados.
- O cursor personalizado só aparece em computadores com rato.
- As imagens fora do ecrã carregam apenas quando necessário (`loading="lazy"`).
