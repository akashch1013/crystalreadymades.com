import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { API_BASE } from '../../config';

interface Slide {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  buttonText: string;
  buttonLink: string;
  image: string;
  mobileImage?: string;
}

const Hero: React.FC = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Fetch hero slides from API
  useEffect(() => {
    const fetchSlides = async () => {
      try {
        const apiUrl = API_BASE;
        const response = await fetch(`${apiUrl}/api/hero-slides`);
        const data = await response.json();
        setSlides(data);
      } catch (error) {
        console.error('Failed to fetch hero slides:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchSlides();
  }, []);
  
  const nextSlide = () => {
    setCurrentSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  };
  
  const prevSlide = () => {
    setCurrentSlide((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };
  
  useEffect(() => {
    if (slides.length === 0) return;
    const interval = setInterval(nextSlide, 6000);
    return () => clearInterval(interval);
  }, [slides.length]);
  
  if (loading || slides.length === 0) {
    return <section className="relative h-[70vh] min-h-[500px] bg-surface-muted"></section>;
  }
  
  const currentSlideData = slides[currentSlide];

  return (
    <section className="relative h-[70vh] min-h-[500px] md:max-h-[680px] overflow-hidden bg-bg">
      {slides.map((slide, index) => (
        <div
          key={slide.id}
          className={`absolute inset-0 transition-all duration-1000 ease-in-out ${
            index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'
          }`}
        >
          {/* Mobile Gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/60 to-transparent z-10 md:hidden"></div>

          {/* Mobile Image */}
          <img
            src={slide.mobileImage || slide.image}
            alt={slide.title}
            className="w-full h-full object-cover md:hidden object-center"
          />
          {/* Desktop Image: the photo keeps (roughly) its own 3:2 shape in the right-hand panel,
              anchored to the products, instead of being stretched across the whole banner and
              cropped top and bottom. A short fade blends its edge into the text side. */}
          <div className="absolute inset-y-0 right-0 hidden md:block w-[62%] lg:w-[60%]">
            <img
              src={slide.image}
              alt={slide.title}
              className="h-full w-full object-cover object-[85%_70%]"
            />
            <div className="absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-bg to-transparent"></div>
          </div>
          
          <div className="absolute inset-0 z-20 flex items-end pb-[70px] sm:pb-24 md:items-center md:pb-0">
            <div className="container mx-auto px-6 md:px-10">
              <div className="max-w-xl md:max-w-[min(36rem,40vw)] mx-auto text-center md:text-left md:mx-0">
                <p className="caption text-brand mb-2 md:mb-3 transform translate-y-4 opacity-0 animate-fade-in text-xs sm:text-sm font-semibold tracking-wider"
                   style={{ animationDelay: '0.2s' }}>
                  {slide.subtitle}
                </p>
                <h2 className="h1 text-text mb-3 md:mb-5 transform translate-y-4 opacity-0 animate-fade-in text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight"
                   style={{ animationDelay: '0.4s' }}>
                  {slide.title}
                </h2>
                <p className="text-muted mb-6 md:mb-8 transform translate-y-4 opacity-0 animate-fade-in text-sm sm:text-base md:text-lg max-w-sm mx-auto md:max-w-none md:mx-0 hidden md:block"
                   style={{ animationDelay: '0.6s' }}>
                  {slide.description}
                </p>
                <Link
                  to={slide.buttonLink}
                  className="btn btn-primary transform translate-y-4 opacity-0 animate-fade-in w-full sm:w-auto inline-flex justify-center"
                  style={{ animationDelay: '0.8s' }}
                >
                  {slide.buttonText}
                </Link>
              </div>
            </div>
          </div>
        </div>
      ))}
      
      {/* Navigation Arrows */}
      <button
        onClick={prevSlide}
        className="absolute top-1/2 left-4 transform -translate-y-1/2 z-30 bg-surface/80 hover:bg-surface p-2 rounded-full transition-colors border border-line"
        aria-label="Previous slide"
      >
        <ChevronLeft size={24} className="text-text" />
      </button>
      <button
        onClick={nextSlide}
        className="absolute top-1/2 right-4 transform -translate-y-1/2 z-30 bg-surface/80 hover:bg-surface p-2 rounded-full transition-colors border border-line"
        aria-label="Next slide"
      >
        <ChevronRight size={24} className="text-text" />
      </button>
      
      {/* Dots */}
      <div className="absolute bottom-6 left-0 right-0 flex justify-center z-30">
        <div className="flex space-x-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`w-3 h-3 rounded-full transition-all ${
                index === currentSlide ? 'bg-brand scale-110' : 'bg-line'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;
