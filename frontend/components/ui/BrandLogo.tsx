import Image from "next/image";

interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <span className="inline-flex items-center shrink-0 select-none">
      <Image
        src="/images/logo-full.png"
        alt="BeBetter"
        width={160}
        height={40}
        className={`w-auto object-contain ${compact ? "h-8" : "h-10"}`}
      />
    </span>
  );
}
