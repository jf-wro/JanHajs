import React from 'react';
import { FleaMood } from '../utils/calculator';

interface FleaCardProps {
  mood: FleaMood;
}

const FLEA_CONFIG: Record<
  FleaMood,
  {
    src: string;
    alt: string;
    label: string;
    ringClass: string;
    textClass: string;
  }
> = {
  happy: {
    src: '/images/flea-happy.jpg',
    alt: 'Szczęśliwy Flea',
    label: 'Good hajs',
    ringClass: 'ring-emerald-400/60 shadow-emerald-500/15',
    textClass: 'text-emerald-400',
  },
  moderate: {
    src: '/images/flea-moderate.jpg',
    alt: 'Zastanawiający się Flea',
    label: 'Ujdzie',
    ringClass: 'ring-amber-400/60 shadow-amber-500/15',
    textClass: 'text-amber-400',
  },
  angry: {
    src: '/images/flea-angry.jpg',
    alt: 'Wkurzony Flea',
    label: 'Bida',
    ringClass: 'ring-rose-500/75 shadow-rose-500/20',
    textClass: 'text-rose-400',
  },
};

export const FleaCard: React.FC<FleaCardProps> = ({ mood }) => {
  const config = FLEA_CONFIG[mood];

  return (
    <div className="flex items-center gap-3.5 shrink-0">
      <span
        className={`text-sm font-bold tracking-tight whitespace-nowrap ${config.textClass}`}
      >
        {config.label}
      </span>
      <div
        className={`relative h-32 w-32 sm:h-36 sm:w-36 overflow-hidden rounded-2xl ring-2 ${config.ringClass} shadow-lg bg-[#0B0D12] transition-all duration-300`}
      >
        <img
          src={config.src}
          alt={config.alt}
          className="h-full w-full object-cover object-center transition-opacity duration-200"
        />
      </div>
    </div>
  );
};
