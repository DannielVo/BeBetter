import { BrandLogo } from "@/components/ui/BrandLogo";

export function PublicFooter() {
  return (
    <footer className="bg-surface border-t border-border">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:min-h-[72px] flex flex-col sm:flex-row items-center justify-between gap-3">
        <a
          href="#home"
          aria-label="BeBetter Home"
          className="inline-flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <BrandLogo compact />
        </a>

        <p className="text-sm text-text-muted text-center sm:text-right">
          © 2027 BeBetter. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
