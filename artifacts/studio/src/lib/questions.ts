import { references } from './references';
import type { AnswerKey } from '@/lib/types';

export interface Question {
  key: AnswerKey;
  short: string;
  ask: string;
  aside: string;
  options: string[];
  multiple?: boolean;
  /** Matches the limit the styling service accepts. */
  limit: number;
}

export const QUESTIONS: Question[] = [
  {
    key: 'texture', short: 'Texture', limit: 120,
    ask: 'Left alone to dry, what does your hair do?',
    aside: 'Its natural habit matters more than how you wear it today.',
    options: ['Lies straight', 'Bends into waves', 'Springs into curls', 'Coils up tight'],
  },
  {
    key: 'density', short: 'Density', limit: 120,
    ask: 'Take a handful. How much is there?',
    aside: 'This decides how much weight a shape can carry.',
    options: ['Not much, it is fine', 'An average handful', 'Plenty, it is thick', 'Thinner in places'],
  },
  {
    key: 'styling', short: 'Morning styling', limit: 120,
    ask: 'How long will you really give it in the morning?',
    aside: 'Answer for a Tuesday, not a wedding.',
    options: ['Nothing. Towel and go', 'A minute or two', 'Five to ten minutes', 'As long as it takes'],
  },
  {
    key: 'products', short: 'Products', limit: 200, multiple: true,
    ask: 'What is already on your shelf?',
    aside: 'Pick everything you would happily use.',
    options: ['Nothing at all', 'Matte clay', 'Pomade', 'Curl cream', 'Sea salt spray', 'Beard oil'],
  },
  {
    key: 'maintenance', short: 'Between visits', limit: 120,
    ask: 'Between visits, how should it behave?',
    aside: 'Some cuts hold a line. Others are kinder as they grow.',
    options: ['Stay sharp, I will keep it up', 'Hold some shape, with some slack', 'Grow out softly', 'Ask nothing of me'],
  },
  {
    key: 'frequency', short: 'Time in the chair', limit: 120,
    ask: 'How often will you sit in the chair?',
    aside: 'The right cut fits your calendar as well as your face.',
    options: ['Every week or two', 'Every three to four weeks', 'Every five to six weeks', 'When I remember'],
  },
  {
    key: 'inspiration', short: 'Inspiration', limit: 120,
    ask: 'Which cut catches your eye?',
    aside: 'Tap a photo to try its shape on you. We’ll keep your natural texture.',
    options: [...references.map(item => item.name), 'Let Brandon’s AI choose'],
  },
];
