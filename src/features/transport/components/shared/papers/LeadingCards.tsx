import type { ReactNode } from 'react'
import { PaperCard } from '@/components/shared/PaperCard'

/** A card of the page's own fields, put before the papers in the same accordion. */
export interface LeadingCard {
  key: string
  icon: ReactNode
  title: string
  /** Shown in the header while the card is closed. */
  summary?: string
  hasError: boolean
  content: ReactNode
}

interface Props {
  cards: LeadingCard[]
  open: string | null
  toggle: (key: string) => void
}

/** The page's own data (vehicle, registration, driver details) as accordion cards. */
export function LeadingCards({ cards, open, toggle }: Props) {
  return (
    <>
      {cards.map((card) => (
        <PaperCard
          key={card.key}
          id={card.key}
          icon={card.icon}
          title={card.title}
          summary={card.summary}
          hasFile={false}
          hasError={card.hasError}
          open={open === card.key}
          onToggle={() => toggle(card.key)}
        >
          {card.content}
        </PaperCard>
      ))}
    </>
  )
}
