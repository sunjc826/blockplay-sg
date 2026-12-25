import type { ReactNode } from 'react';
import type { CommanderCard as Card } from '../game/commander-scene';
import './commander-card.css';

/**
 * A commander's name card, across the top of the screen for a few seconds the first time he lands. It keeps well clear
 * of the sights, since there is a fight going on under it. The picture is his own model (scripts/fixtures/commander-portrait.html).
 */
export default function CommanderCard({ card, children }: { card: Card | null; children?: ReactNode }) {
  if (!card) return null;
  return <section className="commander-card" role="status" data-commander={card.name} key={card.name}>
    <img src={`${import.meta.env.BASE_URL}commanders/${card.name.toLowerCase()}.webp`} alt="" draggable={false} />
    <div><span>Black Kite · {card.title}{card.worth && <b>Worth {card.worth}</b>}</span><strong>{card.name}</strong><q>{card.line}</q></div>{children}
  </section>;
}
