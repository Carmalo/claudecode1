import { useRef, type ElementType } from 'react'
import { gsap, SplitText, useGSAP, reducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

type Props = { as?: ElementType; children: string; className?: string; immediate?: boolean; delay?: number }

/** Título que entra palavra a palavra (GSAP SplitText com máscara). */
export default function SplitHeading({ as: Tag = 'h2', children, className, immediate, delay = 0 }: Props) {
  const ref = useRef<HTMLElement>(null)
  useGSAP(() => {
    if (!ref.current || reducedMotion()) return
    let split: SplitText | undefined
    document.fonts.ready.then(() => {
      if (!ref.current) return
      split = SplitText.create(ref.current, { type: 'words', mask: 'words', wordsClass: 'split-word' })
      gsap.from(split.words, {
        yPercent: 110,
        duration: 1.1,
        ease: 'expo.out',
        stagger: 0.07,
        delay,
        scrollTrigger: immediate ? undefined : { trigger: ref.current, start: 'top 85%' },
      })
    })
    return () => split?.revert()
  }, { scope: ref })
  return <Tag ref={ref} className={cn('font-display', className)}>{children}</Tag>
}
