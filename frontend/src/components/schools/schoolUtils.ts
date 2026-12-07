import { STORE } from '../../config';
import { School } from '../../types';

/** Focus ring shared by the school pages' links and buttons (matches `.btn`). */
export const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg';

export const schoolPath = (slug: string) => `/school-uniforms/${encodeURIComponent(slug)}`;

export const itemCount = (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`;

/** "Area • Board", skipping whichever is blank. */
export const schoolMeta = (school: Pick<School, 'area' | 'board'>) =>
  [school.area, school.board].filter(Boolean).join(' • ');

/** WhatsApp link with a message already typed in. */
export const whatsappWith = (text: string) => `${STORE.whatsappUrl}?text=${encodeURIComponent(text)}`;
