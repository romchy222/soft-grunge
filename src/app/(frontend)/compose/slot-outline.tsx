import type { Slot } from './model'

const outlines: Record<Slot, string> = {
  top: 'M35 10c5 10 25 10 30 0l17 7 15 27-16 9-6-10v42H25V43l-6 10-16-9 15-27z',
  bottom: 'M30 5h40l3 13 6 76H57L50 36l-7 58H21l6-76z',
  shoes:
    'M6 70V32c10 6 20 4 27-6l9 3c8 15 22 22 38 24 10 1 15 6 15 14v6c0 3-2 5-5 5H12c-4 0-6-3-6-8zM6 66h89',
  accessories:
    'M16 66c-2-30 10-50 34-50s36 20 34 50zM12 62h76c3 0 5 2 5 5v11c0 3-2 5-5 5H12c-3 0-5-2-5-5V67c0-3 2-5 5-5z',
}

export function SlotOutline({ slot }: { slot: Slot }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden focusable="false">
      <path d={outlines[slot]} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
