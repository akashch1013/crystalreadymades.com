import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MessageCircle, RefreshCw } from 'lucide-react';
import SchoolCard, { SchoolCardSkeleton } from '../components/schools/SchoolCard';
import { fetchSchools } from '../services/schools';
import { School } from '../types';
import { STORE, apiErrorMessage } from '../config';

const SchoolsPage: React.FC = () => {
  const [schools, setSchools] = React.useState<School[] | null>(null);
  const [error, setError] = React.useState('');

  const load = React.useCallback(() => {
    setError('');
    setSchools(null);
    fetchSchools()
      .then(setSchools)
      .catch((err) => setError(apiErrorMessage(err, 'We could not load the schools right now. Please try again.')));
  }, []);

  React.useEffect(() => {
    document.title = 'School Uniforms by School | Crystal Readymade Garments';
    load();
  }, [load]);

  return (
    <div className="min-h-screen bg-bg">
      <div className="container mx-auto px-4 py-6 sm:py-10">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-brand transition-colors"
        >
          <ArrowLeft size={15} />
          Home
        </Link>

        <div className="mt-4 mb-6 sm:mb-8 max-w-2xl">
          <p className="caption text-brand mb-1">Chhatrapati Sambhajinagar</p>
          <h1 className="h1 text-text">School Uniforms</h1>
          <p className="mt-2 text-sm sm:text-base leading-6 text-muted">
            Pick your child&apos;s school to see its uniform shirts, trousers, skirts, sportswear and accessories,
            ready in all sizes at our Gulmandi store.
          </p>
        </div>

        {error ? (
          <div className="card mx-auto max-w-md p-6 text-center" role="alert">
            <p className="text-text font-medium">Something went wrong</p>
            <p className="mt-1 text-sm text-muted">{error}</p>
            <button type="button" onClick={load} className="btn btn-primary mt-4 gap-2">
              <RefreshCw size={15} />
              Try again
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {schools === null
              ? Array.from({ length: 8 }, (_, i) => <SchoolCardSkeleton key={i} />)
              : schools.map((school) => <SchoolCard key={school.id} school={school} />)}
          </div>
        )}

        {schools !== null && schools.length === 0 && !error && (
          <p className="py-10 text-center text-muted">No schools listed yet. Please check back soon.</p>
        )}

        <div className="card mt-8 sm:mt-12 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-text">Don&apos;t see your school?</h2>
            <p className="mt-1 text-sm text-muted">
              Message us with the school name, or browse our general uniform shirts, trousers and accessories.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={STORE.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn btn-primary gap-2 px-5 py-2.5">
              <MessageCircle size={15} />
              WhatsApp us
            </a>
            <Link to="/category/uniforms" className="btn btn-secondary px-5 py-2.5">
              All uniform items
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SchoolsPage;
