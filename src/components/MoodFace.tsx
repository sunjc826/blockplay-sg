/** How sore somebody is at you, as a face: a little put out, annoyed, or furious. Their own way of being it is in `kind`. */
export type MoodKind = 'angry' | 'scared' | 'blank' | 'hurt' | 'keen';
/** Most of them simply get angry. Sotong is scared of you, Buaya's feelings are hurt, Naga shows nothing, and Badang is delighted. */
const KINDS: Readonly<Record<string, MoodKind>> = { Sotong: 'scared', Naga: 'blank', Helang: 'blank', Buaya: 'hurt', Badang: 'keen', Kancil: 'keen' };
export const moodKind = (name: string): MoodKind => KINDS[name] ?? 'angry';

const COLOURS: Record<MoodKind, readonly [string, string, string]> = {
  angry: ['#ffcf7a', '#ff9d5c', '#ff6a4d'], scared: ['#d5e6ea', '#b6d8e4', '#8fc7dc'], blank: ['#c9d1c2', '#b3bdac', '#98a392'], hurt: ['#ffd9a0', '#f7c4a6', '#eeb0b4'], keen: ['#ffe2a0', '#ffd26a', '#ffbe3c'],
};
export default function MoodFace({ name, sore, size = 22 }: { name: string; sore: number; size?: number }) {
  const kind = moodKind(name), level = sore >= .65 ? 2 : sore >= .3 ? 1 : 0, slant = kind === 'angry' ? 1 + level * 1.1 : kind === 'keen' ? 1.4 : kind === 'scared' || kind === 'hurt' ? -1.4 - level * .4 : 0;
  const eye = kind === 'scared' ? 1.9 + level * .35 : 1.5;
  const mouth = kind === 'angry' ? level === 2 ? 'M7.5 17.6 q4.5 -4.4 9 0 z' : `M8 17 q4 ${-1.6 - level * 1.4} 8 0` : kind === 'keen' ? `M7.4 15 q4.6 ${3.4 + level} 9.2 0` : kind === 'hurt' ? 'M9 17 q3 -2.4 6 0' : kind === 'scared' ? 'M8 16.6 q1 -1.6 2 0 t2 0 t2 0 t2 0' : 'M8.4 16.2 h7.2';
  return <svg className="mood-face" data-mood-face={kind} data-mood-level={level} viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    <circle cx="12" cy="12" r="10.6" fill={COLOURS[kind][level]} />
    <g fill="#231a12"><circle cx="8.4" cy="11.4" r={eye} /><circle cx="15.6" cy="11.4" r={eye} /></g>
    <g fill="none" stroke="#231a12" strokeWidth="1.5" strokeLinecap="round">
      <path d={`M6 ${8.2 - slant / 2} L10.4 ${8.2 + slant / 2}`} /><path d={`M18 ${8.2 - slant / 2} L13.6 ${8.2 + slant / 2}`} />
      <path d={mouth} fill={kind === 'angry' && level === 2 ? '#231a12' : 'none'} />
    </g>
    {kind === 'scared' && level > 0 && <path d="M19.4 5.4 q2 3 0 4 q-2 -1 0 -4z" fill="#5fb4d6" />}
  </svg>;
}
