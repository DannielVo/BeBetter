import { BrandLogo } from "@/components/ui/BrandLogo";

export function PublicFooter() {
  return (
    <footer className="bg-surface border-t border-border">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <a
            href="#home"
            aria-label="BeBetter Home"
            className="inline-flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
          >
            <BrandLogo compact />
          </a>
          <span className="text-body-md text-text-secondary">
            Learn today. Remember tomorrow.
          </span>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3"
        >
          <a
            href="#home"
            className="text-label-md text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm whitespace-nowrap"
          >
            Home
          </a>
          <a
            href="#features"
            className="text-label-md text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm whitespace-nowrap"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            className="text-label-md text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm whitespace-nowrap"
          >
            How It Works
          </a>
        </nav>

        <p className="text-caption text-text-muted">
          © 2026 BeBetter. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
