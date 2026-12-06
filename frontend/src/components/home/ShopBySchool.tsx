import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SchoolCard, { SchoolCardSkeleton } from '../schools/SchoolCard';
import { fetchSchools } from '../../services/schools';
import { School } from '../../types';

const SHOWN = 6;

/** Home page strip of school cards; links to the full list at /school-uniforms. */
const ShopBySchool: React.FC = () => {
  const [schools, setSchools] = React.useState<School[] | null>(null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetchSchools()
      .then((list) => active && setSchools(list))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, []);

  // The rest of the home page still works without this section.
  if (failed || (schools !== null && schools.length === 0)) return null;

  return (
    <section className="section" aria-labelledby="shop-by-school">
      <div className="w-full px-4 md:px-12 mx-auto">
        <div className="mb-6 sm:mb-8 flex flex-col items-center text-center">
          <h2 id="shop-by-school" className="h2 mb-2">Shop Uniforms by School</h2>
          <p className="text-muted text-base sm:text-lg leading-7">
            Uniforms for schools across Chhatrapati Sambhajinagar
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-6">
          {(schools ?? Array.from({ length: SHOWN }, () => null)).slice(0, SHOWN).map((school, i) => (
            <div key={school?.id ?? `s${i}`} className={i >= 4 ? 'hidden md:block' : undefined}>
              {school ? <SchoolCard school={school} /> : <SchoolCardSkeleton />}
            </div>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link to="/school-uniforms" className="btn btn-secondary gap-2">
            View all schools
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default ShopBySchool;
