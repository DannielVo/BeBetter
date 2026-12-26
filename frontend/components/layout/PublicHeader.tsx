"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAppState } from "@/components/providers/AppStateProvider";

export function PublicHeader() {
  const router = useRouter();
  const { user, openAuthModal } = useAppState();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleGetStarted = () => {
    setMobileMenuOpen(false);

    if (user) {
      router.push("/dashboard");
      return;
    }

    openAuthModal();
  };

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Giữ phần return và JSX bên dưới.

  return (
    <header className="sticky top-0 z-40 bg-surface border-b border-border">
      <div className="max-w-[1280px] mx-auto h-[72px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-6">
        <a
          href="#home"
          aria-label="BeBetter Home"
          className="inline-flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm"
        >
          <BrandLogo />
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 h-full"
        >
          <a
            href="#home"
            aria-current="page"
            className="inline-flex items-center h-full border-b-2 border-primary text-label-lg text-primary whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Home
          </a>
          <a
            href="#features"
            className="inline-flex items-center h-full border-b-2 border-transparent text-label-md text-text-secondary hover:text-text-primary whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            className="inline-flex items-center h-full border-b-2 border-transparent text-label-md text-text-secondary hover:text-text-primary whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            How It Works
          </a>
        </nav>

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {!user && (
            <button
              type="button"
              onClick={openAuthModal}
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full bg-transparent text-text-primary text-label-lg hover:bg-background-hover whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={handleGetStarted}
            className="inline-flex items-center justify-center min-h-[44px] px-6 py-2 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover active:bg-primary-active whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
          >
            {user ? "Dashboard" : "Get Started"}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label={
            mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"
          }
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-full border border-border text-text-primary hover:bg-background-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer shrink-0"
        >
          {mobileMenuOpen ? (
            <X className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-border bg-surface px-4 py-4 flex flex-col gap-2"
        >
          <a
            href="#home"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-4 rounded-input bg-primary-light text-primary text-label-lg"
          >
            Home
          </a>
          <a
            href="#features"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-4 rounded-input text-text-secondary hover:bg-background-hover hover:text-text-primary text-label-md"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center min-h-[44px] px-4 rounded-input text-text-secondary hover:bg-background-hover hover:text-text-primary text-label-md"
          >
            How It Works
          </a>
          <div className="pt-2 mt-1 border-t border-border flex flex-col gap-2">
            {!user && (
              <button
                type="button"
                onClick={handleGetStarted}
                className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full border border-border-strong bg-surface text-text-primary text-label-lg hover:bg-background-hover cursor-pointer"
              >
                Sign In
              </button>
            )}

            <button
              type="button"
              onClick={handleGetStarted}
              className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover cursor-pointer"
            >
              {user ? "Dashboard" : "Get Started"}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
