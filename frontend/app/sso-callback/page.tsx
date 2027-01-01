"use client";

import { useRouter } from "next/navigation";
import { HandleSSOCallback } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

export default function SSOCallbackPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center px-6 text-center">
      <div className="flex flex-col items-center gap-4 max-w-sm">
        <BrandLogo />
        <div
          role="status"
          aria-live="polite"
          className="inline-flex items-center gap-2.5 text-body-md text-text-secondary"
        >
          <Loader2
            className="w-5 h-5 animate-spin text-primary shrink-0"
            aria-hidden="true"
          />
          <span>Completing Google sign-in…</span>
        </div>
      </div>

      <HandleSSOCallback
        navigateToApp={({ session, decorateUrl }) => {
          if (session?.currentTask) {
            const fallbackUrl = decorateUrl("/");
            if (fallbackUrl.startsWith("http")) {
              window.location.href = fallbackUrl;
              return;
            }
            router.replace(fallbackUrl);
            return;
          }

          const destination = decorateUrl("/dashboard");
          if (destination.startsWith("http")) {
            window.location.href = destination;
            return;
          }
          router.replace(destination);
        }}
        navigateToSignIn={() => {
          router.replace("/");
        }}
        navigateToSignUp={() => {
          router.replace("/");
        }}
      />
    </main>
  );
}
