import { useState } from 'react';
import { Croissant } from 'lucide-react';

interface BreadImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function BreadImage({ src, alt, className = '' }: BreadImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F3ECE1] via-[#E9DEC9] to-[#DFCEB5] text-[#7A593E] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Croissant className="h-9 w-9 stroke-[1.5] opacity-75" />
        <span className="mt-2 font-serif text-sm font-bold tracking-tight">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
