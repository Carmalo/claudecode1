import SplitHeading from './SplitHeading'

export default function PageHeader({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <section className="mx-auto max-w-[1440px] px-5 pb-16 pt-40 md:px-10 md:pb-24 md:pt-52">
      <p className="eyebrow">{eyebrow}</p>
      <SplitHeading as="h1" immediate delay={0.3} className="mt-6 max-w-5xl text-5xl leading-[1.02] md:text-8xl">{title}</SplitHeading>
      {intro && <p className="mt-8 max-w-xl text-lg text-muted">{intro}</p>}
    </section>
  )
}
