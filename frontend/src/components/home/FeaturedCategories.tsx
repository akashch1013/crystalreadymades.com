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
              className="group card card-hover overflow-hidden bg-bg flex flex-col xl:flex-row xl:h-[300px] w-full"
            >
              {/* Photo: on phones a full-width 16:10 strip on top; from xl up the right ~60% of the
                  card, close to the photo's own 3:2 shape, anchored on the clothes (which sit on the
                  right of each photo) so nothing important is cropped. No wash over the photo. */}
              <div className="relative order-1 xl:order-2 aspect-[16/10] xl:aspect-auto xl:w-[60%] overflow-hidden">
                <img
                  src={category.image}
                  alt=""
                  loading="lazy"
                  width={1200}
                  height={800}
                  className="absolute inset-0 h-full w-full object-cover object-[70%_center] transition-transform duration-700 group-hover:scale-105"
                />
                <div className="hidden xl:block absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-bg to-transparent" />
              </div>
              <div className="order-2 xl:order-1 xl:w-[40%] flex items-center justify-between gap-3 p-4 sm:p-5 xl:flex-col xl:items-start xl:justify-center xl:p-8">
                <div className="min-w-0">
                  <h3 className="text-text text-xl sm:text-2xl lg:text-[28px] font-semibold leading-tight tracking-tight xl:mb-2">
                    {category.name}
                  </h3>
                  <p className="hidden sm:block text-muted text-sm lg:text-base leading-6 mt-1 xl:mt-0 xl:mb-4 line-clamp-2 xl:line-clamp-3">
                    {category.description}
                  </p>
                </div>
                <span className="btn btn-primary shrink-0 whitespace-nowrap w-fit text-xs md:text-sm px-4 py-2 md:px-6 md:py-3">
                  Shop Now
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedCategories;
