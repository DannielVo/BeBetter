import { BookOpenCheck } from 'lucide-react';

interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2 shrink-0 select-none">
      <span
        className={`inline-flex items-center justify-center rounded-sm bg-primary text-on-primary ${
          compact ? 'w-7 h-7' : 'w-8 h-8'
        }`}
        aria-hidden="true"
      >
        <BookOpenCheck className={compact ? 'w-4 h-4' : 'w-[18px] h-[18px]'} />
      </span>
      <span
        className={`font-bold tracking-tight text-text-primary whitespace-nowrap ${
          compact ? 'text-[17px]' : 'text-[19px]'
        }`}
      >
        Be<span className="text-primary">Better</span>
      </span>
    </span>
  );
}
