import { AppHeader } from "@/components/layout/AppHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { UserSyncGate } from "@/components/auth/UserSyncGate";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <AppHeader />
      <div className="flex-1 flex flex-col">
        <UserSyncGate>{children}</UserSyncGate>
      </div>
      <PublicFooter />
    </div>
  );
}
