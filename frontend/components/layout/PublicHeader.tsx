"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAppState } from "@/components/providers/AppStateProvider";

const NAV_ITEMS = [
  { id: "home", label: "Home" },
  { id: "features", label: "Features" },
  { id: "how-it-works", label: "How It Works" },
] as const;

type SectionId = (typeof NAV_ITEMS)[number]["id"];

const HEADER_HEIGHT = 72;

export function PublicHeader() {
  const router = useRouter();
  const { user, openAuthModal } = useAppState();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeSection, setActiveSection] = useState<SectionId>("home");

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

  useEffect(() => {
    let frameId: number | null = null;

    const updateActiveSection = () => {
      const activationPoint =
        HEADER_HEIGHT + (window.innerHeight - HEADER_HEIGHT) / 2;

      let currentSection: SectionId = "home";

      for (const item of NAV_ITEMS) {
        const section = document.getElementById(item.id);

        if (section && section.getBoundingClientRect().top <= activationPoint) {
          currentSection = item.id;
        }
      }

      setActiveSection(currentSection);
    };

    const handleScroll = () => {
      if (frameId !== null) return;

      frameId = window.requestAnimationFrame(() => {
        updateActiveSection();
        frameId = null;
      });
    };

    updateActiveSection();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    window.addEventListener("resize", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);

      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, []);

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
          className="hidden lg:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;

            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={active ? "location" : undefined}
                className={`relative inline-flex items-center min-h-[44px]
          text-base font-medium whitespace-nowrap shrink-0
          transition-colors duration-150
          focus-visible:outline-none focus-visible:ring-2
          focus-visible:ring-primary rounded-sm
          after:absolute after:bottom-1 after:left-0
          after:w-full after:h-[3px] after:rounded-full
          after:bg-primary after:transition-transform
          after:duration-200 motion-reduce:after:transition-none ${
            active
              ? "text-primary after:scale-x-100"
              : "text-text-secondary hover:text-primary after:scale-x-0"
          }`}
              >
                {item.label}
              </a>
            );
          })}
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
          className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-full border border-border text-text-primary hover:bg-background-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer shrink-0"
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
          className="lg:hidden border-t border-border bg-surface px-4 py-4 flex flex-col gap-2"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;

            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={active ? "location" : undefined}
                className={`flex items-center min-h-[44px] px-4
          rounded-input text-base font-medium transition-colors ${
            active
              ? "bg-primary-light text-primary"
              : "text-text-secondary hover:bg-background-hover hover:text-text-primary"
          }`}
              >
                {item.label}
              </a>
            );
          })}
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
