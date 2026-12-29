import type { Appointment } from '@/lib/types';
import { addDays, dayKey, pacificInstant } from '@/lib/pacific';

const base = import.meta.env.BASE_URL;
export const samplePath = (n: number, side: 'before' | 'after') => `${base}samples/${n}-${side}.jpg`;

/** Fixed demonstration records. Dates move with the calendar so today is never empty. */
export function sampleAppointments(): Appointment[] {
  const today = dayKey();
  const shared = {
    source: 'sample' as const, createdAt: pacificInstant(addDays(today, -1), '18:20').toISOString(),
    reservationId: null, updatedInChair: null,
  };
  return [
    {
      ...shared, id: 'sample-1', clientName: 'Marcus Delgado',
      start: pacificInstant(today, '11:15').toISOString(),
      photo: samplePath(1, 'before'), previewImage: samplePath(1, 'after'),
      answers: {
        texture: 'Springs into curls', density: 'Plenty, it is thick', styling: 'A minute or two',
        products: 'Curl cream, Beard oil', maintenance: 'Hold some shape, with some slack',
        frequency: 'Every three to four weeks',
      },
      summary: 'Thick, springy curl that gains width at the sides first. He wants to keep the curl and lose the bulk, with a beard that looks deliberate.',
      styles: [
        { name: 'Curly taper', beard: 'Short boxed beard, clean cheek line', description: 'Full curl on top, tapered close at the temples and nape.', reason: 'Taking weight from the sides gives the face length while the curl stays the feature.' },
        { name: 'Rounded curl', beard: 'Even stubble', description: 'An even, rounded outline with a soft neckline.', reason: 'Follows the curl as it grows and needs very little in the morning.' },
        { name: 'Curly fringe', beard: 'Short boxed beard', description: 'Forward curl over the brow with a low taper.', reason: 'Uses the density at the front without adding height.' },
      ],
      chosen: { name: 'Curly taper', beard: 'Short boxed beard, clean cheek line', description: 'Full curl on top, tapered close at the temples and nape.', reason: 'Taking weight from the sides gives the face length while the curl stays the feature.' },
      changes: ['Leave a little more length at the crown'], note: 'Curl shrinks a lot once dry.',
    },
    {
      ...shared, id: 'sample-2', clientName: 'Eli Novak',
      start: pacificInstant(today, '15:30').toISOString(),
      photo: samplePath(2, 'before'), previewImage: samplePath(2, 'after'),
      answers: {
        texture: 'Lies straight', density: 'An average handful', styling: 'Nothing. Towel and go',
        products: 'Matte clay', maintenance: 'Grow out softly', frequency: 'Every five to six weeks',
      },
      summary: 'Hair that falls flat unless it is cut to move. He will not style it daily, so the texture has to come from the scissors.',
      styles: [
        { name: 'Textured crop', beard: 'Even stubble, tidied at the neck', description: 'Short, broken texture on top with a soft fringe and a low taper.', reason: 'The movement is cut in, so it works straight from the towel.' },
        { name: 'Side-swept taper', beard: 'Clean shaven', description: 'Medium length on top, swept naturally off a loose part.', reason: 'Falls with the growth pattern and stays easy at six weeks.' },
        { name: 'Short brushed forward', beard: 'Light stubble', description: 'Close all over with a slightly longer front.', reason: 'The least upkeep of the three.' },
      ],
      chosen: { name: 'Textured crop', beard: 'Even stubble, tidied at the neck', description: 'Short, broken texture on top with a soft fringe and a low taper.', reason: 'The movement is cut in, so it works straight from the towel.' },
      changes: [], note: '',
    },
    {
      ...shared, id: 'sample-3', clientName: 'Andre Whitfield',
      start: pacificInstant(addDays(today, 2), '13:00').toISOString(),
      photo: samplePath(3, 'before'), previewImage: samplePath(3, 'after'),
      answers: {
        texture: 'Coils up tight', density: 'Plenty, it is thick', styling: 'Five to ten minutes',
        products: 'Pomade, Beard oil', maintenance: 'Stay sharp, I will keep it up', frequency: 'Every week or two',
      },
      summary: 'Strong, dense pattern and the patience to brush it. He is after crisp edges and a beard that frames the mouth.',
      styles: [
        { name: 'Waves with a fade', beard: 'Shaped goatee', description: 'Brushed waves on top with a gradual fade and a precise line at the front.', reason: 'His density gives the waves depth, and his visits are frequent enough to keep the fade clean.' },
        { name: 'Even low cut', beard: 'Full short beard', description: 'One close length with a natural neckline.', reason: 'Quiet, clean, and holds between visits.' },
        { name: 'High and tight', beard: 'Goatee with soft cheeks', description: 'A little height on top with closely cut sides.', reason: 'Adds length above the brow.' },
      ],
      chosen: { name: 'Waves with a fade', beard: 'Shaped goatee', description: 'Brushed waves on top with a gradual fade and a precise line at the front.', reason: 'His density gives the waves depth, and his visits are frequent enough to keep the fade clean.' },
      changes: ['Keep the hairline natural, not pushed back'], note: 'Prefers a quiet appointment.',
    },
  ];
}
