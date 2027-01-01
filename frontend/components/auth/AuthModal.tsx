"use client";

import { useEffect, useState } from "react";
import { useClerk, useSignIn } from "@clerk/nextjs";
import { AlertCircle, Loader2, X } from "lucide-react";
import { useAppState } from "@/components/providers/AppStateProvider";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function AuthModal() {
  const { authModalOpen, closeAuthModal } = useAppState();
  if (!authModalOpen) return null;
  return <AuthModalDialog closeAuthModal={closeAuthModal} />;
}

function AuthModalDialog({ closeAuthModal }: { closeAuthModal: () => void }) {
  const { loaded: isClerkLoaded } = useClerk();
  const { signIn } = useSignIn();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) {
        closeAuthModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [loading, closeAuthModal]);

  const handleContinue = async () => {
    if (loading) return;

    if (!isClerkLoaded || !signIn) {
      setError(
        "Authentication service is still loading. Please try again in a moment.",
      );
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { error: ssoError } = await signIn.sso({
        strategy: "oauth_google",
        redirectUrl: "/dashboard",
        redirectCallbackUrl: "/sso-callback",
      });

      if (ssoError) {
        setError(
          ssoError.longMessage ||
            ssoError.message ||
            "Unable to start Google sign-in right now. Please try again.",
        );
        setLoading(false);
      }
    } catch {
      setError("Unable to complete sign-in right now. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-brand-black/40 flex items-center justify-center p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          closeAuthModal();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="bg-modal-background border border-modal-border rounded-card w-full max-w-[440px] p-8 shadow-lg relative flex flex-col gap-6"
      >
        <button
          type="button"
          onClick={closeAuthModal}
          disabled={loading}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-full text-text-secondary hover:bg-background-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors cursor-pointer disabled:opacity-50"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex flex-col items-center text-center gap-4 pt-2">
          <BrandLogo />
          <div className="flex flex-col gap-1.5">
            <h2
              id="auth-modal-title"
              className="text-headline-md text-text-primary"
            >
              Welcome to BeBetter
            </h2>
            <p className="text-body-md text-text-secondary text-pretty">
              Sign in or create an account using your Google account.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3 rounded-input bg-error-background border border-error-border text-error-text text-label-md"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col gap-3 pt-1">
          <button
            type="button"
            onClick={handleContinue}
            disabled={loading || !isClerkLoaded}
            className="w-full inline-flex items-center justify-center gap-3 min-h-[44px] px-6 py-3 rounded-full bg-surface border border-border-strong text-text-primary text-label-lg hover:bg-background-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-primary" aria-hidden="true" />
                <span>Redirecting to Google…</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                <span>Continue with Google</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
