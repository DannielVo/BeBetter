"use client";

import { useAppState } from "@/components/providers/AppStateProvider";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { AlertCircle, RotateCcw } from "lucide-react";

export function SplashScreen() {
  const { isInitialized, initError, retryInit } = useAppState();

  if (isInitialized && !initError) {
    return null;
  }

  return (
    <div
      role={initError ? "alert" : "status"}
      aria-live="polite"
      className="fixed inset-0 z-[100] bg-background flex flex-col items-center justify-center px-6 text-center transition-opacity duration-250"
    >
      <div className="flex flex-col items-center gap-5 max-w-sm">
        <BrandLogo />
        <p className="text-body-md text-text-secondary">
          Learn today. Remember tomorrow.
        </p>

        {initError ? (
          <div className="flex flex-col items-center gap-4 pt-2">
            <div className="inline-flex items-center gap-2 text-label-md text-error-text bg-error-background border border-error-border rounded-card px-4 py-3">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{initError}</span>
            </div>
            <p className="text-caption text-text-muted">
              Resetting will remove your locally saved preview vocabulary and
              learning progress.
            </p>
            <button
              type="button"
              onClick={retryInit}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset Preview Data</span>
            </button>
          </div>
        ) : (
          <div
            role="progressbar"
            aria-label="Initializing BeBetter"
            className="w-48 h-1.5 rounded-full bg-primary-light overflow-hidden mt-1"
          >
            <div className="h-full w-1/2 rounded-full bg-primary animate-splash-bar" />
          </div>
        )}
      </div>
    </div>
  );
}
