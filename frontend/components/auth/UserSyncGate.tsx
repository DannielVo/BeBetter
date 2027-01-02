"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import { AlertCircle, Loader2, LogOut, RotateCcw } from "lucide-react";
import { useAppState } from "@/components/providers/AppStateProvider";

export function UserSyncGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { signOut } = useClerk();
  const {
    user,
    localUser,
    userSyncStatus,
    userSyncError,
    retryUserSync,
    showToast,
  } = useAppState();
  const [signingOut, setSigningOut] = useState(false);

  const isSyncedForActiveUser =
    userSyncStatus === "success" &&
    localUser !== null &&
    user !== null &&
    localUser.clerk_user_id === user.id;

  if (isSyncedForActiveUser) {
    return <>{children}</>;
  }

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut({ redirectUrl: "/" });
      showToast("Signed out.");
      router.replace("/");
    } catch {
      showToast("Unable to sign out right now. Please try again.", "error");
    } finally {
      setSigningOut(false);
    }
  };

  if (userSyncStatus === "error") {
    return (
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <section
          role="alert"
          className="w-full max-w-md bg-surface border border-border rounded-card p-6 sm:p-8 shadow-sm flex flex-col items-center text-center gap-5"
        >
          <div className="w-12 h-12 rounded-full bg-error-background border border-error-border flex items-center justify-center">
            <AlertCircle
              className="w-6 h-6 text-error"
              aria-hidden="true"
            />
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="text-headline-md text-text-primary">
              Unable to set up your account
            </h1>
            <p className="text-body-md text-text-secondary text-pretty">
              {userSyncError || "Something went wrong. Please try again."}
            </p>
          </div>

          <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={retryUserSync}
              disabled={signingOut}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover active:bg-primary-active transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Try again</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-surface border border-border-strong text-text-primary text-label-lg hover:bg-background-hover transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>{signingOut ? "Signing out…" : "Sign out"}</span>
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="flex-1 flex items-center justify-center px-4 py-12">
      <section
        role="status"
        aria-live="polite"
        className="w-full max-w-md bg-surface border border-border rounded-card p-6 sm:p-8 shadow-sm flex flex-col items-center text-center gap-4"
      >
        <Loader2
          className="w-8 h-8 animate-spin text-primary"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-1.5">
          <h1 className="text-headline-md text-text-primary">
            Setting up your account
          </h1>
          <p className="text-body-md text-text-secondary text-pretty">
            Please wait a moment while we prepare your learning space.
          </p>
        </div>
      </section>
    </main>
  );
}
