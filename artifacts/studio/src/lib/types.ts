import type { Consultation, Cut, StyleReport } from '@workspace/api-client-react';

export type Answers = Omit<Consultation, 'photo'>;
export type AnswerKey = keyof Answers;

/** One generated portrait. Every version of every cut is kept. */
export interface Look {
  id: string;
  styleIndex: number;
  image: string;
  changes: string[];
}

export type Stage = 'photo' | 'questions' | 'review' | 'fitting' | 'book' | 'done';

export interface Draft {
  id: string;
  session: string;
  stage: Stage;
  question: number;
  photo: string | null;
  answers: Partial<Answers>;
  report: StyleReport | null;
  looks: Look[];
  /** Style index to the look currently on show. */
  current: Record<number, string>;
  activeStyle: number;
  appointmentId: string | null;
}

export interface Favorite {
  id: string;
  createdAt: string;
  style: Cut;
  styleIndex: number;
  photo: string;
  image: string | null;
  changes: string[];
  answers: Answers;
  report: StyleReport;
}

export interface Appointment {
  id: string;
  source: 'sample' | 'client' | 'chair';
  clientName: string;
  start: string;
  createdAt: string;
  photo: string;
  answers: Answers;
  summary: string;
  styles: Cut[];
  chosen: Cut;
  previewImage: string | null;
  changes: string[];
  note: string;
  reservationId: string | null;
  updatedInChair: string | null;
}
