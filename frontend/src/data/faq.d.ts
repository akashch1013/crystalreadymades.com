// Types for faq.js (plain JS so the build's prerender script can import it too).

export interface FaqQuestion {
  q: string;
  a: string;
}

export interface FaqCategory {
  id: string;
  title: string;
  questions: FaqQuestion[];
}

export const FAQ_CATEGORIES: FaqCategory[];
