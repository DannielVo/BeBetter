import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { LandingPageContent } from "@/components/landing/LandingPageContent";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <PublicHeader />
      <LandingPageContent />
      <PublicFooter />
    </div>
  );
}
