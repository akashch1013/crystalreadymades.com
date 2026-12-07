import React from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '../../contexts/ProductContext';

/** The root category whose card opens /school-uniforms (shop by school). */
const SCHOOL_UNIFORMS_SLUG = 'uniforms';

const FeaturedCategories: React.FC = () => {
  const { categories } = useProducts();

  // Only root categories (no parent) shown as cards
  const parentCategories = categories.filter((c) => !c.parentId);

  if (categories.length === 0) {
    return (
      <section className="section section-muted">
        <div className="container mx-auto text-center">
          <p className="text-muted animate-pulse">Loading categories...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="section section-muted">
      <div className="w-full px-4 md:px-12 mx-auto">
        <h2 className="h2 text-center mb-2">Shop by Category</h2>
        <p className="text-muted text-center mb-8 text-base sm:text-lg leading-7">
          Clothing for every day and every school term
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
          {parentCategories.map((category) => (
            <Link
              key={category.id}
              // Navigate to the sub-category page, not directly to products.
              // School uniforms open the list of schools instead.
              to={category.slug === SCHOOL_UNIFORMS_SLUG ? '/school-uniforms' : `/category/${encodeURIComponent(category.slug)}`}
              className="group card card-hover overflow-hidden bg-bg flex flex-row h-44 sm:h-56 md:h-60 xl:h-[300px] w-full"
            >
              {/* Same layout on every screen: name and button on the left, photo on the right
                  (the clothes sit on the right of each photo, so nothing important is cropped). */}
              <div className="relative z-10 w-[46%] sm:w-[42%] xl:w-[40%] flex flex-col items-start justify-center p-4 sm:p-6 xl:p-8">
                <h3 className="text-text text-lg sm:text-2xl lg:text-[28px] font-semibold leading-tight tracking-tight">
                  {category.name}
                </h3>
                <p className="text-muted text-xs sm:text-sm lg:text-base leading-5 sm:leading-6 mt-1.5 sm:mt-2 line-clamp-2 md:hidden xl:block xl:line-clamp-3">
                  {category.description}
                </p>
                <span className="btn btn-primary mt-3 sm:mt-4 whitespace-nowrap text-xs md:text-sm px-4 py-2 md:px-6 md:py-3">
                  Shop Now
                </span>
              </div>
              <div className="relative w-[54%] sm:w-[58%] xl:w-[60%] overflow-hidden">
                <img
                  src={category.image}
                  alt=""
                  loading="lazy"
                  width={1200}
                  height={800}
                  className="absolute inset-0 h-full w-full object-cover object-[72%_center] transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-y-0 left-0 w-[12%] xl:w-1/4 bg-gradient-to-r from-bg to-transparent" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedCategories;
