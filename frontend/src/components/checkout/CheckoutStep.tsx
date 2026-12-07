import React from 'react';
import { Check } from 'lucide-react';

/** Focus ring for a selectable card that wraps a visually hidden radio (matches `.btn`). */
export const CARD_FOCUS_RING =
  'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand/60 has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-surface';

/** Border and background of a selectable card, selected or not. */
export const selectableCardClass = (selected: boolean) =>
  `relative flex cursor-pointer rounded-2xl border bg-surface transition-[border-color,box-shadow,background-color] ${
    selected
      ? 'border-brand bg-brand/[0.04] ring-1 ring-brand shadow-soft'
      : 'border-line hover:border-brand/40 hover:shadow-soft'
  } ${CARD_FOCUS_RING}`;

/** Numbered heading for one checkout step ("1 Delivery address"). */
export const StepHeading: React.FC<{
  step: number;
  id: string;
  title: string;
  description?: string;
}> = ({ step, id, title, description }) => (
  <div className="mb-4 flex items-start gap-3">
    <span
      aria-hidden="true"
      className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white"
    >
      {step}
    </span>
    <div className="min-w-0">
      <h2 id={id} className="text-lg font-semibold leading-8 text-text">
        <span className="sr-only">Step {step}: </span>
        {title}
      </h2>
      {description && <p className="text-sm leading-6 text-muted">{description}</p>}
    </div>
  </div>
);

/** The round tick in a card's corner: filled when selected, an empty ring when not. */
export const SelectedMark: React.FC<{ selected: boolean }> = ({ selected }) => (
  <span
    aria-hidden="true"
    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
      selected ? 'border-brand bg-brand text-white' : 'border-line bg-surface'
    }`}
  >
    {selected && <Check size={12} strokeWidth={3} />}
  </span>
);
