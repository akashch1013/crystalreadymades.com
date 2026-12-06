import React from 'react';
import { Star } from 'lucide-react';

interface StarsProps {
  rating: number;
  size?: number;
  className?: string;
}

/** Five stars with half-star precision. Decorative: callers supply the readable rating text. */
const Stars: React.FC<StarsProps> = ({ rating, size = 16, className = '' }) => {
  const safe = Math.max(0, Math.min(5, Number(rating) || 0));
  const filled = Math.floor(safe);
  const half = safe - filled >= 0.5;

  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((index) => {
        if (index < filled) {
          return <Star key={index} size={size} className="fill-yellow-400 text-yellow-400" />;
        }
        if (index === filled && half) {
          return (
            <span key={index} className="relative inline-block" style={{ width: size, height: size }}>
              <Star size={size} className="absolute inset-0 fill-line text-line" />
              <span className="absolute inset-0 w-1/2 overflow-hidden">
                <Star size={size} className="fill-yellow-400 text-yellow-400" />
              </span>
            </span>
          );
        }
        return <Star key={index} size={size} className="fill-line text-line" />;
      })}
    </span>
  );
};

export default Stars;
