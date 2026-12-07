import React from 'react';
import { MapPin, MessageCircle } from 'lucide-react';
import { STORE } from '../../config';
import { whatsappWith } from './schoolUtils';

/** "Don't see your school?" support box, in the FAQ page's style (pink icon square, soft card). */
const SchoolHelpBox: React.FC = () => (
  <section
    aria-labelledby="school-help"
    className="flex flex-col gap-4 rounded-2xl border border-brand/20 bg-surface-muted p-5 sm:flex-row sm:items-center sm:gap-6 sm:p-8"
  >
    <div className="flex items-start gap-4 sm:flex-1">
      <span className="shrink-0 rounded-2xl bg-brand/10 p-3 text-brand" aria-hidden="true">
        <MessageCircle size={24} />
      </span>
      <div className="min-w-0">
        <h2 id="school-help" className="text-lg font-semibold text-text sm:text-xl">
          Don&apos;t see your school?
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted sm:text-base">
          Send us the school&apos;s name and your child&apos;s class. We&apos;ll tell you what we have, or drop in at
          our Gulmandi store.
        </p>
      </div>
    </div>
    <div className="flex flex-col gap-2 sm:shrink-0 sm:flex-row sm:gap-3">
      <a
        href={whatsappWith("Hi, do you have uniforms for my child's school? School name: ")}
        target="_blank"
        rel="noopener noreferrer"
        className="btn btn-primary gap-2 px-5 py-2.5"
      >
        <MessageCircle size={16} aria-hidden="true" />
        WhatsApp us
      </a>
      <a href={STORE.mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-secondary gap-2 px-5 py-2.5">
        <MapPin size={16} aria-hidden="true" />
        Visit the store
      </a>
    </div>
  </section>
);

export default SchoolHelpBox;
